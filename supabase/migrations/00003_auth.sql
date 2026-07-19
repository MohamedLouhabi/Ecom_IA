-- ============================================================
-- 00003_auth.sql — rate limiting + profile display_name +
-- signup trigger update + self-service account deletion
-- ============================================================

-- ---------- profiles: display_name ----------

alter table public.profiles
  add column if not exists display_name text;

-- Signup trigger now also captures display_name from signup metadata.
-- SECURITY DEFINER: fires as the auth admin, not the end user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), '')
  );
  return new;
end;
$$;

-- ---------- rate limiting ----------

-- Keys are opaque salted hashes computed by the server (never raw IP/email).
create table public.rate_limits (
  key          text primary key,
  count        integer not null default 1,
  window_start timestamptz not null default now()
);

create index rate_limits_window_idx on public.rate_limits (window_start);

-- RLS on with NO policies: the table is invisible to anon/authenticated.
-- Only the SECURITY DEFINER function below can touch it.
alter table public.rate_limits enable row level security;

-- Atomic fixed-window counter. Returns true if the call is allowed.
create or replace function public.check_rate_limit(
  p_key text,
  p_max integer default 5,
  p_window_seconds integer default 900
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window interval := make_interval(secs => p_window_seconds);
  v_count  integer;
begin
  -- refuse garbage keys so direct RPC callers can't bloat the table
  if p_key is null or length(p_key) not between 8 and 128
     or p_max not between 1 and 1000
     or p_window_seconds not between 1 and 86400 then
    return false;
  end if;

  -- opportunistic cleanup keeps the table tiny (index-assisted)
  delete from rate_limits where window_start < now() - interval '1 day';

  insert into rate_limits as rl (key, count, window_start)
  values (p_key, 1, now())
  on conflict (key) do update set
    count = case
      when rl.window_start < now() - v_window then 1
      else rl.count + 1
    end,
    window_start = case
      when rl.window_start < now() - v_window then now()
      else rl.window_start
    end
  returning count into v_count;

  return v_count <= p_max;
end;
$$;

revoke execute on function public.check_rate_limit(text, integer, integer) from public;
grant execute on function public.check_rate_limit(text, integer, integer) to anon, authenticated;

-- ---------- self-service account deletion ----------

-- SECURITY DEFINER so it may delete from auth.users — but ONLY the caller's
-- own row (auth.uid()); cascades wipe profiles, carts and cart items.
-- No service_role key needed anywhere.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;

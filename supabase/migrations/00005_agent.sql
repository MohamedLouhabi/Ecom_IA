-- ============================================================
-- 00005_agent.sql — AI shopping agent conversation logs
-- ============================================================

create table public.agent_logs (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id    uuid references auth.users (id) on delete set null,
  guest_key  text,                       -- salted hash of guest IP, never raw
  messages   jsonb not null,             -- the conversation sent to the model
  response   text  not null default '',  -- final assistant reply
  tools_used jsonb not null default '[]'::jsonb
);

create index agent_logs_created_idx on public.agent_logs (created_at desc);

-- RLS on with NO policies: invisible to anon/authenticated clients.
-- You review logs in the Supabase dashboard (service role bypasses RLS).
alter table public.agent_logs enable row level security;

-- The only write path. SECURITY DEFINER + size caps so the public RPC
-- can't be abused to bloat the table.
create or replace function public.log_agent_interaction(
  p_messages jsonb,
  p_response text,
  p_tools jsonb,
  p_guest_key text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if jsonb_typeof(p_messages) is distinct from 'array'
     or jsonb_array_length(p_messages) > 40
     or pg_column_size(p_messages) > 100000
     or length(coalesce(p_response, '')) > 20000
     or pg_column_size(coalesce(p_tools, '[]'::jsonb)) > 20000
     or length(coalesce(p_guest_key, '')) > 128 then
    return; -- drop oversized logs silently; never block the user-facing flow
  end if;

  insert into agent_logs (user_id, guest_key, messages, response, tools_used)
  values (auth.uid(), p_guest_key, p_messages, coalesce(p_response, ''), coalesce(p_tools, '[]'::jsonb));
end;
$$;

revoke execute on function public.log_agent_interaction(jsonb, text, jsonb, text) from public;
grant execute on function public.log_agent_interaction(jsonb, text, jsonb, text) to anon, authenticated;

-- ============================================================
-- 00001_init.sql — schema, triggers, RLS
-- E-commerce store: profiles, categories, products,
-- carts (user + guest), cart_items, orders, order_items
-- ============================================================

-- ---------- helpers ----------

-- updated_at maintenance
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Reads the x-cart-token request header set by OUR server (sourced from the
-- httpOnly cookie). Returns null on anything malformed, so a bad header can
-- never error out or match a row.
create or replace function public.request_cart_token()
returns uuid
language plpgsql
stable
as $$
declare
  tok text;
begin
  tok := current_setting('request.headers', true)::json ->> 'x-cart-token';
  return tok::uuid;
exception when others then
  return null;
end;
$$;

-- ---------- profiles ----------

create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  full_name  text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create a profile row on signup; SECURITY DEFINER because the trigger
-- fires as the auth admin, not the end user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- categories ----------

create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  description text,
  created_at  timestamptz not null default now()
);

-- ---------- products ----------

create table public.products (
  id          uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  name        text not null,
  slug        text not null unique,
  description text not null default '',
  price_cents integer not null check (price_cents >= 0),
  images      text[] not null default '{}',
  stock       integer not null default 0 check (stock >= 0),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index products_category_id_idx on public.products (category_id);
create index products_active_idx on public.products (is_active) where is_active;

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ---------- carts ----------

-- A cart is EITHER a user cart (user_id set, token null) or a guest cart
-- (token set, user_id null). Merge converts guest -> user.
create table public.carts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users (id) on delete cascade,
  cart_token uuid unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint carts_owner_present check (user_id is not null or cart_token is not null)
);

-- one cart per logged-in user
create unique index carts_user_id_key on public.carts (user_id) where user_id is not null;

create trigger carts_set_updated_at
  before update on public.carts
  for each row execute function public.set_updated_at();

-- ---------- cart_items ----------

create table public.cart_items (
  id         uuid primary key default gen_random_uuid(),
  cart_id    uuid not null references public.carts (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  quantity   integer not null check (quantity between 1 and 99),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, product_id)
);

create index cart_items_cart_id_idx on public.cart_items (cart_id);

create trigger cart_items_set_updated_at
  before update on public.cart_items
  for each row execute function public.set_updated_at();

-- ---------- orders ----------

create table public.orders (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references auth.users (id) on delete restrict,
  status               text not null default 'pending'
                       check (status in ('pending', 'paid', 'shipped', 'delivered', 'cancelled')),
  total_cents          integer not null check (total_cents >= 0),
  shipping_name        text not null,
  shipping_address     text not null,
  shipping_city        text not null,
  shipping_postal_code text not null,
  shipping_country     text not null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index orders_user_id_idx on public.orders (user_id);

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- ---------- order_items ----------

-- product_name / unit_price_cents are snapshots taken at checkout so order
-- history survives product edits or deletion.
create table public.order_items (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references public.orders (id) on delete cascade,
  product_id       uuid references public.products (id) on delete set null,
  product_name     text not null,
  unit_price_cents integer not null check (unit_price_cents >= 0),
  quantity         integer not null check (quantity between 1 and 99),
  created_at       timestamptz not null default now()
);

create index order_items_order_id_idx on public.order_items (order_id);

-- ============================================================
-- Row Level Security
-- ============================================================

alter table public.profiles    enable row level security;
alter table public.categories  enable row level security;
alter table public.products    enable row level security;
alter table public.carts       enable row level security;
alter table public.cart_items  enable row level security;
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;

-- profiles: owner read/update only; insert handled by trigger, no delete.
create policy "profiles_select_own"
  on public.profiles for select
  using (id = auth.uid());

create policy "profiles_update_own"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- categories: public catalog, writes only via service_role (bypasses RLS).
create policy "categories_public_read"
  on public.categories for select
  using (true);

-- products: public can only see active products; service_role sees all.
create policy "products_public_read_active"
  on public.products for select
  using (is_active);

-- carts: a request may touch a cart if it's the session user's cart, OR a
-- guest cart whose secret token matches the server-forwarded header.
create policy "carts_select_own"
  on public.carts for select
  using (
    (user_id is not null and user_id = auth.uid())
    or (user_id is null and cart_token = public.request_cart_token())
  );

create policy "carts_insert_own"
  on public.carts for insert
  with check (
    (user_id is not null and user_id = auth.uid())
    or (user_id is null and cart_token = public.request_cart_token())
  );

create policy "carts_update_own"
  on public.carts for update
  using (
    (user_id is not null and user_id = auth.uid())
    or (user_id is null and cart_token = public.request_cart_token())
  )
  with check (
    (user_id is not null and user_id = auth.uid())
    or (user_id is null and cart_token = public.request_cart_token())
  );

create policy "carts_delete_own"
  on public.carts for delete
  using (
    (user_id is not null and user_id = auth.uid())
    or (user_id is null and cart_token = public.request_cart_token())
  );

-- cart_items: access follows the parent cart's access rule.
create policy "cart_items_all_own"
  on public.cart_items for all
  using (
    exists (
      select 1 from public.carts c
      where c.id = cart_items.cart_id
        and (
          (c.user_id is not null and c.user_id = auth.uid())
          or (c.user_id is null and c.cart_token = public.request_cart_token())
        )
    )
  )
  with check (
    exists (
      select 1 from public.carts c
      where c.id = cart_items.cart_id
        and (
          (c.user_id is not null and c.user_id = auth.uid())
          or (c.user_id is null and c.cart_token = public.request_cart_token())
        )
    )
  );

-- orders / order_items: owner READ ONLY. No insert/update/delete policies on
-- purpose — checkout will be a SECURITY DEFINER function so clients can never
-- write their own prices or statuses.
create policy "orders_select_own"
  on public.orders for select
  using (user_id = auth.uid());

create policy "order_items_select_own"
  on public.order_items for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and o.user_id = auth.uid()
    )
  );

-- ============================================================
-- Guest-cart merge (called right after login)
-- ============================================================

-- SECURITY DEFINER: must move rows between a guest cart and a user cart in
-- one transaction, which spans both RLS identities. Locked to authenticated.
create or replace function public.merge_guest_cart(p_token uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_guest_cart uuid;
  v_user_cart  uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select id into v_guest_cart
  from carts
  where cart_token = p_token and user_id is null
  for update;

  if v_guest_cart is null then
    return; -- nothing to merge (no guest cart, or token invalid)
  end if;

  select id into v_user_cart
  from carts
  where user_id = auth.uid()
  for update;

  if v_user_cart is null then
    -- adopt the guest cart wholesale; token is retired
    update carts set user_id = auth.uid(), cart_token = null
    where id = v_guest_cart;
    return;
  end if;

  -- both exist: fold guest items into the user cart, summing quantities
  insert into cart_items (cart_id, product_id, quantity)
  select v_user_cart, product_id, quantity
  from cart_items
  where cart_id = v_guest_cart
  on conflict (cart_id, product_id) do update
    set quantity = least(cart_items.quantity + excluded.quantity, 99);

  delete from carts where id = v_guest_cart;
end;
$$;

revoke execute on function public.merge_guest_cart(uuid) from public, anon;
grant execute on function public.merge_guest_cart(uuid) to authenticated;

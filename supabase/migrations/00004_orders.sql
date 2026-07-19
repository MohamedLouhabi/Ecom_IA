-- ============================================================
-- 00004_orders.sql — checkout: atomic order placement,
-- simulated payment settlement, order-history-friendly FK
-- ============================================================

-- status lifecycle now starts at pending_payment
alter table public.orders drop constraint orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending_payment', 'paid', 'shipped', 'delivered', 'cancelled'));
alter table public.orders alter column status set default 'pending_payment';

-- future Stripe integration will store its payment id here
alter table public.orders add column if not exists payment_reference text;

-- keep orders for bookkeeping when an account is deleted:
-- user_id detaches (null) instead of blocking the deletion
alter table public.orders alter column user_id drop not null;
alter table public.orders drop constraint orders_user_id_fkey;
alter table public.orders
  add constraint orders_user_id_fkey
  foreign key (user_id) references auth.users (id) on delete set null;

-- ---------- place_order ----------
-- SECURITY DEFINER: the ONLY write path into orders/order_items (RLS has no
-- insert policies). Locks product rows, rejects insufficient stock,
-- snapshots prices, decrements stock and clears the cart — one transaction.
create or replace function public.place_order(
  p_name text,
  p_address text,
  p_city text,
  p_postal_code text,
  p_country text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cart  uuid;
  v_order uuid;
  v_total integer;
  v_count integer;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  -- defense in depth behind the zod layer
  if length(trim(coalesce(p_name, ''))) < 2
     or length(trim(coalesce(p_address, ''))) < 5
     or length(trim(coalesce(p_city, ''))) < 2
     or length(trim(coalesce(p_postal_code, ''))) < 3
     or length(trim(coalesce(p_country, ''))) < 2 then
    raise exception 'invalid_shipping';
  end if;

  select id into v_cart from carts where user_id = auth.uid() for update;
  if v_cart is null then
    raise exception 'cart_empty';
  end if;

  -- lock the product rows so concurrent checkouts can't oversell
  -- (separate statement: FOR UPDATE cannot be combined with aggregates)
  perform 1
  from cart_items ci
  join products p on p.id = ci.product_id
  where ci.cart_id = v_cart
  for update of p;

  select count(*), coalesce(sum(p.price_cents * ci.quantity), 0)
    into v_count, v_total
  from cart_items ci
  join products p on p.id = ci.product_id
  where ci.cart_id = v_cart;

  if v_count = 0 then
    raise exception 'cart_empty';
  end if;

  if exists (
    select 1
    from cart_items ci
    join products p on p.id = ci.product_id
    where ci.cart_id = v_cart
      and (not p.is_active or p.stock < ci.quantity)
  ) then
    raise exception 'insufficient_stock';
  end if;

  insert into orders (
    user_id, status, total_cents,
    shipping_name, shipping_address, shipping_city,
    shipping_postal_code, shipping_country
  )
  values (
    auth.uid(), 'pending_payment', v_total,
    trim(p_name), trim(p_address), trim(p_city),
    trim(p_postal_code), trim(p_country)
  )
  returning id into v_order;

  insert into order_items (order_id, product_id, product_name, unit_price_cents, quantity)
  select v_order, p.id, p.name, p.price_cents, ci.quantity
  from cart_items ci
  join products p on p.id = ci.product_id
  where ci.cart_id = v_cart;

  update products p
  set stock = p.stock - ci.quantity
  from cart_items ci
  where ci.cart_id = v_cart and ci.product_id = p.id;

  delete from cart_items where cart_id = v_cart;

  return v_order;
end;
$$;

revoke execute on function public.place_order(text, text, text, text, text) from public, anon;
grant execute on function public.place_order(text, text, text, text, text) to authenticated;

-- ---------- settle_order_payment ----------
-- Simulated payment settlement, caller-scoped. When Stripe lands, its
-- webhook handler settles orders through its own audited path and stores
-- the Stripe payment id in payment_reference.
create or replace function public.settle_order_payment(
  p_order_id uuid,
  p_reference text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  update orders
  set status = 'paid',
      payment_reference = coalesce(p_reference, 'simulated:' || gen_random_uuid())
  where id = p_order_id
    and user_id = auth.uid()
    and status = 'pending_payment';

  if not found then
    raise exception 'not_payable';
  end if;
end;
$$;

revoke execute on function public.settle_order_payment(uuid, text) from public, anon;
grant execute on function public.settle_order_payment(uuid, text) to authenticated;

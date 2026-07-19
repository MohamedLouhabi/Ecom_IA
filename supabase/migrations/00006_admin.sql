-- ============================================================
-- 00006_admin.sql — admin role + admin RLS policies
-- ============================================================

alter table public.profiles
  add column if not exists role text not null default 'customer'
  check (role in ('customer', 'admin'));

-- Privilege-escalation guard: users may update ONLY display/full name via
-- column-level grants — never role or email. (Promote admins in SQL only:
--   update profiles set role = 'admin' where email = '...';)
revoke update on table public.profiles from authenticated, anon;
grant update (display_name, full_name) on table public.profiles to authenticated;

-- SECURITY DEFINER so policies can check the role without RLS recursion
-- on profiles itself.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke execute on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- products: admins see everything, manage everything ----------
create policy "products_admin_select" on public.products
  for select using (public.is_admin());
create policy "products_admin_insert" on public.products
  for insert with check (public.is_admin());
create policy "products_admin_update" on public.products
  for update using (public.is_admin()) with check (public.is_admin());
create policy "products_admin_delete" on public.products
  for delete using (public.is_admin());

-- ---------- categories ----------
create policy "categories_admin_insert" on public.categories
  for insert with check (public.is_admin());
create policy "categories_admin_update" on public.categories
  for update using (public.is_admin()) with check (public.is_admin());
create policy "categories_admin_delete" on public.categories
  for delete using (public.is_admin());

-- ---------- orders / order_items: full visibility + status updates ----------
create policy "orders_admin_select" on public.orders
  for select using (public.is_admin());
create policy "orders_admin_update" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());
create policy "order_items_admin_select" on public.order_items
  for select using (public.is_admin());

-- ---------- agent_logs: admin read (still no client writes) ----------
create policy "agent_logs_admin_select" on public.agent_logs
  for select using (public.is_admin());

-- ---------- profiles: admins may read all (to show customer emails) ----------
create policy "profiles_admin_select" on public.profiles
  for select using (public.is_admin());

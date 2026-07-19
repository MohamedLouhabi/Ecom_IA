-- ============================================================
-- 00002_product_search.sql — Postgres full-text search on products
-- Generated column keeps the vector in sync automatically;
-- GIN index makes websearch queries fast.
-- ============================================================

alter table public.products
  add column if not exists search_vector tsvector
  generated always as (
    setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B')
  ) stored;

create index if not exists products_search_idx
  on public.products using gin (search_vector);

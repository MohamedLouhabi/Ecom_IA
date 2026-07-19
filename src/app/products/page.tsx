import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getSupabase } from "@/lib/supabase/server";
import { ProductCard } from "@/components/product-card";
import { SearchInput } from "@/components/search-input";
import type { Category, ProductWithCategory } from "@/lib/types";

type SearchParams = Promise<{ q?: string; category?: string }>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const { category } = await searchParams;
  let name: string | undefined;
  if (category && /^[a-z0-9-]{1,60}$/.test(category)) {
    const supabase = await getSupabase();
    const { data } = await supabase
      .from("categories")
      .select("name")
      .eq("slug", category)
      .maybeSingle();
    name = data?.name;
  }
  return {
    title: name ?? "Shop",
    description: name
      ? `Shop ${name} at Solstice. A small, curated selection, thoughtfully made.`
      : "Browse the full Solstice collection of curated everyday things.",
    alternates: { canonical: "/products" },
  };
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  // sanitize: cap length, strip anything but plain text before it nears a query
  const q = (params.q ?? "").slice(0, 100).trim();
  const categorySlug = /^[a-z0-9-]{1,60}$/.test(params.category ?? "")
    ? params.category!
    : null;

  const supabase = await getSupabase();

  let query = supabase
    .from("products")
    .select(
      categorySlug
        ? "*, categories!inner(name, slug)"
        : "*, categories(name, slug)",
    )
    .order("name");

  if (categorySlug) query = query.eq("categories.slug", categorySlug);
  if (q) {
    // Postgres full-text search over the generated search_vector column
    query = query.textSearch("search_vector", q, {
      type: "websearch",
      config: "english",
    });
  }

  const [{ data: products, error }, { data: categories }] = await Promise.all([
    query,
    supabase.from("categories").select("*").order("name"),
  ]);
  if (error) console.error("[products] query failed:", error);

  const list = (products ?? []) as unknown as ProductWithCategory[];
  const cats = (categories ?? []) as Category[];
  const activeCategory = cats.find((c) => c.slug === categorySlug);

  const pillHref = (slug: string | null) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (slug) p.set("category", slug);
    const qs = p.toString();
    return qs ? `/products?${qs}` : "/products";
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <div className="animate-fade-up py-10 sm:py-14">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-bronze">
          The collection
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight sm:text-5xl">
          {activeCategory?.name ?? "All products"}
        </h1>
        {activeCategory?.description && (
          <p className="mt-3 max-w-xl text-stone-500">{activeCategory.description}</p>
        )}
      </div>

      {/* controls */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <Link
            href={pillHref(null)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              !categorySlug
                ? "bg-zinc-900 text-white"
                : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-100"
            }`}
          >
            All
          </Link>
          {cats.map((c) => (
            <Link
              key={c.id}
              href={pillHref(c.slug)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                categorySlug === c.slug
                  ? "bg-zinc-900 text-white"
                  : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-100"
              }`}
            >
              {c.name}
            </Link>
          ))}
        </div>

        <Suspense>
          <SearchInput />
        </Suspense>
      </div>

      {/* results */}
      {list.length === 0 ? (
        <div className="animate-fade-up rounded-2xl bg-white p-12 text-center ring-1 ring-zinc-100">
          <p className="text-lg font-medium text-zinc-900">No products found</p>
          <p className="mt-1 text-sm text-zinc-500">
            {q
              ? `Nothing matched “${q}”. Try a different search.`
              : "Nothing here yet."}
          </p>
          <Link
            href="/products"
            className="mt-5 inline-block rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700"
          >
            Clear filters
          </Link>
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm text-zinc-400">
            {list.length} {list.length === 1 ? "product" : "products"}
            {q && (
              <>
                {" "}
                for <span className="font-medium text-zinc-700">“{q}”</span>
              </>
            )}
          </p>
          <div className="stagger grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {list.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

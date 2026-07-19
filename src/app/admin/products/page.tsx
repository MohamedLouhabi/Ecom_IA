import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/guard";
import { formatPrice } from "@/lib/format";
import type { ProductWithCategory } from "@/lib/types";

export default async function AdminProductsPage() {
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from("products")
    .select("*, categories(name, slug)")
    .order("name");
  if (error) console.error("[admin] products list failed:", error);

  const products = (data ?? []) as ProductWithCategory[];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="font-serif text-3xl font-semibold tracking-tight">
          Products <span className="text-lg text-stone-400">({products.length})</span>
        </h1>
        <Link
          href="/admin/products/new"
          className="rounded-full bg-stone-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-stone-700"
        >
          + New product
        </Link>
      </div>

      {products.length === 0 ? (
        <div className="rounded-3xl bg-white p-12 text-center ring-1 ring-stone-100">
          <p className="font-serif text-lg font-semibold">No products yet</p>
          <p className="mt-1 text-sm text-stone-500">
            Create your first product to fill the storefront.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {products.map((p) => (
            <li key={p.id}>
              <Link
                href={`/admin/products/${p.id}`}
                className="flex items-center gap-4 rounded-2xl bg-white p-3.5 ring-1 ring-stone-100 transition-all hover:-translate-y-0.5 hover:shadow-md hover:shadow-stone-200/60"
              >
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                  {p.images[0] && (
                    <Image src={p.images[0]} alt="" fill sizes="56px" className="object-cover" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{p.name}</p>
                  <p className="text-xs text-stone-400">
                    {p.categories?.name ?? "uncategorized"} · /{p.slug}
                  </p>
                </div>
                <div className="hidden text-right sm:block">
                  <p className="text-sm font-medium tabular-nums">
                    {formatPrice(p.price_cents)}
                  </p>
                  <p className="text-xs text-stone-400">{p.stock} in stock</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${
                    p.is_active
                      ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
                      : "bg-stone-100 text-stone-500 ring-stone-200"
                  }`}
                >
                  {p.is_active ? "Active" : "Hidden"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

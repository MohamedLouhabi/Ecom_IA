import Link from "next/link";
import { requireAdmin } from "@/lib/admin/guard";

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  products: { id: string }[];
};

export default async function AdminCategoriesPage() {
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug, description, products(id)")
    .order("name");
  if (error) console.error("[admin] categories list failed:", error);

  const categories = (data ?? []) as CategoryRow[];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="font-serif text-3xl font-semibold tracking-tight">
          Categories{" "}
          <span className="text-lg text-stone-400">({categories.length})</span>
        </h1>
        <Link
          href="/admin/categories/new"
          className="rounded-full bg-stone-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-stone-700"
        >
          + New category
        </Link>
      </div>

      {categories.length === 0 ? (
        <div className="rounded-3xl bg-white p-12 text-center ring-1 ring-stone-100">
          <p className="font-serif text-lg font-semibold">No categories yet</p>
          <p className="mt-1 text-sm text-stone-500">
            Create one to start organizing the catalog.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {categories.map((c) => (
            <li key={c.id}>
              <Link
                href={`/admin/categories/${c.id}`}
                className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-stone-100 transition-all hover:-translate-y-0.5 hover:shadow-md hover:shadow-stone-200/60"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{c.name}</p>
                  <p className="truncate text-xs text-stone-400">
                    /{c.slug}
                    {c.description && ` · ${c.description}`}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-600">
                  {c.products.length}{" "}
                  {c.products.length === 1 ? "product" : "products"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

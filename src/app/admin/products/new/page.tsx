import { requireAdmin } from "@/lib/admin/guard";
import { ProductForm } from "@/components/admin/product-form";
import type { Category } from "@/lib/types";

export default async function NewProductPage() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("categories").select("*").order("name");

  return (
    <div>
      <h1 className="mb-6 font-serif text-3xl font-semibold tracking-tight">
        New product
      </h1>
      <ProductForm categories={(data ?? []) as Category[]} />
    </div>
  );
}

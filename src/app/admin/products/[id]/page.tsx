import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/guard";
import { ProductForm } from "@/components/admin/product-form";
import type { Category, Product } from "@/lib/types";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const { supabase } = await requireAdmin();
  const [{ data: product }, { data: categories }] = await Promise.all([
    supabase.from("products").select("*").eq("id", id).maybeSingle(),
    supabase.from("categories").select("*").order("name"),
  ]);
  if (!product) notFound();

  return (
    <div>
      <h1 className="mb-6 font-serif text-3xl font-semibold tracking-tight">
        Edit product
      </h1>
      <ProductForm
        categories={(categories ?? []) as Category[]}
        product={product as Product}
      />
    </div>
  );
}

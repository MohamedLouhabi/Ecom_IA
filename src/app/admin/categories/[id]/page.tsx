import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/guard";
import { CategoryForm } from "@/components/admin/category-form";
import type { Category } from "@/lib/types";

export default async function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const { supabase } = await requireAdmin();
  const { data: category } = await supabase
    .from("categories")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!category) notFound();

  return (
    <div>
      <h1 className="mb-6 font-serif text-3xl font-semibold tracking-tight">
        Edit category
      </h1>
      <CategoryForm category={category as Category} />
    </div>
  );
}

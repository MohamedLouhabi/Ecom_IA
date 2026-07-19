import { requireAdmin } from "@/lib/admin/guard";
import { CategoryForm } from "@/components/admin/category-form";

export default async function NewCategoryPage() {
  await requireAdmin();
  return (
    <div>
      <h1 className="mb-6 font-serif text-3xl font-semibold tracking-tight">
        New category
      </h1>
      <CategoryForm />
    </div>
  );
}

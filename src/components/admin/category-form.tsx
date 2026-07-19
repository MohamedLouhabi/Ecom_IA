"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createCategory,
  updateCategory,
  deleteCategory,
} from "@/lib/admin/actions";
import { Field, FormError } from "@/components/auth/form-controls";
import type { Category } from "@/lib/types";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

export function CategoryForm({ category }: { category?: Category }) {
  const router = useRouter();
  const editing = Boolean(category);

  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(editing);
  const [description, setDescription] = useState(category?.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const payload = { name, slug: slug || slugify(name), description };
      const result = editing
        ? await updateCategory({ ...payload, id: category!.id })
        : await createCategory(payload);
      if (result.ok) {
        router.push("/admin/categories");
        router.refresh();
        return;
      }
      setError(result.error);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function onDelete() {
    if (!category) return;
    if (!window.confirm(`Delete the "${category.name}" category?`)) return;
    setPending(true);
    try {
      const result = await deleteCategory({ id: category.id });
      if (result.ok) {
        router.push("/admin/categories");
        router.refresh();
        return;
      }
      setError(result.error);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex max-w-xl flex-col gap-4">
      <FormError message={error} />
      <Field
        label="Name"
        type="text"
        required
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          if (!slugTouched) setSlug(slugify(e.target.value));
        }}
      />
      <Field
        label="Slug (URL)"
        type="text"
        required
        value={slug}
        onChange={(e) => {
          setSlugTouched(true);
          setSlug(e.target.value);
        }}
      />
      <Field
        label="Description"
        type="text"
        maxLength={200}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="One short line shown on the category page"
      />
      <div className="mt-2 flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-stone-900 px-7 py-3 text-sm font-medium text-white transition-all hover:bg-stone-700 active:scale-[0.98] disabled:opacity-60"
        >
          {pending ? "Saving…" : editing ? "Save changes" : "Create category"}
        </button>
        {editing && (
          <button
            type="button"
            onClick={onDelete}
            disabled={pending}
            className="rounded-full px-5 py-3 text-sm font-medium text-red-600 ring-1 ring-red-200 transition-colors hover:bg-red-50 disabled:opacity-60"
          >
            Delete
          </button>
        )}
      </div>
    </form>
  );
}

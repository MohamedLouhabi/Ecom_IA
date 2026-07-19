"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createProduct,
  updateProduct,
  deleteProduct,
} from "@/lib/admin/actions";
import { Field, FormError } from "@/components/auth/form-controls";
import type { Category, Product } from "@/lib/types";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

export function ProductForm({
  categories,
  product,
}: {
  categories: Category[];
  product?: Product;
}) {
  const router = useRouter();
  const editing = Boolean(product);

  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(editing);
  const [description, setDescription] = useState(product?.description ?? "");
  const [categoryId, setCategoryId] = useState(
    product?.category_id ?? categories[0]?.id ?? "",
  );
  const [price, setPrice] = useState(
    product ? (product.price_cents / 100).toFixed(2) : "",
  );
  const [stock, setStock] = useState(String(product?.stock ?? 0));
  const [isActive, setIsActive] = useState(product?.is_active ?? true);
  const [images, setImages] = useState<string[]>(
    product?.images.length ? product.images : [""],
  );

  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const priceCents = Math.round(parseFloat(price) * 100);
    if (!Number.isFinite(priceCents) || priceCents < 0) {
      setError("Enter a valid price.");
      return;
    }
    const stockNum = parseInt(stock, 10);
    if (!Number.isFinite(stockNum) || stockNum < 0) {
      setError("Enter a valid stock count.");
      return;
    }

    const payload = {
      name,
      slug: slug || slugify(name),
      description,
      categoryId,
      priceCents,
      stock: stockNum,
      isActive,
      images: images.map((u) => u.trim()).filter(Boolean),
    };

    setPending(true);
    try {
      const result = editing
        ? await updateProduct({ ...payload, id: product!.id })
        : await createProduct(payload);
      if (result.ok) {
        router.push("/admin/products");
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
    if (!product) return;
    if (!window.confirm(`Delete "${product.name}" permanently? Order history keeps its snapshot.`))
      return;
    setPending(true);
    try {
      const result = await deleteProduct({ id: product.id });
      if (result.ok) {
        router.push("/admin/products");
        router.refresh();
        return;
      }
      setError(result.error);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex max-w-2xl flex-col gap-4">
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

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-stone-700">
          Description
        </span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          maxLength={2000}
          className="w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm outline-none transition-all focus:border-stone-400 focus:ring-2 focus:ring-stone-200"
        />
      </label>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-stone-700">
            Category
          </span>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-stone-400 focus:ring-2 focus:ring-stone-200"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <Field
          label="Price (USD)"
          type="number"
          step="0.01"
          min="0"
          required
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="49.99"
        />
        <Field
          label="Stock"
          type="number"
          min="0"
          required
          value={stock}
          onChange={(e) => setStock(e.target.value)}
        />
      </div>

      {/* image URL management */}
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-stone-700">
          Images (first one is the cover)
        </legend>
        <p className="mb-2 text-xs text-stone-400">
          https URLs on images.unsplash.com, picsum.photos or Supabase storage.
        </p>
        <div className="flex flex-col gap-2">
          {images.map((url, i) => (
            <div key={i} className="flex items-center gap-2">
              {/* plain img: admin previews arbitrary allowed hosts without next/image config */}
              {url.trim() ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={url}
                  alt=""
                  className="h-10 w-10 shrink-0 rounded-lg bg-stone-100 object-cover"
                />
              ) : (
                <div className="h-10 w-10 shrink-0 rounded-lg bg-stone-100" />
              )}
              <input
                type="url"
                value={url}
                onChange={(e) =>
                  setImages((arr) => arr.map((u, j) => (j === i ? e.target.value : u)))
                }
                placeholder="https://images.unsplash.com/photo-…"
                className="w-full flex-1 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-stone-400 focus:ring-2 focus:ring-stone-200"
              />
              <button
                type="button"
                aria-label="Remove image"
                onClick={() => setImages((arr) => arr.filter((_, j) => j !== i))}
                className="shrink-0 rounded-full p-2 text-stone-400 transition-colors hover:bg-red-50 hover:text-red-600"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
        {images.length < 6 && (
          <button
            type="button"
            onClick={() => setImages((arr) => [...arr, ""])}
            className="mt-2 rounded-full px-4 py-2 text-sm font-medium text-stone-600 ring-1 ring-stone-200 transition-colors hover:bg-white"
          >
            + Add image URL
          </button>
        )}
      </fieldset>

      <label className="flex items-center gap-2.5 text-sm font-medium text-stone-700">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          className="h-4 w-4 accent-stone-900"
        />
        Visible in the storefront
      </label>

      <div className="mt-2 flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-stone-900 px-7 py-3 text-sm font-medium text-white transition-all hover:bg-stone-700 active:scale-[0.98] disabled:opacity-60"
        >
          {pending ? "Saving…" : editing ? "Save changes" : "Create product"}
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

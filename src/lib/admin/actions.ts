"use server";

import { z } from "zod";
import { getSupabase } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin/guard";

// image URLs must live on hosts our CSP + next/image config allow
const ALLOWED_IMAGE_HOSTS = [
  "images.unsplash.com",
  "picsum.photos",
  "fastly.picsum.photos",
];
const imageUrlSchema = z
  .string()
  .url()
  .max(500)
  .refine((url) => {
    try {
      const host = new URL(url).hostname;
      return (
        url.startsWith("https://") &&
        (ALLOWED_IMAGE_HOSTS.includes(host) || host.endsWith(".supabase.co"))
      );
    } catch {
      return false;
    }
  }, "Images must be https URLs on images.unsplash.com, picsum.photos or Supabase storage.");

const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and dashes only.")
    .max(80),
  description: z.string().trim().max(2000),
  categoryId: z.string().uuid(),
  priceCents: z.number().int().min(0).max(10_000_000),
  stock: z.number().int().min(0).max(100_000),
  isActive: z.boolean(),
  images: z.array(imageUrlSchema).max(6),
});

const updateProductSchema = productSchema.extend({ id: z.string().uuid() });
const deleteSchema = z.object({ id: z.string().uuid() });

const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and dashes only.")
    .max(60),
  description: z.string().trim().max(200),
});
const updateCategorySchema = categorySchema.extend({ id: z.string().uuid() });
const orderStatusSchema = z.object({
  orderId: z.string().uuid(),
  status: z.enum(["pending_payment", "paid", "shipped", "delivered", "cancelled"]),
});

type ActionResult = { ok: true } | { ok: false; error: string };

const UNAUTHORIZED: ActionResult = { ok: false, error: "Unauthorized." };
const GENERIC: ActionResult = { ok: false, error: "Something went wrong. Please try again." };

function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid input.";
}

async function adminSupabase() {
  const supabase = await getSupabase();
  return (await isAdmin(supabase)) ? supabase : null;
}

export async function createProduct(input: unknown): Promise<ActionResult> {
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  try {
    const supabase = await adminSupabase();
    if (!supabase) return UNAUTHORIZED;
    const d = parsed.data;
    const { error } = await supabase.from("products").insert({
      name: d.name,
      slug: d.slug,
      description: d.description,
      category_id: d.categoryId,
      price_cents: d.priceCents,
      stock: d.stock,
      is_active: d.isActive,
      images: d.images,
    });
    if (error) {
      if (error.code === "23505")
        return { ok: false, error: "That slug is already in use." };
      console.error("[admin] createProduct failed:", error);
      return GENERIC;
    }
    return { ok: true };
  } catch (err) {
    console.error("[admin] createProduct threw:", err);
    return GENERIC;
  }
}

export async function updateProduct(input: unknown): Promise<ActionResult> {
  const parsed = updateProductSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  try {
    const supabase = await adminSupabase();
    if (!supabase) return UNAUTHORIZED;
    const d = parsed.data;
    const { error } = await supabase
      .from("products")
      .update({
        name: d.name,
        slug: d.slug,
        description: d.description,
        category_id: d.categoryId,
        price_cents: d.priceCents,
        stock: d.stock,
        is_active: d.isActive,
        images: d.images,
      })
      .eq("id", d.id);
    if (error) {
      if (error.code === "23505")
        return { ok: false, error: "That slug is already in use." };
      console.error("[admin] updateProduct failed:", error);
      return GENERIC;
    }
    return { ok: true };
  } catch (err) {
    console.error("[admin] updateProduct threw:", err);
    return GENERIC;
  }
}

export async function deleteProduct(input: unknown): Promise<ActionResult> {
  const parsed = deleteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  try {
    const supabase = await adminSupabase();
    if (!supabase) return UNAUTHORIZED;
    // order history is safe: order_items snapshot name/price and null the FK
    const { error } = await supabase.from("products").delete().eq("id", parsed.data.id);
    if (error) {
      console.error("[admin] deleteProduct failed:", error);
      return GENERIC;
    }
    return { ok: true };
  } catch (err) {
    console.error("[admin] deleteProduct threw:", err);
    return GENERIC;
  }
}

export async function createCategory(input: unknown): Promise<ActionResult> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  try {
    const supabase = await adminSupabase();
    if (!supabase) return UNAUTHORIZED;
    const d = parsed.data;
    const { error } = await supabase.from("categories").insert({
      name: d.name,
      slug: d.slug,
      description: d.description || null,
    });
    if (error) {
      if (error.code === "23505")
        return { ok: false, error: "That slug is already in use." };
      console.error("[admin] createCategory failed:", error);
      return GENERIC;
    }
    return { ok: true };
  } catch (err) {
    console.error("[admin] createCategory threw:", err);
    return GENERIC;
  }
}

export async function updateCategory(input: unknown): Promise<ActionResult> {
  const parsed = updateCategorySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  try {
    const supabase = await adminSupabase();
    if (!supabase) return UNAUTHORIZED;
    const d = parsed.data;
    const { error } = await supabase
      .from("categories")
      .update({ name: d.name, slug: d.slug, description: d.description || null })
      .eq("id", d.id);
    if (error) {
      if (error.code === "23505")
        return { ok: false, error: "That slug is already in use." };
      console.error("[admin] updateCategory failed:", error);
      return GENERIC;
    }
    return { ok: true };
  } catch (err) {
    console.error("[admin] updateCategory threw:", err);
    return GENERIC;
  }
}

export async function deleteCategory(input: unknown): Promise<ActionResult> {
  const parsed = deleteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  try {
    const supabase = await adminSupabase();
    if (!supabase) return UNAUTHORIZED;
    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", parsed.data.id);
    if (error) {
      // FK restrict: products still reference this category
      if (error.code === "23503")
        return {
          ok: false,
          error: "This category still has products. Move or delete them first.",
        };
      console.error("[admin] deleteCategory failed:", error);
      return GENERIC;
    }
    return { ok: true };
  } catch (err) {
    console.error("[admin] deleteCategory threw:", err);
    return GENERIC;
  }
}

export async function updateOrderStatus(input: unknown): Promise<ActionResult> {
  const parsed = orderStatusSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  try {
    const supabase = await adminSupabase();
    if (!supabase) return UNAUTHORIZED;
    const { error } = await supabase
      .from("orders")
      .update({ status: parsed.data.status })
      .eq("id", parsed.data.orderId);
    if (error) {
      console.error("[admin] updateOrderStatus failed:", error);
      return GENERIC;
    }
    return { ok: true };
  } catch (err) {
    console.error("[admin] updateOrderStatus threw:", err);
    return GENERIC;
  }
}

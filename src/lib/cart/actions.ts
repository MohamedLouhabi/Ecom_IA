"use server";

import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { getSupabase, CART_COOKIE } from "@/lib/supabase/server";
import type { CartActionResult, CartPayload } from "@/lib/types";

const MAX_QTY = 99;

// zod first, DB second — nothing unvalidated ever reaches a query.
const addSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(MAX_QTY),
});
const updateSchema = z.object({
  itemId: z.string().uuid(),
  quantity: z.number().int().min(0).max(MAX_QTY),
});
const removeSchema = z.object({ itemId: z.string().uuid() });

const GENERIC_ERROR = "Something went wrong. Please try again.";

type Supabase = Awaited<ReturnType<typeof getSupabase>>;

// Without generated DB types, supabase-js types to-one joins as arrays even
// though PostgREST returns a single object for an FK join — normalize both.
function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

const CART_SELECT = `
  id,
  cart_items (
    id, product_id, quantity, created_at,
    products ( id, name, slug, images, price_cents, stock, is_active )
  )
`;

async function fetchCart(supabase: Supabase): Promise<CartPayload | null> {
  const { data, error } = await supabase
    .from("carts")
    .select(CART_SELECT)
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[cart] fetch failed:", error);
    return null;
  }
  if (!data) return null;

  const items = (data.cart_items ?? [])
    .map((row) => ({ ...row, product: one(row.products) }))
    .filter((row) => row.product !== null)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((row) => {
      const p = row.product!;
      return {
        id: row.id,
        productId: p.id,
        name: p.name,
        slug: p.slug,
        image: p.images[0] ?? null,
        priceCents: p.price_cents,
        quantity: row.quantity,
        stock: p.stock,
      };
    });

  return {
    id: data.id,
    items,
    subtotalCents: items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0),
    count: items.reduce((sum, i) => sum + i.quantity, 0),
  };
}

/**
 * Find the caller's cart, creating one if needed.
 * Logged-in: cart keyed by user_id (session cookie — never a client-sent id).
 * Guest: mint an unguessable token, store it httpOnly, and talk to the DB
 * with that token in the x-cart-token header so RLS lets us in.
 */
async function ensureCart(): Promise<{ supabase: Supabase; cartId: string }> {
  let supabase = await getSupabase();

  const existing = await supabase
    .from("carts")
    .select("id")
    .limit(1)
    .maybeSingle();
  if (existing.data) return { supabase, cartId: existing.data.id };

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data, error } = await supabase
      .from("carts")
      .insert({ user_id: user.id })
      .select("id")
      .single();
    if (error || !data) throw error ?? new Error("cart insert failed");
    return { supabase, cartId: data.id };
  }

  const token = randomUUID();
  supabase = await getSupabase(token);
  const { data, error } = await supabase
    .from("carts")
    .insert({ cart_token: token })
    .select("id")
    .single();
  if (error || !data) throw error ?? new Error("guest cart insert failed");

  const cookieStore = await cookies();
  cookieStore.set(CART_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });

  return { supabase, cartId: data.id };
}

export async function getCart(): Promise<CartPayload | null> {
  try {
    const supabase = await getSupabase();
    return await fetchCart(supabase);
  } catch (err) {
    // Next.js signals "this route is dynamic" by throwing — let that through.
    if (err && typeof err === "object" && "digest" in err) throw err;
    console.error("[cart] getCart:", err);
    return null;
  }
}

export async function addToCart(input: unknown): Promise<CartActionResult> {
  const parsed = addSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };

  try {
    const { productId, quantity } = parsed.data;
    const { supabase, cartId } = await ensureCart();

    const { data: product } = await supabase
      .from("products")
      .select("id, stock, is_active")
      .eq("id", productId)
      .maybeSingle();
    if (!product || !product.is_active)
      return { ok: false, error: "This product is unavailable." };
    if (product.stock < 1) return { ok: false, error: "Out of stock." };

    const { data: line } = await supabase
      .from("cart_items")
      .select("id, quantity")
      .eq("cart_id", cartId)
      .eq("product_id", productId)
      .maybeSingle();

    const target = Math.min(
      (line?.quantity ?? 0) + quantity,
      MAX_QTY,
      product.stock,
    );

    const { error } = line
      ? await supabase
          .from("cart_items")
          .update({ quantity: target })
          .eq("id", line.id)
      : await supabase
          .from("cart_items")
          .insert({ cart_id: cartId, product_id: productId, quantity: target });
    if (error) throw error;

    return { ok: true, cart: await fetchCart(supabase) };
  } catch (err) {
    console.error("[cart] addToCart:", err);
    return { ok: false, error: GENERIC_ERROR };
  }
}

export async function updateCartItem(input: unknown): Promise<CartActionResult> {
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };

  try {
    const { itemId, quantity } = parsed.data;
    const supabase = await getSupabase();

    if (quantity === 0) {
      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("id", itemId);
      if (error) throw error;
      return { ok: true, cart: await fetchCart(supabase) };
    }

    // Clamp to live stock; RLS guarantees the item belongs to this caller.
    const { data: line } = await supabase
      .from("cart_items")
      .select("id, products ( stock )")
      .eq("id", itemId)
      .maybeSingle();
    if (!line) return { ok: false, error: "Item not found." };

    const target = Math.min(
      quantity,
      MAX_QTY,
      one(line.products)?.stock ?? MAX_QTY,
    );
    const { error } = await supabase
      .from("cart_items")
      .update({ quantity: target })
      .eq("id", itemId);
    if (error) throw error;

    return { ok: true, cart: await fetchCart(supabase) };
  } catch (err) {
    console.error("[cart] updateCartItem:", err);
    return { ok: false, error: GENERIC_ERROR };
  }
}

export async function removeCartItem(input: unknown): Promise<CartActionResult> {
  const parsed = removeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };

  try {
    const supabase = await getSupabase();
    const { error } = await supabase
      .from("cart_items")
      .delete()
      .eq("id", parsed.data.itemId);
    if (error) throw error;

    return { ok: true, cart: await fetchCart(supabase) };
  } catch (err) {
    console.error("[cart] removeCartItem:", err);
    return { ok: false, error: GENERIC_ERROR };
  }
}

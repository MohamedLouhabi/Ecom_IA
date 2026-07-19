"use server";

import { z } from "zod";
import { getSupabase } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/auth/rate-limit";
import { paymentProvider } from "@/lib/payments/provider";
import { shippingSchema } from "@/lib/orders/validation";

const paySchema = z.object({ orderId: z.string().uuid() });

type PlaceOrderResult =
  | { ok: true; orderId: string }
  | { ok: false; error: string };

export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const parsed = shippingSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return { ok: false, error: first?.message ?? "Invalid input." };
  }

  try {
    const supabase = await getSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "Please log in to check out." };

    // stock is money: cap order creation at 8/hour per user
    const allowed = await rateLimit(supabase, "order", [user.id], 8, 3600);
    if (!allowed) {
      return { ok: false, error: "Too many orders placed. Please try again later." };
    }

    const s = parsed.data;
    const { data, error } = await supabase.rpc("place_order", {
      p_name: s.name,
      p_address: s.address,
      p_city: s.city,
      p_postal_code: s.postalCode,
      p_country: s.country,
    });

    if (error) {
      if (error.message.includes("insufficient_stock")) {
        return {
          ok: false,
          error:
            "Some items in your cart are no longer available in the requested quantity.",
        };
      }
      if (error.message.includes("cart_empty")) {
        return { ok: false, error: "Your cart is empty." };
      }
      console.error("[orders] place_order failed:", error);
      return { ok: false, error: "Something went wrong. Please try again." };
    }

    return { ok: true, orderId: data as string };
  } catch (err) {
    console.error("[orders] placeOrder threw:", err);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

type PayOrderResult = { ok: true } | { ok: false; error: string };

export async function payOrder(input: unknown): Promise<PayOrderResult> {
  const parsed = paySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };

  try {
    const supabase = await getSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "Please log in." };

    const result = await paymentProvider.pay(supabase, parsed.data.orderId);
    if (result.status === "paid") return { ok: true };
    if (result.status === "failed") return { ok: false, error: result.error };
    // requires_redirect is for a future real PSP; not reachable in simulation
    return { ok: false, error: "Payment could not be completed." };
  } catch (err) {
    console.error("[orders] payOrder threw:", err);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

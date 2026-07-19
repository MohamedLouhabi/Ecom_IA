import type { getSupabase } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof getSupabase>>;

export type PaymentResult =
  | { status: "paid" }
  | { status: "requires_redirect"; url: string }
  | { status: "failed"; error: string };

/**
 * The single seam where a real PSP plugs in.
 *
 * Stripe later: `pay()` creates a Checkout Session and returns
 * { status: "requires_redirect", url: session.url }; a webhook route then
 * settles the order server-side and stores the Stripe id in
 * orders.payment_reference. Nothing outside this file changes.
 */
export interface PaymentProvider {
  pay(supabase: Supabase, orderId: string): Promise<PaymentResult>;
}

const simulatedProvider: PaymentProvider = {
  async pay(supabase, orderId) {
    // settle_order_payment enforces ownership + pending_payment status in SQL
    const { error } = await supabase.rpc("settle_order_payment", {
      p_order_id: orderId,
    });
    if (error) {
      console.error("[payments] settle failed:", error);
      return { status: "failed", error: "Payment could not be completed." };
    }
    return { status: "paid" };
  },
};

export const paymentProvider: PaymentProvider = simulatedProvider;

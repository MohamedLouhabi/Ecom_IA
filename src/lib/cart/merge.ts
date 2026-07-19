import { cookies } from "next/headers";
import { z } from "zod";
import { CART_COOKIE, type getSupabase } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof getSupabase>>;

/**
 * After a successful login/signup, fold the guest cart (if any) into the
 * user's cart via the SECURITY DEFINER merge function, then retire the
 * guest-cart cookie. Never throws — a failed merge must not block login.
 */
export async function mergeGuestCartAfterLogin(supabase: Supabase) {
  try {
    const store = await cookies();
    const token = store.get(CART_COOKIE)?.value;
    if (!token) return;
    store.delete(CART_COOKIE);

    if (!z.string().uuid().safeParse(token).success) return;
    const { error } = await supabase.rpc("merge_guest_cart", { p_token: token });
    if (error) console.error("[cart] merge failed:", error);
  } catch (err) {
    console.error("[cart] merge threw:", err);
  }
}

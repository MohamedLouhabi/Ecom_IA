import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

export const CART_COOKIE = "cart_token";

/**
 * Server-side Supabase client (anon key + RLS).
 * - Auth session travels via httpOnly cookies (@supabase/ssr).
 * - Guest cart access: the secret cart token from the httpOnly cookie is
 *   forwarded as the x-cart-token header, which the RLS policies check.
 *   The browser never sees this token.
 */
export async function getSupabase(cartTokenOverride?: string) {
  const cookieStore = await cookies();
  const cartToken = cartTokenOverride ?? cookieStore.get(CART_COOKIE)?.value;

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a Server Component — safe to ignore; the
            // middleware/actions handle session refresh writes.
          }
        },
      },
      ...(cartToken
        ? { global: { headers: { "x-cart-token": cartToken } } }
        : {}),
    },
  );
}

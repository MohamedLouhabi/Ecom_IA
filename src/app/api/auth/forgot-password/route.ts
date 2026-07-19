import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase/server";
import { forgotPasswordSchema } from "@/lib/auth/validation";
import { rateLimit, clientIp } from "@/lib/auth/rate-limit";
import { isSameOrigin } from "@/lib/http/same-origin";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input." }, { status: 400 });
  }
  const { email } = parsed.data;

  try {
    const supabase = await getSupabase();

    const allowed = await rateLimit(supabase, "forgot", [clientIp(request), email]);
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again later." },
        { status: 429 },
      );
    }

    const origin = new URL(request.url).origin;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/auth/callback?next=/reset-password`,
    });
    if (error) console.error("[auth] reset email failed:", error.status, error.code);

    // identical response whether or not the account exists
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[auth] forgot-password threw:", err);
    return NextResponse.json({ ok: true });
  }
}

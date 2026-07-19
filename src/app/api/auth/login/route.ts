import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/auth/validation";
import { rateLimit, clientIp } from "@/lib/auth/rate-limit";
import { mergeGuestCartAfterLogin } from "@/lib/cart/merge";
import { isSameOrigin } from "@/lib/http/same-origin";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input." }, { status: 400 });
  }
  const { email, password } = parsed.data;

  try {
    const supabase = await getSupabase();

    // 5 attempts / 15 min per IP+email
    const allowed = await rateLimit(supabase, "login", [clientIp(request), email]);
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again later." },
        { status: 429 },
      );
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      // same message for wrong password / unknown email / unconfirmed —
      // no account enumeration
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 },
      );
    }

    await mergeGuestCartAfterLogin(supabase);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[auth] login threw:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

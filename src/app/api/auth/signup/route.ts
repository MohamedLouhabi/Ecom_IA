import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase/server";
import { signupSchema } from "@/lib/auth/validation";
import { rateLimit, clientIp } from "@/lib/auth/rate-limit";
import { mergeGuestCartAfterLogin } from "@/lib/cart/merge";
import { isSameOrigin } from "@/lib/http/same-origin";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }
  const { email, password, displayName } = parsed.data;

  try {
    const supabase = await getSupabase();

    // 5 attempts / 15 min per IP+email
    const allowed = await rateLimit(supabase, "signup", [clientIp(request), email]);
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again later." },
        { status: 429 },
      );
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName ?? null } },
    });

    if (error) {
      console.error("[auth] signup failed:", error.status, error.code);
      // generic: never reveal whether the email is already registered
      return NextResponse.json(
        { error: "Could not create the account. Please try again." },
        { status: 400 },
      );
    }

    // if email confirmation is disabled a session exists now — merge guest cart
    if (data.session) await mergeGuestCartAfterLogin(supabase);

    return NextResponse.json({ ok: true, needsConfirmation: !data.session });
  } catch (err) {
    console.error("[auth] signup threw:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

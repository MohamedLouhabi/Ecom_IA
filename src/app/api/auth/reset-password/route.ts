import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase/server";
import { resetPasswordSchema } from "@/lib/auth/validation";
import { rateLimit } from "@/lib/auth/rate-limit";
import { isSameOrigin } from "@/lib/http/same-origin";

/** Sets a new password for the recovery session created by the email link. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  try {
    const supabase = await getSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const allowed = await rateLimit(supabase, "reset", [user.id]);
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again later." },
        { status: 429 },
      );
    }

    const { error } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });
    if (error) {
      console.error("[auth] password reset failed:", error.status, error.code);
      return NextResponse.json(
        { error: "Could not update the password. Please try again." },
        { status: 400 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[auth] reset-password threw:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

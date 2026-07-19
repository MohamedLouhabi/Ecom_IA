import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase/server";

/** Exchanges the code from Supabase auth emails for a session cookie. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  // open-redirect guard: only same-site paths
  let next = url.searchParams.get("next") ?? "/";
  if (!next.startsWith("/") || next.startsWith("//")) next = "/";

  if (code && code.length <= 512) {
    try {
      const supabase = await getSupabase();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL(next, url.origin));
      console.error("[auth] code exchange failed:", error.status, error.code);
    } catch (err) {
      console.error("[auth] callback threw:", err);
    }
  }

  return NextResponse.redirect(new URL("/login?error=link", url.origin));
}

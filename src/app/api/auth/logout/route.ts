import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase/server";
import { isSameOrigin } from "@/lib/http/same-origin";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  try {
    const supabase = await getSupabase();
    await supabase.auth.signOut();
  } catch (err) {
    console.error("[auth] logout threw:", err);
  }
  // logout always "succeeds" from the client's perspective
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSupabase, CART_COOKIE } from "@/lib/supabase/server";
import { deleteAccountSchema } from "@/lib/auth/validation";
import { isSameOrigin } from "@/lib/http/same-origin";

/**
 * Deletes the caller's own account via the SECURITY DEFINER
 * delete_own_account() function — scoped to auth.uid(), so no service_role
 * key exists anywhere in this codebase.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  const parsed = deleteAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Type "DELETE" to confirm.' },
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

    const { error } = await supabase.rpc("delete_own_account");
    if (error) {
      console.error("[auth] account deletion failed:", error);
      return NextResponse.json(
        { error: "Something went wrong. Please try again." },
        { status: 500 },
      );
    }

    // server-side session rows are already gone (cascade); clear cookies
    await supabase.auth.signOut().catch(() => {});
    (await cookies()).delete(CART_COOKIE);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[auth] delete-account threw:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

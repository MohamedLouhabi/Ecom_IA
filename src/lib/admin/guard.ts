import { redirect } from "next/navigation";
import { getSupabase } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof getSupabase>>;

/** True only when the caller's profile row says role = 'admin'. */
export async function isAdmin(supabase: Supabase): Promise<boolean> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;
  const { data } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  return data?.role === "admin";
}

/** For admin PAGES: redirects non-admins away. */
export async function requireAdmin() {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");
  if (!(await isAdmin(supabase))) redirect("/");
  return { supabase, user };
}

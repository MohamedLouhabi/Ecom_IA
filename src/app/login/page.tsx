import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSupabase } from "@/lib/supabase/server";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Log in",
  robots: { index: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/account");

  const params = await searchParams;
  // open-redirect guard
  const next =
    params.next?.startsWith("/") && !params.next.startsWith("//")
      ? params.next
      : "/";

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to see your orders and pick up your cart where you left it."
      image="login"
    >
      {params.error === "link" && (
        <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          That link is invalid or has expired. Log in or request a new one.
        </p>
      )}
      <LoginForm next={next} />
    </AuthShell>
  );
}

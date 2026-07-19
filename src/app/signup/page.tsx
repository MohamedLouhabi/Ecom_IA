import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSupabase } from "@/lib/supabase/server";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = {
  title: "Sign up",
  robots: { index: false },
};

export default async function SignupPage() {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/account");

  return (
    <AuthShell
      title="Create your account"
      subtitle="Save your cart, track orders and check out faster."
      image="signup"
    >
      <SignupForm />
    </AuthShell>
  );
}

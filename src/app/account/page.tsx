import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSupabase } from "@/lib/supabase/server";
import {
  ChangePasswordForm,
  DeleteAccountForm,
  SignOutButton,
} from "@/components/auth/account-forms";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false },
};

export default async function AccountPage() {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // middleware already guards this — belt and suspenders
  if (!user) redirect("/login?next=/account");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, email, created_at")
    .eq("id", user.id)
    .maybeSingle();

  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
      })
    : null;

  return (
    <div className="mx-auto max-w-2xl px-4 pb-20 sm:px-6">
      <div className="animate-fade-up flex items-center justify-between py-10">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {profile?.display_name
              ? `Hi, ${profile.display_name}`
              : "Your account"}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            {profile?.email ?? user.email}
            {memberSince && ` · Member since ${memberSince}`}
          </p>
        </div>
        <SignOutButton />
      </div>

      <Link
        href="/account/orders"
        className="animate-fade-up mb-6 flex items-center justify-between rounded-2xl bg-white p-6 ring-1 ring-zinc-100 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-zinc-200/50"
      >
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Your orders</h2>
          <p className="mt-0.5 text-sm text-zinc-500">
            Track payments and order history
          </p>
        </div>
        <span aria-hidden className="text-zinc-400">→</span>
      </Link>

      <section className="animate-fade-up rounded-2xl bg-white p-6 ring-1 ring-zinc-100" style={{ animationDelay: "60ms" }}>
        <h2 className="mb-4 text-lg font-semibold tracking-tight">
          Change password
        </h2>
        <ChangePasswordForm />
      </section>

      <section className="animate-fade-up mt-6 rounded-2xl bg-white p-6 ring-1 ring-red-100" style={{ animationDelay: "120ms" }}>
        <h2 className="mb-4 text-lg font-semibold tracking-tight text-red-700">
          Danger zone
        </h2>
        <DeleteAccountForm />
      </section>
    </div>
  );
}

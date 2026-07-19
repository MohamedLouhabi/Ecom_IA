import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = {
  title: "Set new password",
  robots: { index: false },
};

// Reachable only with a valid recovery session (middleware redirects others).
export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Choose a new password"
      subtitle="You're signed in through the email link. Set a new password to finish."
      image="reset"
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import {
  Field,
  SubmitButton,
  FormError,
  postJson,
} from "@/components/auth/form-controls";
import { AuthLink } from "@/components/auth/auth-shell";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const res = await postJson("/api/auth/forgot-password", { email });
      if (res.ok) setSent(true);
      else setError((res.data.error as string) ?? "Something went wrong.");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  if (sent) {
    return (
      <div className="animate-fade-up rounded-2xl bg-emerald-50 p-6">
        <h2 className="font-semibold text-emerald-900">Email on its way</h2>
        <p className="mt-1 text-sm text-emerald-800">
          If an account exists for <strong>{email}</strong>, you&apos;ll receive
          a password reset link shortly.
        </p>
        <p className="mt-4 text-sm">
          <AuthLink href="/login">Back to login</AuthLink>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormError message={error} />
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
      />
      <SubmitButton pending={pending}>Send reset link</SubmitButton>
      <p className="text-center text-sm text-zinc-500">
        Remembered it? <AuthLink href="/login">Log in</AuthLink>
      </p>
    </form>
  );
}

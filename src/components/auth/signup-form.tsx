"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Field,
  SubmitButton,
  FormError,
  passwordIssue,
  postJson,
} from "@/components/auth/form-controls";
import { AuthLink } from "@/components/auth/auth-shell";

export function SignupForm() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const issue = passwordIssue(password);
    setPwError(issue);
    if (issue) return;

    setPending(true);
    try {
      const res = await postJson("/api/auth/signup", {
        email,
        password,
        displayName: displayName.trim() || undefined,
      });
      if (res.ok) {
        if (res.data.needsConfirmation) {
          setNeedsConfirmation(true);
        } else {
          router.push("/");
          router.refresh();
        }
        return;
      }
      setError((res.data.error as string) ?? "Something went wrong.");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  if (needsConfirmation) {
    return (
      <div className="animate-fade-up rounded-2xl bg-emerald-50 p-6">
        <h2 className="font-semibold text-emerald-900">Check your inbox</h2>
        <p className="mt-1 text-sm text-emerald-800">
          We sent a confirmation link to <strong>{email}</strong>. Click it to
          activate your account, then log in.
        </p>
        <p className="mt-4 text-sm">
          <AuthLink href="/login">Go to login</AuthLink>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormError message={error} />
      <Field
        label="Name"
        type="text"
        autoComplete="name"
        maxLength={60}
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        placeholder="How should we greet you?"
      />
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
      />
      <Field
        label="Password"
        type="password"
        autoComplete="new-password"
        required
        value={password}
        onChange={(e) => {
          setPassword(e.target.value);
          if (pwError) setPwError(passwordIssue(e.target.value));
        }}
        placeholder="••••••••••"
        error={pwError}
      />
      <p className="-mt-2 text-xs text-zinc-400">
        At least 10 characters, with letters and numbers.
      </p>
      <SubmitButton pending={pending}>Create account</SubmitButton>
      <p className="text-center text-sm text-zinc-500">
        Already have an account? <AuthLink href="/login">Log in</AuthLink>
      </p>
    </form>
  );
}

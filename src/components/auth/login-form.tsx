"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Field,
  SubmitButton,
  FormError,
  postJson,
} from "@/components/auth/form-controls";
import { AuthLink } from "@/components/auth/auth-shell";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const res = await postJson("/api/auth/login", { email, password });
      if (res.ok) {
        router.push(next);
        router.refresh();
        return;
      }
      setError((res.data.error as string) ?? "Something went wrong.");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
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
      <Field
        label="Password"
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="••••••••••"
      />
      <div className="-mt-1 text-right">
        <AuthLink href="/forgot-password">Forgot password?</AuthLink>
      </div>
      <SubmitButton pending={pending}>Log in</SubmitButton>
      <p className="text-center text-sm text-zinc-500">
        No account yet? <AuthLink href="/signup">Sign up</AuthLink>
      </p>
    </form>
  );
}

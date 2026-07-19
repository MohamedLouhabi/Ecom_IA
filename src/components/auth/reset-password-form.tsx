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

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const issue = passwordIssue(password);
    setPwError(issue);
    if (issue) return;

    setPending(true);
    try {
      const res = await postJson("/api/auth/reset-password", { password });
      if (res.ok) {
        router.push("/account");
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
        label="New password"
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
      <SubmitButton pending={pending}>Set new password</SubmitButton>
    </form>
  );
}

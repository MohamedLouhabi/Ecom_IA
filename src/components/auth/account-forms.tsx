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

export function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setDone(false);

    const issue = passwordIssue(newPassword);
    setPwError(issue);
    if (issue) return;

    setPending(true);
    try {
      const res = await postJson("/api/auth/change-password", {
        currentPassword,
        newPassword,
      });
      if (res.ok) {
        setDone(true);
        setCurrentPassword("");
        setNewPassword("");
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
      {done && (
        <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Password updated.
        </p>
      )}
      <Field
        label="Current password"
        type="password"
        autoComplete="current-password"
        required
        value={currentPassword}
        onChange={(e) => setCurrentPassword(e.target.value)}
      />
      <Field
        label="New password"
        type="password"
        autoComplete="new-password"
        required
        value={newPassword}
        onChange={(e) => {
          setNewPassword(e.target.value);
          if (pwError) setPwError(passwordIssue(e.target.value));
        }}
        error={pwError}
      />
      <p className="-mt-2 text-xs text-zinc-400">
        At least 10 characters, with letters and numbers.
      </p>
      <SubmitButton pending={pending}>Update password</SubmitButton>
    </form>
  );
}

export function DeleteAccountForm() {
  const router = useRouter();
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const res = await postJson("/api/auth/delete-account", { confirm });
      if (res.ok) {
        router.push("/");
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
      <p className="text-sm text-zinc-600">
        This permanently deletes your account, profile and cart. Orders are
        kept for bookkeeping. This cannot be undone.
      </p>
      <FormError message={error} />
      <Field
        label='Type "DELETE" to confirm'
        type="text"
        autoComplete="off"
        required
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        placeholder="DELETE"
      />
      <button
        type="submit"
        disabled={pending || confirm !== "DELETE"}
        className="w-full rounded-full bg-red-600 py-3 text-sm font-medium text-white transition-all hover:bg-red-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "Deleting…" : "Delete my account"}
      </button>
    </form>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onClick() {
    setPending(true);
    try {
      await postJson("/api/auth/logout", {});
      router.push("/");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      onClick={onClick}
      disabled={pending}
      className="rounded-full px-4 py-2 text-sm font-medium text-zinc-600 ring-1 ring-zinc-200 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-50"
    >
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}

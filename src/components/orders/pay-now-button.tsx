"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { payOrder } from "@/lib/orders/actions";

export function PayNowButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    setError(null);
    setPending(true);
    try {
      const result = await payOrder({ orderId });
      if (result.ok) {
        router.refresh();
        return;
      }
      setError(result.error);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={onClick}
        disabled={pending}
        className="rounded-full bg-stone-900 px-8 py-3.5 text-sm font-medium tracking-wide text-white transition-all hover:bg-stone-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Processing…" : "Pay now"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <p className="text-xs text-stone-400">
        Demo payment. No card required yet.
      </p>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateOrderStatus } from "@/lib/admin/actions";

const STATUSES = [
  "pending_payment",
  "paid",
  "shipped",
  "delivered",
  "cancelled",
] as const;

const LABELS: Record<string, string> = {
  pending_payment: "Awaiting payment",
  paid: "Paid",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export function OrderStatusSelect({
  orderId,
  status,
}: {
  orderId: string;
  status: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function onChange(next: string) {
    const prev = value;
    setValue(next);
    setError(false);
    setPending(true);
    try {
      const result = await updateOrderStatus({ orderId, status: next });
      if (!result.ok) {
        setValue(prev);
        setError(true);
        return;
      }
      router.refresh();
    } catch {
      setValue(prev);
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <select
        value={value}
        disabled={pending}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Order status"
        className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium outline-none focus:border-stone-400 focus:ring-2 focus:ring-stone-200 disabled:opacity-60"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {LABELS[s]}
          </option>
        ))}
      </select>
      {error && <span className="text-xs text-red-600">Update failed</span>}
    </div>
  );
}

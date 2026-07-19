const STYLES: Record<string, { label: string; className: string }> = {
  pending_payment: {
    label: "Awaiting payment",
    className: "bg-amber-50 text-amber-800 ring-amber-200",
  },
  paid: { label: "Paid", className: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  shipped: { label: "Shipped", className: "bg-sky-50 text-sky-800 ring-sky-200" },
  delivered: {
    label: "Delivered",
    className: "bg-stone-100 text-stone-700 ring-stone-200",
  },
  cancelled: { label: "Cancelled", className: "bg-red-50 text-red-700 ring-red-200" },
};

export function StatusBadge({ status }: { status: string }) {
  const s = STYLES[status] ?? {
    label: status,
    className: "bg-stone-100 text-stone-700 ring-stone-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ring-1 ${s.className}`}
    >
      {s.label}
    </span>
  );
}

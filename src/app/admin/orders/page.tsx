import { requireAdmin } from "@/lib/admin/guard";
import { OrderStatusSelect } from "@/components/admin/order-status-select";
import { formatPrice } from "@/lib/format";

type AdminOrder = {
  id: string;
  user_id: string | null;
  status: string;
  total_cents: number;
  created_at: string;
  shipping_name: string;
  shipping_city: string;
  shipping_country: string;
  order_items: { id: string; product_name: string; quantity: number }[];
};

export default async function AdminOrdersPage() {
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, user_id, status, total_cents, created_at, shipping_name, shipping_city, shipping_country, order_items(id, product_name, quantity)",
    )
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) console.error("[admin] orders list failed:", error);

  const orders = (data ?? []) as AdminOrder[];

  // orders → profiles has no direct FK, so resolve emails in one extra query
  const userIds = [...new Set(orders.map((o) => o.user_id).filter(Boolean))] as string[];
  const emails = new Map<string, string>();
  if (userIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, email")
      .in("id", userIds);
    for (const p of profiles ?? []) emails.set(p.id, p.email);
  }

  return (
    <div>
      <h1 className="mb-6 font-serif text-3xl font-semibold tracking-tight">
        Orders <span className="text-lg text-stone-400">({orders.length})</span>
      </h1>

      {orders.length === 0 ? (
        <div className="rounded-3xl bg-white p-12 text-center ring-1 ring-stone-100">
          <p className="font-serif text-lg font-semibold">No orders yet</p>
          <p className="mt-1 text-sm text-stone-500">
            They&apos;ll appear here the moment someone checks out.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {orders.map((order) => (
            <li
              key={order.id}
              className="flex flex-col gap-3 rounded-2xl bg-white p-5 ring-1 ring-stone-100 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="font-mono text-xs text-stone-400">
                  #{order.id.slice(0, 8).toUpperCase()} ·{" "}
                  {new Date(order.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
                <p className="mt-1 truncate text-sm font-medium">
                  {order.shipping_name}
                  <span className="font-normal text-stone-400">
                    {" · "}
                    {order.user_id
                      ? (emails.get(order.user_id) ?? "unknown")
                      : "account deleted"}
                  </span>
                </p>
                <p className="mt-0.5 truncate text-xs text-stone-500">
                  {order.order_items
                    .map((i) => `${i.product_name} ×${i.quantity}`)
                    .join(", ")}
                  {" · "}
                  {order.shipping_city}, {order.shipping_country}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-4">
                <span className="font-serif text-lg font-semibold tabular-nums">
                  {formatPrice(order.total_cents)}
                </span>
                <OrderStatusSelect orderId={order.id} status={order.status} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

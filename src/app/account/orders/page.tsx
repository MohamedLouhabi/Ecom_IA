import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSupabase } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/orders/status-badge";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "Your orders",
  robots: { index: false },
};

type OrderRow = {
  id: string;
  status: string;
  total_cents: number;
  created_at: string;
  order_items: { id: string; product_name: string; quantity: number }[];
};

export default async function OrdersPage() {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account/orders");

  const { data, error } = await supabase
    .from("orders")
    .select("id, status, total_cents, created_at, order_items(id, product_name, quantity)")
    .order("created_at", { ascending: false });
  if (error) console.error("[orders] list failed:", error);

  const orders = (data ?? []) as OrderRow[];

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 sm:px-6">
      <div className="animate-fade-up py-10 sm:py-14">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">
          <Link href="/account" className="hover:text-stone-600">Account</Link>
          {" / orders"}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
          Your orders
        </h1>
      </div>

      {orders.length === 0 ? (
        <div className="animate-fade-up rounded-3xl bg-white p-12 text-center ring-1 ring-stone-100">
          <p className="font-serif text-lg font-semibold">Nothing here yet</p>
          <p className="mt-1 text-sm text-stone-500">
            When you place an order, it will show up here.
          </p>
          <Link
            href="/products"
            className="mt-6 inline-block rounded-full bg-stone-900 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-stone-700"
          >
            Start shopping
          </Link>
        </div>
      ) : (
        <ul className="stagger flex flex-col gap-4">
          {orders.map((order) => {
            const itemCount = order.order_items.reduce((n, i) => n + i.quantity, 0);
            const preview = order.order_items
              .map((i) => i.product_name)
              .slice(0, 2)
              .join(", ");
            const more = order.order_items.length - 2;
            return (
              <li key={order.id}>
                <Link
                  href={`/account/orders/${order.id}`}
                  className="flex flex-col gap-3 rounded-3xl bg-white p-6 ring-1 ring-stone-100 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-stone-200/50 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs text-stone-400">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </span>
                      <StatusBadge status={order.status} />
                    </div>
                    <p className="mt-2 truncate text-sm text-stone-600">
                      {preview}
                      {more > 0 && ` + ${more} more`}
                    </p>
                    <p className="mt-1 text-xs text-stone-400">
                      {new Date(order.created_at).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}{" "}
                      · {itemCount} {itemCount === 1 ? "item" : "items"}
                    </p>
                  </div>
                  <span className="font-serif text-lg font-semibold tabular-nums">
                    {formatPrice(order.total_cents)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

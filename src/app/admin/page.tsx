import Link from "next/link";
import { requireAdmin } from "@/lib/admin/guard";
import { formatPrice } from "@/lib/format";

export default async function AdminOverviewPage() {
  const { supabase } = await requireAdmin();

  const [products, activeProducts, orders, pendingOrders, logs, revenue] =
    await Promise.all([
      supabase.from("products").select("id", { count: "exact", head: true }),
      supabase
        .from("products")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true),
      supabase.from("orders").select("id", { count: "exact", head: true }),
      supabase
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending_payment"),
      supabase.from("agent_logs").select("id", { count: "exact", head: true }),
      supabase.from("orders").select("total_cents").in("status", ["paid", "shipped", "delivered"]),
    ]);

  const revenueCents = (revenue.data ?? []).reduce(
    (sum, o) => sum + (o.total_cents ?? 0),
    0,
  );

  const stats = [
    { label: "Products", value: `${activeProducts.count ?? 0} active / ${products.count ?? 0}`, href: "/admin/products" },
    { label: "Orders", value: String(orders.count ?? 0), href: "/admin/orders" },
    { label: "Awaiting payment", value: String(pendingOrders.count ?? 0), href: "/admin/orders" },
    { label: "Paid revenue", value: formatPrice(revenueCents), href: "/admin/orders" },
    { label: "Agent conversations", value: String(logs.count ?? 0), href: "/admin/agent-logs" },
  ];

  return (
    <div>
      <h1 className="mb-6 font-serif text-3xl font-semibold tracking-tight">
        Overview
      </h1>
      <div className="stagger grid grid-cols-2 gap-4 lg:grid-cols-3">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="rounded-3xl bg-white p-5 ring-1 ring-stone-100 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-stone-200/50"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-stone-400">
              {s.label}
            </p>
            <p className="mt-2 font-serif text-2xl font-semibold tabular-nums">
              {s.value}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}

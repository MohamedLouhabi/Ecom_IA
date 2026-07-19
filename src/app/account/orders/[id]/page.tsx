import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { z } from "zod";
import { getSupabase } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/orders/status-badge";
import { PayNowButton } from "@/components/orders/pay-now-button";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "Order details",
  robots: { index: false },
};

type OrderDetail = {
  id: string;
  status: string;
  total_cents: number;
  created_at: string;
  shipping_name: string;
  shipping_address: string;
  shipping_city: string;
  shipping_postal_code: string;
  shipping_country: string;
  order_items: {
    id: string;
    product_name: string;
    unit_price_cents: number;
    quantity: number;
    products: { images: string[]; slug: string } | { images: string[]; slug: string }[] | null;
  }[];
};

function productOf(item: OrderDetail["order_items"][number]) {
  const p = item.products;
  return Array.isArray(p) ? (p[0] ?? null) : p;
}

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string }>;
}) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account/orders");

  // RLS scopes this to the caller's own orders
  const { data, error } = await supabase
    .from("orders")
    .select(
      `id, status, total_cents, created_at,
       shipping_name, shipping_address, shipping_city, shipping_postal_code, shipping_country,
       order_items(id, product_name, unit_price_cents, quantity, products(images, slug))`,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) console.error("[orders] detail failed:", error);

  const order = data as OrderDetail | null;
  if (!order) notFound();

  const { placed } = await searchParams;

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 sm:px-6">
      <div className="animate-fade-up py-10 sm:py-14">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">
          <Link href="/account/orders" className="hover:text-stone-600">
            Orders
          </Link>
          {" / #"}
          {order.id.slice(0, 8).toUpperCase()}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-4">
          <h1 className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
            Order #{order.id.slice(0, 8).toUpperCase()}
          </h1>
          <StatusBadge status={order.status} />
        </div>
        <p className="mt-2 text-sm text-stone-400">
          Placed{" "}
          {new Date(order.created_at).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>

      {placed === "1" && (
        <div className="animate-fade-up mb-6 rounded-2xl bg-emerald-50 px-5 py-4 text-sm text-emerald-800">
          <strong>Order placed.</strong> We&apos;ve reserved your items. Complete
          the payment below and we&apos;ll get packing.
        </div>
      )}

      {order.status === "pending_payment" && (
        <div className="animate-fade-up mb-6 rounded-3xl bg-white p-6 ring-1 ring-amber-200">
          <h2 className="font-serif text-lg font-semibold">Complete your payment</h2>
          <p className="mb-4 mt-1 text-sm text-stone-500">
            {formatPrice(order.total_cents)}. Your items stay reserved in the
            meantime.
          </p>
          <PayNowButton orderId={order.id} />
        </div>
      )}

      <section className="animate-fade-up rounded-3xl bg-white p-6 ring-1 ring-stone-100">
        <h2 className="mb-2 font-serif text-lg font-semibold">Items</h2>
        <ul className="divide-y divide-stone-100">
          {order.order_items.map((item) => {
            const product = productOf(item);
            return (
              <li key={item.id} className="flex items-center gap-4 py-4">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                  {product?.images[0] && (
                    <Image
                      src={product.images[0]}
                      alt={item.product_name}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  {product ? (
                    <Link
                      href={`/products/${product.slug}`}
                      className="text-sm font-medium hover:underline"
                    >
                      {item.product_name}
                    </Link>
                  ) : (
                    <span className="text-sm font-medium">{item.product_name}</span>
                  )}
                  <p className="text-xs text-stone-500">
                    {formatPrice(item.unit_price_cents)} × {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-medium tabular-nums">
                  {formatPrice(item.unit_price_cents * item.quantity)}
                </span>
              </li>
            );
          })}
        </ul>
        <div className="flex justify-between border-t border-stone-100 pt-4">
          <span className="font-medium">Total</span>
          <span className="font-serif text-lg font-semibold tabular-nums">
            {formatPrice(order.total_cents)}
          </span>
        </div>
      </section>

      <section
        className="animate-fade-up mt-6 rounded-3xl bg-white p-6 ring-1 ring-stone-100"
        style={{ animationDelay: "80ms" }}
      >
        <h2 className="mb-2 font-serif text-lg font-semibold">Shipping to</h2>
        <address className="text-sm not-italic leading-relaxed text-stone-600">
          {order.shipping_name}
          <br />
          {order.shipping_address}
          <br />
          {order.shipping_city}, {order.shipping_postal_code}
          <br />
          {order.shipping_country}
        </address>
      </section>
    </div>
  );
}

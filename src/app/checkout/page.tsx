import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSupabase } from "@/lib/supabase/server";
import { getCart } from "@/lib/cart/actions";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default async function CheckoutPage() {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/checkout");

  const cart = await getCart();

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-serif text-3xl font-semibold tracking-tight">
          Your cart is empty
        </h1>
        <p className="mt-3 text-stone-500">
          Add something you love, then come back to check out.
        </p>
        <Link
          href="/products"
          className="mt-8 inline-block rounded-full bg-stone-900 px-7 py-3 text-sm font-medium text-white transition-colors hover:bg-stone-700"
        >
          Browse the collection
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
      <div className="animate-fade-up py-10 sm:py-14">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">
          Almost there
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
          Checkout
        </h1>
      </div>

      <div className="grid gap-10 lg:grid-cols-5 lg:gap-14">
        {/* shipping */}
        <section className="animate-fade-up lg:col-span-3" aria-label="Shipping address">
          <h2 className="mb-5 font-serif text-xl font-semibold">
            Where should we send it?
          </h2>
          <CheckoutForm />
        </section>

        {/* summary */}
        <aside
          className="animate-fade-up h-fit rounded-3xl bg-white p-6 ring-1 ring-stone-100 lg:col-span-2"
          style={{ animationDelay: "80ms" }}
          aria-label="Order summary"
        >
          <h2 className="mb-4 font-serif text-xl font-semibold">Your order</h2>
          <ul className="divide-y divide-stone-100">
            {cart.items.map((item) => (
              <li key={item.id} className="flex items-center gap-4 py-3.5">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                  {item.image && (
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.name}</p>
                  <p className="text-xs text-stone-500">Qty {item.quantity}</p>
                </div>
                <span className="text-sm font-medium tabular-nums">
                  {formatPrice(item.priceCents * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2 border-t border-stone-100 pt-4 text-sm">
            <div className="flex justify-between text-stone-500">
              <dt>Subtotal</dt>
              <dd className="tabular-nums">{formatPrice(cart.subtotalCents)}</dd>
            </div>
            <div className="flex justify-between text-stone-500">
              <dt>Shipping</dt>
              <dd>{cart.subtotalCents >= 5000 ? "Complimentary" : "At checkout"}</dd>
            </div>
            <div className="flex justify-between border-t border-stone-100 pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatPrice(cart.subtotalCents)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}

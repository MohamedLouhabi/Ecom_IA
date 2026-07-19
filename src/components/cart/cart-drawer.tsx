"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/cart/cart-provider";
import { formatPrice } from "@/lib/format";

export function CartDrawer() {
  const { cart, isOpen, busy, error, closeCart, update, remove } = useCart();

  // Escape closes; lock body scroll while open.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [isOpen, closeCart]);

  const items = cart?.items ?? [];

  return (
    <div
      aria-hidden={!isOpen}
      className={`fixed inset-0 z-50 ${isOpen ? "" : "pointer-events-none"}`}
    >
      {/* overlay */}
      <div
        onClick={closeCart}
        className={`absolute inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* panel */}
      <aside
        role="dialog"
        aria-label="Shopping cart"
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl transition-transform duration-300 ease-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <header className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
          <h2 className="font-serif text-xl font-semibold tracking-tight">
            Your cart{" "}
            {cart && cart.count > 0 && (
              <span className="text-sm font-normal text-zinc-500">
                ({cart.count} {cart.count === 1 ? "item" : "items"})
              </span>
            )}
          </h2>
          <button
            onClick={closeCart}
            aria-label="Close cart"
            className="rounded-full p-2 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </header>

        {error && (
          <p className="mx-5 mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 text-zinc-400">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 7h12l1 13H5L6 7Z" />
                <path d="M9 7a3 3 0 0 1 6 0" />
              </svg>
            </div>
            <p className="text-zinc-600">Your cart is empty.</p>
            <button
              onClick={closeCart}
              className="rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700"
            >
              Continue shopping
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-zinc-100 overflow-y-auto px-5">
              {items.map((item) => (
                <li key={item.id} className="flex gap-4 py-4">
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={closeCart}
                    className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-zinc-100"
                  >
                    {item.image && (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    )}
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={closeCart}
                        className="truncate text-sm font-medium hover:underline"
                      >
                        {item.name}
                      </Link>
                      <button
                        onClick={() => remove(item.id)}
                        disabled={busy}
                        aria-label={`Remove ${item.name}`}
                        className="shrink-0 text-zinc-400 transition-colors hover:text-red-600 disabled:opacity-40"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                          <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                        </svg>
                      </button>
                    </div>

                    <p className="mt-0.5 text-sm text-zinc-500">
                      {formatPrice(item.priceCents)}
                    </p>

                    <div className="mt-auto flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-zinc-200">
                        <button
                          onClick={() => update(item.id, item.quantity - 1)}
                          disabled={busy}
                          aria-label="Decrease quantity"
                          className="px-2.5 py-1 text-zinc-600 transition-colors hover:text-zinc-900 disabled:opacity-40"
                        >
                          −
                        </button>
                        <span className="min-w-6 text-center text-sm tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => update(item.id, item.quantity + 1)}
                          disabled={busy || item.quantity >= Math.min(99, item.stock)}
                          aria-label="Increase quantity"
                          className="px-2.5 py-1 text-zinc-600 transition-colors hover:text-zinc-900 disabled:opacity-40"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-sm font-medium tabular-nums">
                        {formatPrice(item.priceCents * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <footer className="border-t border-zinc-100 px-5 py-4">
              <div className="mb-3 flex items-center justify-between text-sm">
                <span className="text-zinc-500">Subtotal</span>
                <span className="text-base font-semibold tabular-nums">
                  {formatPrice(cart!.subtotalCents)}
                </span>
              </div>
              <p className="mb-3 text-xs text-zinc-400">
                Shipping and taxes calculated at checkout.
              </p>
              <Link
                href="/checkout"
                onClick={closeCart}
                className="block w-full rounded-full bg-stone-900 py-3 text-center text-sm font-medium tracking-wide text-white transition-all hover:bg-stone-700 active:scale-[0.98]"
              >
                Proceed to checkout
              </Link>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

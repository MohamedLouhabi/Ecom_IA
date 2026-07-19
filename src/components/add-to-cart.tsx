"use client";

import { useState } from "react";
import { useCart } from "@/components/cart/cart-provider";

export function AddToCart({
  productId,
  stock,
}: {
  productId: string;
  stock: number;
}) {
  const { add, busy, error } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const max = Math.min(stock, 99);
  const outOfStock = stock === 0;

  async function handleAdd() {
    const ok = await add(productId, quantity);
    if (ok) {
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <div className="flex items-center rounded-full border border-zinc-200 bg-white">
          <button
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={outOfStock || quantity <= 1}
            aria-label="Decrease quantity"
            className="px-4 py-2.5 text-zinc-600 transition-colors hover:text-zinc-900 disabled:opacity-40"
          >
            −
          </button>
          <span className="min-w-8 text-center text-sm font-medium tabular-nums">
            {quantity}
          </span>
          <button
            onClick={() => setQuantity((q) => Math.min(max, q + 1))}
            disabled={outOfStock || quantity >= max}
            aria-label="Increase quantity"
            className="px-4 py-2.5 text-zinc-600 transition-colors hover:text-zinc-900 disabled:opacity-40"
          >
            +
          </button>
        </div>

        <button
          onClick={handleAdd}
          disabled={busy || outOfStock}
          className="flex-1 rounded-full bg-zinc-900 py-3 text-sm font-medium text-white transition-all hover:bg-zinc-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {outOfStock
            ? "Out of stock"
            : busy
              ? "Adding…"
              : added
                ? "Added ✓"
                : "Add to cart"}
        </button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

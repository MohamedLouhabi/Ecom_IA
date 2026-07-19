import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import type { ProductWithCategory } from "@/lib/types";

export function ProductCard({ product }: { product: ProductWithCategory }) {
  const image = product.images[0];
  const lowStock = product.stock > 0 && product.stock <= 10;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-stone-200/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-stone-300/40"
    >
      <div className="relative aspect-square overflow-hidden bg-stone-100">
        {image && (
          <Image
            src={image}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        )}
        {product.stock === 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-stone-900/80 px-2.5 py-1 text-xs font-medium text-white">
            Out of stock
          </span>
        )}
        {lowStock && (
          <span className="absolute left-3 top-3 rounded-full bg-bronze/90 px-2.5 py-1 text-xs font-medium text-white">
            Only a few left
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-5">
        {product.categories && (
          <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-stone-400">
            {product.categories.name}
          </span>
        )}
        <h3 className="font-serif text-base font-semibold leading-snug text-stone-900">
          {product.name}
        </h3>
        <p className="mt-auto pt-1.5 text-sm font-medium tabular-nums text-stone-700">
          {formatPrice(product.price_cents)}
        </p>
      </div>
    </Link>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSupabase } from "@/lib/supabase/server";
import { ImageGallery } from "@/components/image-gallery";
import { AddToCart } from "@/components/add-to-cart";
import { formatPrice } from "@/lib/format";
import type { ProductWithCategory } from "@/lib/types";

type Params = Promise<{ slug: string }>;

const SLUG_RE = /^[a-z0-9-]{1,80}$/;

async function fetchProduct(slug: string): Promise<ProductWithCategory | null> {
  if (!SLUG_RE.test(slug)) return null;
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from("products")
    .select("*, categories(name, slug)")
    .eq("slug", slug)
    .maybeSingle();
  if (error) {
    console.error("[product] fetch failed:", error);
    return null;
  }
  return data as ProductWithCategory | null;
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProduct(slug);
  if (!product) return { title: "Product" };
  const description = product.description.slice(0, 160);
  return {
    title: product.name,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: product.name,
      description,
      url: `/products/${product.slug}`,
      images: product.images[0]
        ? [{ url: product.images[0], width: 1200, height: 1200, alt: product.name }]
        : undefined,
    },
    twitter: { card: "summary_large_image", title: product.name, description },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await fetchProduct(slug);
  if (!product) notFound();

  const inStock = product.stock > 0;
  const lowStock = inStock && product.stock <= 10;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      {/* breadcrumb */}
      <nav className="animate-fade-up py-6 text-sm text-zinc-400" aria-label="Breadcrumb">
        <Link href="/products" className="transition-colors hover:text-zinc-900">
          Shop
        </Link>
        {product.categories && (
          <>
            <span className="mx-2">/</span>
            <Link
              href={`/products?category=${product.categories.slug}`}
              className="transition-colors hover:text-zinc-900"
            >
              {product.categories.name}
            </Link>
          </>
        )}
        <span className="mx-2">/</span>
        <span className="text-zinc-700">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="animate-fade-up">
          <ImageGallery images={product.images} alt={product.name} />
        </div>

        <div className="animate-fade-up flex flex-col" style={{ animationDelay: "80ms" }}>
          {product.categories && (
            <span className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-400">
              {product.categories.name}
            </span>
          )}
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight sm:text-5xl">
            {product.name}
          </h1>

          <p className="mt-4 text-2xl font-semibold tabular-nums">
            {formatPrice(product.price_cents)}
          </p>

          <p className="mt-5 leading-relaxed text-zinc-600">
            {product.description}
          </p>

          <div className="mt-4 flex items-center gap-2 text-sm">
            <span
              className={`h-2 w-2 rounded-full ${
                inStock ? (lowStock ? "bg-amber-500" : "bg-emerald-500") : "bg-red-500"
              }`}
            />
            <span className="text-zinc-600">
              {!inStock
                ? "Out of stock"
                : lowStock
                  ? `Only ${product.stock} left in stock`
                  : "In stock, ready to ship"}
            </span>
          </div>

          <div className="mt-8">
            <AddToCart productId={product.id} stock={product.stock} />
          </div>

          <ul className="mt-8 space-y-2 border-t border-zinc-100 pt-6 text-sm text-zinc-500">
            <li>Free shipping on orders over $50</li>
            <li>30-day hassle-free returns</li>
            <li>Secure checkout</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

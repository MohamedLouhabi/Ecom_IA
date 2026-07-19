import Image from "next/image";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase/server";
import { ProductCard } from "@/components/product-card";
import type { Category, ProductWithCategory } from "@/lib/types";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1618220179428-22790b461013?q=80&w=2000&auto=format&fit=crop";

// hand-picked, on-topic covers (verified URLs)
const CATEGORY_COVERS: Record<string, string> = {
  electronics:
    "https://images.unsplash.com/photo-1498049794561-7780e7231661?q=80&w=1200&auto=format&fit=crop",
  "home-kitchen":
    "https://images.unsplash.com/photo-1556911220-bff31c812dba?q=80&w=1200&auto=format&fit=crop",
  fitness:
    "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?q=80&w=1200&auto=format&fit=crop",
  accessories:
    "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?q=80&w=1200&auto=format&fit=crop",
  "office-desk":
    "https://images.unsplash.com/photo-1497032628192-86f99bcd76bc?q=80&w=1200&auto=format&fit=crop",
  "beauty-care":
    "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?q=80&w=1200&auto=format&fit=crop",
};

export default async function HomePage() {
  const supabase = await getSupabase();

  const [{ data: products }, { data: categories }] = await Promise.all([
    supabase
      .from("products")
      .select("*, categories(name, slug)")
      .order("created_at", { ascending: false }),
    supabase.from("categories").select("*").order("name"),
  ]);

  const all = (products ?? []) as ProductWithCategory[];
  const cats = (categories ?? []) as Category[];

  // a balanced dozen capped at eight — from across the shelves
  const featured = cats
    .flatMap((c) => all.filter((p) => p.category_id === c.id).slice(0, 2))
    .slice(0, 8);

  return (
    <>
      {/* hero — full-bleed imagery, editorial voice */}
      <section className="relative -mt-16 flex min-h-[92vh] items-end overflow-hidden">
        <Image
          src={HERO_IMAGE}
          alt="A calm, sunlit living space"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/10" />
        <div className="relative mx-auto w-full max-w-6xl px-4 pb-20 pt-40 sm:px-6">
          <p className="animate-fade-up mb-5 text-xs font-semibold uppercase tracking-[0.3em] text-white/70">
            Est. 2026 · Chosen slowly, kept for years
          </p>
          <h1
            className="animate-fade-up max-w-3xl font-serif text-5xl font-semibold leading-[1.05] tracking-tight text-white sm:text-7xl"
            style={{ animationDelay: "100ms" }}
          >
            The art of everyday things.
          </h1>
          <p
            className="animate-fade-up mt-6 max-w-xl text-lg leading-relaxed text-white/85"
            style={{ animationDelay: "200ms" }}
          >
            A small collection of objects that earn their place in your home,
            your bag, your routine.
          </p>
          <div
            className="animate-fade-up mt-10 flex flex-wrap gap-4"
            style={{ animationDelay: "300ms" }}
          >
            <Link
              href="/products"
              className="rounded-full bg-white px-8 py-3.5 text-sm font-medium tracking-wide text-stone-900 transition-all hover:bg-stone-100 active:scale-[0.98]"
            >
              Explore the collection
            </Link>
            <Link
              href="/products?category=home-kitchen"
              className="rounded-full border border-white/40 px-8 py-3.5 text-sm font-medium tracking-wide text-white backdrop-blur-sm transition-all hover:bg-white/10 active:scale-[0.98]"
            >
              For the home
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        {/* categories — asymmetric editorial grid */}
        <section className="pt-20" aria-label="Shop by category">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-bronze">
            The shelves
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
            Six ways in
          </h2>
          <div className="stagger mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cats.map((category) => (
              <Link
                key={category.id}
                href={`/products?category=${category.slug}`}
                className="group relative aspect-[4/3] overflow-hidden rounded-3xl bg-stone-200"
              >
                <Image
                  src={
                    CATEGORY_COVERS[category.slug] ??
                    all.find((p) => p.category_id === category.id)?.images[0] ??
                    ""
                  }
                  alt={category.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 50vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
                <div className="absolute bottom-5 left-6 right-6">
                  <p className="font-serif text-2xl font-semibold text-white">
                    {category.name}
                  </p>
                  {category.description && (
                    <p className="mt-1 line-clamp-1 text-sm text-white/75">
                      {category.description}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* featured */}
        <section className="mt-24" aria-label="Featured products">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-bronze">
                Worth a closer look
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
                This season&apos;s favourites
              </h2>
            </div>
            <Link
              href="/products"
              className="hidden text-sm font-medium text-stone-500 transition-colors hover:text-stone-900 sm:block"
            >
              View all →
            </Link>
          </div>
          <div className="stagger grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* editorial note — the human touch */}
        <section className="mt-24 rounded-3xl bg-stone-900 px-8 py-14 text-center sm:px-16">
          <p className="mx-auto max-w-2xl font-serif text-2xl leading-relaxed text-stone-100 sm:text-3xl">
            “We&apos;d rather sell you one good thing than ten forgettable
            ones.”
          </p>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.25em] text-stone-400">
            The Solstice team
          </p>
        </section>
      </div>
    </>
  );
}

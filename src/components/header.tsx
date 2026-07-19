import Link from "next/link";
import { CartButton } from "@/components/cart/cart-button";
import { getSupabase } from "@/lib/supabase/server";

export async function Header() {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/60 bg-cream/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="font-serif text-2xl font-semibold tracking-tight">
          Solstice
        </Link>

        <nav className="flex items-center gap-1 sm:gap-3">
          <Link
            href="/products"
            className="rounded-full px-3 py-2 text-xs font-semibold uppercase tracking-[0.15em] text-stone-600 transition-colors hover:text-stone-900"
          >
            Shop
          </Link>
          {user ? (
            <Link
              href="/account"
              aria-label="Your account"
              className="rounded-full p-2 text-stone-700 transition-colors hover:bg-stone-900/5 hover:text-stone-900"
            >
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" />
              </svg>
            </Link>
          ) : (
            <Link
              href="/login"
              className="rounded-full px-3 py-2 text-xs font-semibold uppercase tracking-[0.15em] text-stone-600 transition-colors hover:text-stone-900"
            >
              Log in
            </Link>
          )}
          <CartButton />
        </nav>
      </div>
    </header>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono, Playfair_Display } from "next/font/google";
import "./globals.css";
import { getCart } from "@/lib/cart/actions";
import { getSupabase } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";
import { CartProvider } from "@/components/cart/cart-provider";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { ChatWidget } from "@/components/agent/chat-widget";
import { Header } from "@/components/header";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Solstice · Everyday essentials",
    template: "%s · Solstice",
  },
  description:
    "A small, curated collection of electronics, home goods, fitness gear, accessories, desk tools and self-care. Chosen slowly, kept for years.",
  keywords: [
    "curated shop", "home goods", "electronics", "fitness gear",
    "accessories", "desk accessories", "self-care",
  ],
  openGraph: {
    type: "website",
    siteName: "Solstice",
    locale: "en_US",
    url: SITE_URL,
    title: "Solstice · Everyday essentials",
    description:
      "A small, curated collection of objects that earn their place in your home, your bag, your routine.",
    images: [
      {
        url: "https://images.unsplash.com/photo-1618220179428-22790b461013?q=80&w=1200&h=630&auto=format&fit=crop",
        width: 1200,
        height: 630,
        alt: "Solstice, the art of everyday things",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Solstice · Everyday essentials",
    description:
      "A small, curated collection of objects that earn their place.",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await getSupabase();
  const [initialCart, { data: categoriesData }] = await Promise.all([
    getCart(),
    supabase.from("categories").select("*").order("name"),
  ]);
  const categories = (categoriesData ?? []) as Category[];

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <CartProvider initialCart={initialCart}>
          <Header />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-stone-200/60 bg-white">
            <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3">
              <div>
                <p className="font-serif text-2xl font-semibold tracking-tight">
                  Solstice
                </p>
                <p className="mt-3 max-w-xs text-sm leading-relaxed text-stone-500">
                  Everyday things, thoughtfully made. Chosen slowly, shipped
                  carefully, loved for years.
                </p>
              </div>
              <nav className="text-sm" aria-label="Footer">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">
                  Shop
                </p>
                <ul className="space-y-2 text-stone-600">
                  <li><Link className="hover:text-stone-900" href="/products">All products</Link></li>
                  {categories.map((c) => (
                    <li key={c.id}>
                      <Link className="hover:text-stone-900" href={`/products?category=${c.slug}`}>
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="text-sm">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">
                  Promise
                </p>
                <ul className="space-y-2 text-stone-600">
                  <li>Complimentary shipping over $50</li>
                  <li>30-day hassle-free returns</li>
                  <li>Secure checkout</li>
                </ul>
              </div>
            </div>
            <div className="border-t border-stone-100">
              <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-stone-400 sm:px-6">
                © {new Date().getFullYear()} Solstice. Made with care.
              </p>
            </div>
          </footer>
          <CartDrawer />
          <ChatWidget />
        </CartProvider>
      </body>
    </html>
  );
}

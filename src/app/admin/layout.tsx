import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/guard";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/agent-logs", label: "Agent logs" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin(); // every /admin render is role-checked server-side

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 lg:flex-row">
      <aside className="lg:w-52 lg:shrink-0">
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.25em] text-bronze">
          Back office
        </p>
        <p className="mb-5 font-serif text-2xl font-semibold">Admin</p>
        <nav className="flex gap-2 overflow-x-auto lg:flex-col" aria-label="Admin">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium text-stone-600 ring-1 ring-stone-200 transition-colors hover:bg-white hover:text-stone-900"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/"
            className="whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium text-stone-400 transition-colors hover:text-stone-600"
          >
            ← Store
          </Link>
        </nav>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

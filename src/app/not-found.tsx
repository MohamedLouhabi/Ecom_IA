import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-28 text-center sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-bronze">
        404
      </p>
      <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
        This page wandered off
      </h1>
      <p className="mt-3 text-stone-500">
        Whatever was here isn&apos;t anymore. The collection, however, is right
        where you left it.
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

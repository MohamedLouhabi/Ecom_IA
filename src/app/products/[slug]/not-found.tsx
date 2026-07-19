import Link from "next/link";

export default function ProductNotFound() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-24 text-center sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Product not found</h1>
      <p className="mt-3 text-zinc-500">
        This product doesn’t exist or is no longer available.
      </p>
      <Link
        href="/products"
        className="mt-6 inline-block rounded-full bg-zinc-900 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-zinc-700"
      >
        Back to shop
      </Link>
    </div>
  );
}

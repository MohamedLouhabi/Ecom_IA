export default function ProductsLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <div className="py-8 sm:py-12">
        <div className="h-9 w-56 animate-pulse rounded-lg bg-zinc-200" />
      </div>
      <div className="mb-8 flex gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-9 w-24 animate-pulse rounded-full bg-zinc-200" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl bg-white ring-1 ring-zinc-100">
            <div className="aspect-square animate-pulse bg-zinc-200" />
            <div className="space-y-2 p-4">
              <div className="h-3 w-16 animate-pulse rounded bg-zinc-200" />
              <div className="h-4 w-32 animate-pulse rounded bg-zinc-200" />
              <div className="h-4 w-14 animate-pulse rounded bg-zinc-200" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

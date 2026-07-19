import { Skeleton } from "@/components/skeleton";

export default function ProductLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <div className="py-6">
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="flex flex-col gap-3">
          <div className="aspect-square animate-pulse rounded-3xl bg-stone-200" />
          <div className="flex gap-3">
            <Skeleton className="h-20 w-20" />
            <Skeleton className="h-20 w-20" />
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}

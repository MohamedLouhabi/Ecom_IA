import { Skeleton, ProductGridSkeleton } from "@/components/skeleton";

export default function HomeLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
      <div className="flex min-h-[60vh] flex-col justify-end gap-5 py-16">
        <Skeleton className="h-3 w-52" />
        <Skeleton className="h-14 w-full max-w-2xl" />
        <Skeleton className="h-5 w-full max-w-md" />
        <div className="flex gap-3">
          <Skeleton className="h-12 w-48 rounded-full" />
          <Skeleton className="h-12 w-36 rounded-full" />
        </div>
      </div>
      <ProductGridSkeleton />
    </div>
  );
}

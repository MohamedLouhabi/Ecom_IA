import { Skeleton } from "@/components/skeleton";

export default function OrdersLoading() {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 sm:px-6">
      <div className="space-y-2 py-10 sm:py-14">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-9 w-48" />
      </div>
      <div className="flex flex-col gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-3xl" />
        ))}
      </div>
    </div>
  );
}

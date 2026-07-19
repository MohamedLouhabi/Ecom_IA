import { Skeleton } from "@/components/skeleton";

export default function OrderDetailLoading() {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 sm:px-6">
      <div className="space-y-3 py-10 sm:py-14">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-4 w-44" />
      </div>
      <Skeleton className="mb-6 h-40 w-full rounded-3xl" />
      <Skeleton className="mb-6 h-64 w-full rounded-3xl" />
      <Skeleton className="h-40 w-full rounded-3xl" />
    </div>
  );
}

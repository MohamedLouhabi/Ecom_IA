import { Skeleton } from "@/components/skeleton";

export default function AccountLoading() {
  return (
    <div className="mx-auto max-w-2xl px-4 pb-20 sm:px-6">
      <div className="flex items-center justify-between py-10">
        <div className="space-y-2">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-10 w-24 rounded-full" />
      </div>
      <Skeleton className="mb-6 h-24 w-full rounded-2xl" />
      <Skeleton className="h-80 w-full rounded-2xl" />
    </div>
  );
}

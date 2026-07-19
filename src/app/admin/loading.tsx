import { Skeleton } from "@/components/skeleton";

export default function AdminLoading() {
  return (
    <div>
      <Skeleton className="mb-6 h-9 w-52" />
      <div className="flex flex-col gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

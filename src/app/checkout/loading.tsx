import { Skeleton } from "@/components/skeleton";

export default function CheckoutLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
      <div className="space-y-2 py-10 sm:py-14">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-10 w-52" />
      </div>
      <div className="grid gap-10 lg:grid-cols-5 lg:gap-14">
        <div className="space-y-4 lg:col-span-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
          <Skeleton className="h-12 w-full rounded-full" />
        </div>
        <Skeleton className="h-96 rounded-3xl lg:col-span-2" />
      </div>
    </div>
  );
}

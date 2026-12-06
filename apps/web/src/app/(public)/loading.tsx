import { Skeleton } from "@proximart/ui";

/** Route-level loading state: the hero and rails in their final geometry. */
export default function HomeLoading() {
  return (
    <div className="pm-container py-8" aria-busy="true" aria-label="Loading Proximart">
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-6 w-48 rounded-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-4/5" />
          <Skeleton className="mt-2 h-5 w-full" />
          <Skeleton className="h-5 w-3/4" />
          <div className="mt-4 flex gap-2">
            <Skeleton className="h-14 w-44" />
            <Skeleton className="h-14 w-40" />
          </div>
        </div>
        <Skeleton className="aspect-[11/9] w-full rounded-xl" />
      </div>
    </div>
  );
}

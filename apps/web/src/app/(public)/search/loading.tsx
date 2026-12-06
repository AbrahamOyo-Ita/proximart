import { Skeleton } from "@proximart/ui";

/** The search shell: heading, field, tabs, then two rows of cards. */
export default function SearchLoading() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
      <Skeleton className="mb-4 h-4 w-40" />
      <Skeleton className="mb-2 h-9 w-2/3 max-w-md" />
      <Skeleton className="mb-6 h-4 w-full max-w-xl" />
      <Skeleton className="mb-3 h-12 w-full" />
      <div className="mb-6 flex gap-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-9 w-20 rounded-full" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="h-64 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}

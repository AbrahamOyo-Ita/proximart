import { cn } from "../lib/cn";
import { Skeleton } from "./skeleton";

/**
 * Skeletons are laid out with the same paddings, borders and aspect ratios as
 * the real cards, so nothing moves when data arrives (CLS 0).
 */

const shell = "overflow-hidden rounded-lg border border-line bg-surface shadow-sm";

function Lines({ widths }: { widths: string[] }) {
  return (
    <div className="flex flex-col gap-1.5">
      {widths.map((width, index) => (
        <Skeleton key={index} className={cn("h-3.5", width)} />
      ))}
    </div>
  );
}

export function ProfessionalCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn(shell, className)}>
      <div className="flex items-start gap-3 p-4">
        <Skeleton className="size-14 shrink-0 rounded-full" />
        <div className="flex-1">
          <Skeleton className="mb-2 h-5 w-2/3" />
          <Skeleton className="mb-2 h-3.5 w-1/3" />
          <Lines widths={["w-full", "w-4/5"]} />
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-line px-4 py-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-16" />
      </div>
      <div className="flex items-center justify-between border-t border-line px-4 py-3">
        <Skeleton className="size-8 rounded-full" />
        <Skeleton className="h-5 w-20" />
      </div>
    </div>
  );
}

export function ProductCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn(shell, className)}>
      <Skeleton className="aspect-square w-full rounded-none" />
      <div className="flex flex-col gap-2 p-3">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-5 w-24" />
        <div className="flex items-center justify-between pt-1">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-6 w-16" />
        </div>
      </div>
    </div>
  );
}

export function RentalCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn(shell, className)}>
      <Skeleton className="aspect-[4/3] w-full rounded-none" />
      <div className="flex flex-col gap-2 p-3">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="mt-1 h-6 w-28" />
        <Skeleton className="h-3 w-40" />
      </div>
    </div>
  );
}

export function SpaceCardSkeleton({ className }: { className?: string }) {
  return <RentalCardSkeleton className={className} />;
}

export function PlaceCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn(shell, className)}>
      <Skeleton className="aspect-[16/9] w-full rounded-none" />
      <div className="flex flex-col gap-2 p-3">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-4 w-24" />
      </div>
    </div>
  );
}

export function StoreCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn(shell, className)}>
      <Skeleton className="aspect-[16/9] w-full rounded-none" />
      <div className="flex flex-col gap-2 p-3">
        <div className="flex items-start gap-2.5">
          <Skeleton className="-mt-8 size-11 rounded-full ring-4 ring-surface" />
          <div className="flex-1">
            <Skeleton className="mb-1.5 h-4 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-4/5" />
        <div className="flex items-center justify-between border-t border-line pt-2">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-3.5 w-16" />
        </div>
      </div>
    </div>
  );
}

export function ListingGridSkeleton({
  variant = "product",
  count = 6,
  className,
}: {
  variant?: "professional" | "product" | "rental" | "space" | "place" | "store";
  count?: number;
  className?: string;
}) {
  const Map = {
    professional: ProfessionalCardSkeleton,
    product: ProductCardSkeleton,
    rental: RentalCardSkeleton,
    space: SpaceCardSkeleton,
    place: PlaceCardSkeleton,
    store: StoreCardSkeleton,
  } as const;
  const Card = Map[variant];

  return (
    <div
      aria-busy="true"
      aria-live="polite"
      aria-label="Loading results"
      className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3", className)}
    >
      {Array.from({ length: count }).map((_, index) => (
        <Card key={index} />
      ))}
    </div>
  );
}

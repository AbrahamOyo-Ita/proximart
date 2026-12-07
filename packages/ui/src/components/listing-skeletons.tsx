import { cn } from "../lib/cn";
import { Skeleton } from "./skeleton";

/**
 * Skeletons are laid out with the same paddings, borders and aspect ratios as
 * the real cards, so nothing moves when data arrives (CLS 0).
 */

const shell = "flex flex-col rounded-2xl bg-surface p-2 ring-1 ring-line";

function Lines({ widths }: { widths: string[] }) {
  return (
    <div className="flex flex-col gap-1.5">
      {widths.map((width, index) => (
        <Skeleton key={index} className={cn("h-3.5", width)} />
      ))}
    </div>
  );
}

/** The shared card skeleton: inset picture, title, two lines, footer. */
function CardSkeleton({
  ratio,
  lines,
  className,
}: {
  ratio: string;
  lines: string[];
  className?: string;
}) {
  return (
    <div className={cn(shell, className)}>
      <Skeleton className={cn("w-full rounded-xl", ratio)} />
      <div className="flex flex-col gap-2.5 px-2 pt-3 pb-1.5">
        <Skeleton className="h-5 w-2/3" />
        <Lines widths={lines} />
        <div className="mt-1 flex items-center justify-between border-t border-line pt-3">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function ProfessionalCardSkeleton({ className }: { className?: string }) {
  return (
    <CardSkeleton ratio="aspect-[4/3]" lines={["w-1/3", "w-full", "w-4/5", "w-1/2"]} className={className} />
  );
}

export function ProductCardSkeleton({ className }: { className?: string }) {
  return <CardSkeleton ratio="aspect-[4/3]" lines={["w-1/3", "w-1/2"]} className={className} />;
}

export function RentalCardSkeleton({ className }: { className?: string }) {
  return <CardSkeleton ratio="aspect-[4/3]" lines={["w-1/2", "w-2/5"]} className={className} />;
}

export function SpaceCardSkeleton({ className }: { className?: string }) {
  return <RentalCardSkeleton className={className} />;
}

export function PlaceCardSkeleton({ className }: { className?: string }) {
  return <CardSkeleton ratio="aspect-[16/10]" lines={["w-1/2", "w-2/3"]} className={className} />;
}

export function StoreCardSkeleton({ className }: { className?: string }) {
  return (
    <CardSkeleton ratio="aspect-[16/10]" lines={["w-1/3", "w-full", "w-4/5"]} className={className} />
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
      className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5", className)}
    >
      {Array.from({ length: count }).map((_, index) => (
        <Card key={index} />
      ))}
    </div>
  );
}

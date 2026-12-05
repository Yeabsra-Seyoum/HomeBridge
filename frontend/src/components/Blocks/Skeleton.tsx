/**
 * Skeleton shimmer components.
 *
 * Uses Tailwind's animate-pulse (which respects prefers-reduced-motion via
 * motion-safe:) with a 1.4 s duration to match card dimensions and prevent
 * layout shift during loading states.
 */

interface SkeletonProps {
  className?: string;
}

/** A single shimmer bar. Control dimensions via className. */
export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <span
      className={`block rounded bg-base-300 motion-safe:animate-pulse [animation-duration:1.4s] ${className}`}
      aria-hidden="true"
    />
  );
}

/**
 * A full property-card-sized skeleton that matches PropertyCard dimensions
 * exactly, preventing layout shift while listings load.
 */
export function SkeletonCard() {
  return (
    <div
      className="flex flex-col overflow-hidden rounded-xl border border-base-content/10 bg-base-100"
      aria-hidden="true"
      role="presentation"
    >
      {/* Photo area — matches PropertyCard's aspect-[4/3] */}
      <Skeleton className="aspect-[4/3] w-full rounded-none" />

      <div className="flex flex-col gap-3 p-5">
        <Skeleton className="h-3 w-24" />       {/* neighbourhood */}
        <Skeleton className="h-4 w-4/5" />      {/* title line 1 */}
        <Skeleton className="h-4 w-3/5" />      {/* title line 2 */}
        <Skeleton className="h-6 w-36" />       {/* price */}
        <div className="flex gap-4 pt-1">
          <Skeleton className="h-3 w-14" />     {/* beds */}
          <Skeleton className="h-3 w-14" />     {/* baths */}
          <Skeleton className="h-3 w-14" />     {/* sqm */}
        </div>
        <div className="flex gap-2 pt-1">
          <Skeleton className="h-9 flex-1" />   {/* primary button */}
          <Skeleton className="h-9 w-24" />     {/* compare button */}
        </div>
      </div>
    </div>
  );
}

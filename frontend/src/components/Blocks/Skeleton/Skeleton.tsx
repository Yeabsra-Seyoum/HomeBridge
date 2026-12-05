/**
 * Skeleton shimmer components.
 *
 * Uses a CSS animation keyed to `--shimmer-duration` (1.4s) so it matches
 * real card dimensions and prevents layout shift. The animation is disabled
 * when the user prefers reduced motion.
 */

interface SkeletonProps {
  className?: string;
  /** Override the shimmer animation duration (default "1.4s"). */
  duration?: string;
}

/** A single shimmer bar. Apply width/height via className. */
export function Skeleton({ className = '', duration = '1.4s' }: SkeletonProps) {
  return (
    <span
      className={`block rounded bg-base-300 motion-safe:animate-pulse ${className}`}
      style={{ animationDuration: duration }}
      aria-hidden="true"
    />
  );
}

/** A full property-card-sized skeleton that matches ListingCard dimensions. */
export function SkeletonCard() {
  return (
    <div
      className="flex flex-col overflow-hidden rounded-xl border border-base-content/10 bg-base-100"
      aria-hidden="true"
    >
      {/* Photo placeholder — same h-52 as the real card image */}
      <Skeleton className="h-52 w-full rounded-none" />

      <div className="flex flex-col gap-3 p-5">
        {/* Neighbourhood line */}
        <Skeleton className="h-3 w-24" />
        {/* Title */}
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-3/5" />
        {/* Price */}
        <Skeleton className="h-6 w-36" />
        {/* Specs bar */}
        <div className="mt-1 flex gap-4">
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-3 w-14" />
        </div>
        {/* Buttons */}
        <div className="mt-2 flex gap-2">
          <Skeleton className="h-9 flex-1" />
          <Skeleton className="h-9 w-24" />
        </div>
      </div>
    </div>
  );
}

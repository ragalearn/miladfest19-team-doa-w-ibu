import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export function Skeleton({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-md bg-neutral-bg',
        className,
      )}
      {...props}
    />
  )
}

export function SkeletonTableRows({
  rows = 4,
  columns = 4,
}: {
  rows?: number
  columns?: number
}) {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {Array.from({ length: columns }).map((_, idx) => (
          <Skeleton key={`head-${idx}`} className="h-4 w-3/4" />
        ))}
      </div>
      <div className="space-y-2.5 border-t border-border pt-3">
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div
            key={`row-${rowIdx}`}
            className="grid gap-3"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }).map((__, colIdx) => (
              <Skeleton key={`cell-${rowIdx}-${colIdx}`} className="h-4 w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

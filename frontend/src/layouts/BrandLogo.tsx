import { Link } from 'react-router-dom'
import { ROUTES } from '@/config/routes'
import { cn } from '@/lib/cn'

export function BrandLogo({
  to = ROUTES.HOME,
  subtitle,
  className,
}: {
  to?: string
  subtitle?: string
  className?: string
}) {
  return (
    <Link
      to={to}
      className={cn(
        'inline-flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy text-xs font-bold tracking-tight text-white"
      >
        CP
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-base font-bold tracking-tight text-navy">
          CareerPath
        </span>
        {subtitle && (
          <span className="mt-0.5 text-[11px] font-medium text-text-muted">
            {subtitle}
          </span>
        )}
      </span>
    </Link>
  )
}

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Button } from './Button'

export interface PaginationProps {
  currentPage: number
  lastPage: number
  total: number
  perPage?: number
  itemLabel?: string
  onPageChange: (page: number) => void
  className?: string
}

export function Pagination({
  currentPage,
  lastPage,
  total,
  perPage = 20,
  itemLabel = 'data',
  onPageChange,
  className,
}: PaginationProps) {
  if (total === 0) {
    return null
  }

  const safeCurrent = Math.max(1, Math.min(currentPage, Math.max(1, lastPage)))
  const start = (safeCurrent - 1) * perPage + 1
  const end = Math.min(safeCurrent * perPage, total)

  const pagesToShow: number[] = []
  const startPage = Math.max(1, safeCurrent - 2)
  const endPage = Math.min(lastPage, safeCurrent + 2)
  for (let p = startPage; p <= endPage; p += 1) {
    pagesToShow.push(p)
  }

  return (
    <nav
      aria-label="Navigasi halaman"
      className={cn(
        'flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <p className="text-sm text-text-muted">
        Menampilkan <span className="font-medium text-navy">{start}</span>–
        <span className="font-medium text-navy">{end}</span> dari{' '}
        <span className="font-medium text-navy">{total}</span> {itemLabel}
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          variant="secondary"
          size="sm"
          disabled={safeCurrent <= 1}
          onClick={() => onPageChange(safeCurrent - 1)}
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Sebelumnya</span>
        </Button>

        {pagesToShow.map((page) => {
          const isCurrent = page === safeCurrent
          return (
            <Button
              key={page}
              variant={isCurrent ? 'primary' : 'secondary'}
              size="sm"
              aria-current={isCurrent ? 'page' : undefined}
              onClick={() => onPageChange(page)}
              className="min-w-9 px-2.5"
            >
              {page}
            </Button>
          )
        })}

        <Button
          variant="secondary"
          size="sm"
          disabled={safeCurrent >= lastPage}
          onClick={() => onPageChange(safeCurrent + 1)}
          aria-label="Halaman berikutnya"
        >
          <span className="hidden sm:inline">Berikutnya</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  )
}

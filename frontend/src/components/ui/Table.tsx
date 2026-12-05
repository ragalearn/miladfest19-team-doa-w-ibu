import type {
  HTMLAttributes,
  ReactNode,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from 'react'
import { cn } from '@/lib/cn'

export function TableContainer({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'w-full overflow-x-auto rounded-xl border border-border bg-surface',
        className,
      )}
      {...props}
    />
  )
}

export function Table({
  className,
  ...props
}: HTMLAttributes<HTMLTableElement>) {
  return (
    <table
      className={cn('w-full border-collapse text-left text-sm', className)}
      {...props}
    />
  )
}

export function TableHeader({
  className,
  ...props
}: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={cn(
        'border-b border-border bg-surface-muted/70 text-xs font-semibold uppercase tracking-wide text-text-muted',
        className,
      )}
      {...props}
    />
  )
}

export function TableBody({
  className,
  ...props
}: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn('divide-y divide-border', className)} {...props} />
}

export function TableRow({
  className,
  selected = false,
  ...props
}: HTMLAttributes<HTMLTableRowElement> & { selected?: boolean }) {
  return (
    <tr
      className={cn(
        'transition-colors duration-100',
        selected ? 'bg-teal-bg/35' : 'hover:bg-surface-muted/50',
        className,
      )}
      {...props}
    />
  )
}

export function TableHead({
  className,
  ...props
}: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cn('px-4 py-3 font-semibold text-navy whitespace-nowrap', className)}
      {...props}
    />
  )
}

export function TableCell({
  className,
  ...props
}: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={cn('px-4 py-3.5 align-top text-text', className)}
      {...props}
    />
  )
}

export interface DataColumn<T> {
  key: string
  header: string
  mobileLabel?: string
  cell: (row: T) => ReactNode
  headerClassName?: string
  cellClassName?: string
}

export interface ResponsiveDataTableProps<T> {
  data: readonly T[]
  columns: readonly DataColumn<T>[]
  getRowKey: (row: T) => string
  caption?: string
  emptyMessage?: string
  className?: string
}

/**
 * Renders a semantic <table> on tablet/desktop (md+) and stacked labeled rows on mobile (<768px),
 * keeping label-value relationships clear without shrinking desktop columns.
 */
export function ResponsiveDataTable<T>({
  data,
  columns,
  getRowKey,
  caption,
  emptyMessage = 'Belum ada data untuk ditampilkan.',
  className,
}: ResponsiveDataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div
        className={cn(
          'rounded-xl border border-border bg-surface p-6 text-center text-sm text-text-muted',
          className,
        )}
      >
        {emptyMessage}
      </div>
    )
  }

  return (
    <div className={className}>
      {/* Desktop & Tablet Table */}
      <TableContainer className="hidden md:block">
        <Table>
          {caption && <caption className="sr-only">{caption}</caption>}
          <TableHeader>
            <tr>
              {columns.map((column) => (
                <TableHead key={column.key} className={column.headerClassName}>
                  {column.header}
                </TableHead>
              ))}
            </tr>
          </TableHeader>
          <TableBody>
            {data.map((row) => (
              <TableRow key={getRowKey(row)}>
                {columns.map((column) => (
                  <TableCell key={column.key} className={column.cellClassName}>
                    {column.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Mobile Stacked List (<768px) */}
      <div className="space-y-3 md:hidden">
        {data.map((row) => (
          <div
            key={getRowKey(row)}
            className="rounded-xl border border-border bg-surface p-4 shadow-xs"
          >
            <dl className="space-y-2.5">
              {columns.map((column) => (
                <div
                  key={column.key}
                  className="flex flex-col gap-1 border-b border-border/70 pb-2 last:border-b-0 last:pb-0"
                >
                  <dt className="text-xs font-semibold text-text-muted">
                    {column.mobileLabel ?? column.header}
                  </dt>
                  <dd className="text-sm text-text">{column.cell(row)}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </div>
  )
}

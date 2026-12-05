import {
  AlertCircle,
  CheckCircle2,
  FileSearch,
  FolderOpen,
  Info,
  Loader2,
  ShieldAlert,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/config/routes'
import { cn } from '@/lib/cn'
import { Button } from './Button'
import { SkeletonTableRows } from './Skeleton'

export function LoadingState({
  title = 'Memuat data...',
  description = 'Mohon tunggu sebentar sementara kami menyiapkan informasi untuk Anda.',
  variant = 'card',
  className,
}: {
  title?: string
  description?: string
  variant?: 'card' | 'table' | 'inline'
  className?: string
}) {
  if (variant === 'table') {
    return (
      <div className={cn('space-y-2', className)} aria-busy="true" aria-live="polite">
        <p className="text-xs font-medium text-text-muted">{title}</p>
        <SkeletonTableRows />
      </div>
    )
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-border bg-surface px-6 py-10 text-center',
        className,
      )}
    >
      <Loader2
        className="mb-3 h-6 w-6 animate-spin text-teal-strong"
        aria-hidden="true"
      />
      <p className="text-base font-semibold text-navy">{title}</p>
      <p className="mt-1 max-w-md text-sm text-text-muted">{description}</p>
    </div>
  )
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  actionTo,
  className,
}: {
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
  actionTo?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-surface px-6 py-10 text-center',
        className,
      )}
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-neutral-bg text-navy">
        <FolderOpen className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-navy">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-text-muted">{description}</p>
      {actionLabel && (actionTo || onAction) && (
        <div className="mt-5">
          {actionTo ? (
            <Button asChild variant="primary">
              <Link to={actionTo}>{actionLabel}</Link>
            </Button>
          ) : (
            <Button variant="primary" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

export function ErrorState({
  title = 'Data tidak dapat dimuat',
  message = 'Terjadi gangguan saat memuat informasi. Silakan coba lagi beberapa saat lagi.',
  requestId,
  onRetry,
  retryLabel = 'Coba Lagi',
  secondaryAction,
  className,
}: {
  title?: string
  message?: string
  requestId?: string | null
  onRetry?: () => void
  retryLabel?: string
  secondaryAction?: ReactNode
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn(
        'rounded-xl border border-danger/30 bg-surface p-6',
        className,
      )}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-danger-bg text-danger">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="flex-1 space-y-1.5">
          <h3 className="text-base font-semibold text-navy">{title}</h3>
          <p className="text-sm text-text-muted">{message}</p>
          {requestId && (
            <p className="pt-1 font-mono text-xs text-text-muted">
              ID Referensi: {requestId}
            </p>
          )}
          {(onRetry || secondaryAction) && (
            <div className="flex flex-wrap items-center gap-2.5 pt-3">
              {onRetry && (
                <Button variant="primary" size="sm" onClick={onRetry}>
                  {retryLabel}
                </Button>
              )}
              {secondaryAction}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function ForbiddenState({
  title = 'Akses Tidak Diizinkan',
  message = 'Anda tidak memiliki hak akses untuk membuka halaman ini. Jika membutuhkan izin tambahan, hubungi administrator.',
  backTo = ROUTES.HOME,
  backLabel = 'Kembali ke Beranda',
  className,
}: {
  title?: string
  message?: string
  backTo?: string
  backLabel?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'mx-auto max-w-lg rounded-xl border border-border bg-surface p-8 text-center shadow-xs',
        className,
      )}
    >
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger">
        <ShieldAlert className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-wider text-danger">
        HTTP 403 — Akses Ditolak
      </p>
      <h1 className="mt-2 text-2xl font-bold text-navy">{title}</h1>
      <p className="mt-2 text-sm text-text-muted">{message}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button asChild variant="primary">
          <Link to={backTo}>{backLabel}</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link to={ROUTES.PROFESSIONS}>Jelajahi Profesi</Link>
        </Button>
      </div>
    </div>
  )
}

export function NotFoundState({
  title = 'Halaman atau Data Tidak Ditemukan',
  message = 'Halaman yang Anda cari tidak tersedia atau telah dipindahkan.',
  backTo = ROUTES.HOME,
  backLabel = 'Kembali ke Beranda',
  className,
}: {
  title?: string
  message?: string
  backTo?: string
  backLabel?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'mx-auto max-w-lg rounded-xl border border-border bg-surface p-8 text-center shadow-xs',
        className,
      )}
    >
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-neutral-bg text-navy">
        <FileSearch className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
        HTTP 404 — Tidak Ditemukan
      </p>
      <h1 className="mt-2 text-2xl font-bold text-navy">{title}</h1>
      <p className="mt-2 text-sm text-text-muted">{message}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button asChild variant="primary">
          <Link to={backTo}>{backLabel}</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link to={ROUTES.PROFESSIONS}>Daftar Profesi</Link>
        </Button>
      </div>
    </div>
  )
}

export function NoticeBanner({
  tone = 'info',
  title,
  description,
  className,
}: {
  tone?: 'info' | 'success' | 'warning'
  title: string
  description?: string
  className?: string
}) {
  const styles = {
    info: 'border-blue/30 bg-blue-bg/65 text-navy',
    success: 'border-success/30 bg-success-bg text-success',
    warning: 'border-warning/30 bg-warning-bg text-warning',
  }[tone]

  return (
    <div
      role="status"
      className={cn('flex items-start gap-3 rounded-lg border px-4 py-3 text-sm', styles, className)}
    >
      {tone === 'success' ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <div className="space-y-0.5">
        <p className="font-medium">{title}</p>
        {description && <p className="text-xs opacity-90">{description}</p>}
      </div>
    </div>
  )
}

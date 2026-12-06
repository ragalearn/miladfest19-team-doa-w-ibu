import { Trash2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiClientError, normalizeUnknownError, userApi } from '@/api'
import { useToast } from '@/app/useToast'
import {
  Breadcrumb,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  Pagination,
} from '@/components/ui'
import { buildPath, ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import { formatDateWib } from '@/lib/formatDate'
import type { PaginationMeta, SavedCareerDto } from '@/types'

const PER_PAGE = 20

export function SavedCareersPage() {
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()

  const [reloadNonce, setReloadNonce] = useState(0)
  const [page, setPage] = useState(1)
  const [items, setItems] = useState<SavedCareerDto[]>([])
  const [meta, setMeta] = useState<PaginationMeta | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<ApiClientError | null>(null)

  const [deleteTarget, setDeleteTarget] = useState<SavedCareerDto | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      try {
        const res = await userApi.getSavedCareers(page, PER_PAGE, controller.signal)
        if (!controller.signal.aborted) {
          setItems(res.data)
          setMeta(res.meta ?? null)
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(normalizeUnknownError(error))
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    })()

    return () => controller.abort()
  }, [page, reloadNonce])

  const handleRetry = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadNonce((n) => n + 1)
  }

  const handlePageChange = (nextPage: number) => {
    setIsLoading(true)
    setLoadError(null)
    setPage(nextPage)
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return
    }
    setIsDeleting(true)
    try {
      await userApi.removeSavedCareer(deleteTarget.occupation.id)
      const remaining = items.filter(
        (entry) => String(entry.occupation.id) !== String(deleteTarget.occupation.id),
      )
      setItems(remaining)
      if (meta) {
        setMeta({
          ...meta,
          total: Math.max(0, meta.total - 1),
        })
      }
      showToast({
        variant: 'success',
        title: 'Dihapus dari Profesi Tersimpan',
        description: `${deleteTarget.occupation.name} dihapus dari daftarmu.`,
      })
      setDeleteTarget(null)
    } catch (error) {
      const normalized = normalizeUnknownError(error)
      showToast({
        variant: 'error',
        title: 'Gagal menghapus profesi tersimpan',
        description: normalized.message,
      })
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: 'easeOut' }}
      className="space-y-6"
    >
      <Breadcrumb
        items={[
          { label: 'Ringkasan', to: ROUTES.APP_HOME },
          { label: 'Profesi Tersimpan' },
        ]}
      />

      <header className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          Profesi tersimpan
        </h1>
        <p className="text-sm text-text-muted sm:text-base">
          Profesi yang kamu simpan untuk dibaca lagi atau dibandingkan nanti.
        </p>
      </header>

      {isLoading ? (
        <LoadingState
          title="Memuat profesi tersimpan..."
          description="Mengambil daftar profesi yang sudah kamu simpan."
        />
      ) : loadError ? (
        <ErrorState
          title="Daftar profesi tersimpan belum dapat dimuat"
          message={loadError.message}
          requestId={loadError.request_id}
          onRetry={handleRetry}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="Belum ada profesi tersimpan"
          description="Simpan profesi yang menarik agar mudah ditemukan lagi."
          actionLabel="Jelajahi Profesi"
          actionTo={ROUTES.EXPLORE}
        />
      ) : (
        <div className="space-y-4">
          <div className="divide-y divide-border rounded-xl border border-border bg-surface">
            {items.map((item) => (
              <div
                key={String(item.id)}
                className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <h2 className="break-words text-base font-semibold text-navy">
                    {item.occupation.name}
                  </h2>
                  {item.occupation.category?.name && (
                    <p className="text-xs font-medium text-teal-strong">
                      {item.occupation.category.name}
                    </p>
                  )}
                  {item.occupation.short_description && (
                    <p className="line-clamp-1 text-sm text-text-muted">
                      {item.occupation.short_description}
                    </p>
                  )}
                  <p className="text-xs text-text-muted">
                    Disimpan{' '}
                    {item.saved_at
                      ? formatDateWib(item.saved_at)
                      : 'Tanggal simpan tidak tersedia'}
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:shrink-0 sm:flex-row sm:items-center">
                  <Button asChild variant="secondary" size="sm" className="w-full sm:w-auto">
                    <Link
                      to={
                        item.occupation.slug
                          ? buildPath.professionDetail(item.occupation.slug)
                          : buildPath.readiness(item.occupation.id)
                      }
                    >
                      Buka
                    </Link>
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full text-danger hover:bg-danger-bg hover:text-danger sm:w-auto"
                    onClick={() => setDeleteTarget(item)}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hapus</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {meta && meta.last_page > 1 && (
            <Pagination
              currentPage={meta.current_page}
              lastPage={meta.last_page}
              total={meta.total}
              perPage={meta.per_page}
              itemLabel="profesi tersimpan"
              onPageChange={handlePageChange}
            />
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !isDeleting) {
            setDeleteTarget(null)
          }
        }}
        title="Hapus dari Profesi Tersimpan?"
        description={
          deleteTarget
            ? `${deleteTarget.occupation.name} akan dihapus dari daftarmu. Kamu bisa menyimpannya lagi kapan saja.`
            : ''
        }
        confirmLabel="Hapus"
        cancelLabel="Batal"
        tone="danger"
        isSubmitting={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </motion.div>
  )
}

import { Info } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiClientError, normalizeUnknownError, userApi } from '@/api'
import {
  Badge,
  Breadcrumb,
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  LoadingState,
  NoticeBanner,
  Pagination,
  Select,
} from '@/components/ui'
import { buildPath, ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import { formatDateWib } from '@/lib/formatDate'
import type {
  AnalysisHistoryType,
  AnalysisSnapshotDto,
  PaginationMeta,
} from '@/types'

const PER_PAGE = 20

// DOC-02 & Figma show Eksplorasi, Kesiapan, and Matching; DOC-04 also mentions skill_gap (OPEN CROSS-DOCUMENT DECISION).
const APPROVED_FILTER_TYPE_OPTIONS = [
  { value: 'all', label: 'Semua jenis' },
  { value: 'matching', label: 'Matching' },
  { value: 'readiness', label: 'Kesiapan' },
  { value: 'eksplorasi', label: 'Eksplorasi' },
]

const DATE_RANGE_OPTIONS = [
  { value: 'all', label: 'Semua tanggal' },
  { value: '7d', label: '7 hari terakhir' },
  { value: '30d', label: '30 hari terakhir' },
  { value: '90d', label: '90 hari terakhir' },
]

function computeDateFrom(range: string): string | undefined {
  if (range === 'all') {
    return undefined
  }
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90
  const date = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
  return date.toISOString().slice(0, 10)
}

function getTypeDisplay(type: AnalysisHistoryType): {
  label: string
  tone: 'teal' | 'warning' | 'neutral' | 'blue'
} {
  switch (type) {
    case 'matching':
      return { label: 'Matching', tone: 'teal' }
    case 'readiness':
      return { label: 'Kesiapan', tone: 'warning' }
    case 'eksplorasi':
      return { label: 'Eksplorasi', tone: 'neutral' }
    case 'skill_gap':
      return { label: 'Skill Gap', tone: 'blue' }
    default:
      return { label: String(type), tone: 'neutral' }
  }
}

export function AnalysisHistoryPage() {
  const navigate = useNavigate()
  const prefersReducedMotion = useReducedMotionPreference()

  const [reloadNonce, setReloadNonce] = useState(0)
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [dateRange, setDateRange] = useState<string>('all')
  const [page, setPage] = useState(1)

  const [items, setItems] = useState<AnalysisSnapshotDto[]>([])
  const [meta, setMeta] = useState<PaginationMeta | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<ApiClientError | null>(null)
  const [proposedDialogSnapshot, setProposedDialogSnapshot] =
    useState<AnalysisSnapshotDto | null>(null)

  const hasActiveFilters = typeFilter !== 'all' || dateRange !== 'all'

  useEffect(() => {
    const controller = new AbortController()
    const dateFrom = computeDateFrom(dateRange)

    void (async () => {
      try {
        const res = await userApi.getAnalysisHistory(
          {
            type: typeFilter === 'all' ? undefined : typeFilter,
            date_from: dateFrom,
            page,
            per_page: PER_PAGE,
          },
          controller.signal,
        )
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
  }, [typeFilter, dateRange, page, reloadNonce])

  const handleRetry = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadNonce((n) => n + 1)
  }

  const handleTypeChange = (nextType: string) => {
    setIsLoading(true)
    setLoadError(null)
    setTypeFilter(nextType)
    setPage(1)
  }

  const handleDateChange = (nextDate: string) => {
    setIsLoading(true)
    setLoadError(null)
    setDateRange(nextDate)
    setPage(1)
  }

  const handleResetFilters = () => {
    setIsLoading(true)
    setLoadError(null)
    setTypeFilter('all')
    setDateRange('all')
    setPage(1)
  }

  // IMPORTANT: Never call PROPOSED GET /api/me/analysis-history/{snapshotId} (API-OD-11).
  // Navigate only when snapshot already carries target_route_id; otherwise show honest PROPOSED state.
  const handleOpenResult = (snapshot: AnalysisSnapshotDto) => {
    const targetId = snapshot.target_route_id
    if (targetId !== null && targetId !== undefined && String(targetId).trim() !== '') {
      if (snapshot.type === 'matching') {
        navigate(buildPath.matchingResults(targetId))
        return
      }
      if (snapshot.type === 'readiness') {
        navigate(buildPath.readiness(targetId))
        return
      }
      if (snapshot.type === 'skill_gap') {
        navigate(buildPath.skillGap(targetId))
        return
      }
      if (snapshot.type === 'eksplorasi') {
        navigate(`${ROUTES.APP_EXPLORATION_RESULTS}?sessionId=${encodeURIComponent(String(targetId))}`)
        return
      }
    }

    setProposedDialogSnapshot(snapshot)
  }

  const dialogTypeDisplay = useMemo(
    () =>
      proposedDialogSnapshot ? getTypeDisplay(proposedDialogSnapshot.type) : null,
    [proposedDialogSnapshot],
  )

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
          { label: 'Riwayat Analisis' },
        ]}
      />

      <header className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          Riwayat analisis
        </h1>
        <p className="text-sm text-text-muted sm:text-base">
          Setiap analisis tersimpan apa adanya. Hasil lama tidak berubah walaupun
          profilmu diperbarui.
        </p>
      </header>

      <div className="grid gap-3 sm:max-w-lg sm:grid-cols-2">
        <Select
          ariaLabel="Filter jenis analisis"
          options={APPROVED_FILTER_TYPE_OPTIONS}
          value={typeFilter}
          onValueChange={handleTypeChange}
        />
        <Select
          ariaLabel="Filter rentang tanggal"
          options={DATE_RANGE_OPTIONS}
          value={dateRange}
          onValueChange={handleDateChange}
        />
      </div>

      <p className="text-xs leading-relaxed text-text-muted">
        Daftar filter jenis mengikuti DOC-02 & Figma (Eksplorasi, Kesiapan,
        Matching); penyertaan tipe skill_gap pada filter menunggu keputusan lintas
        dokumen (OPEN CROSS-DOCUMENT DECISION).
      </p>

      {isLoading ? (
        <LoadingState
          title="Memuat riwayat analisis..."
          description="Mengambil snapshot riwayat analisis tersimpan."
        />
      ) : loadError ? (
        <ErrorState
          title="Riwayat analisis belum dapat dimuat"
          message={loadError.message}
          requestId={loadError.request_id}
          onRetry={handleRetry}
        />
      ) : items.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            title="Tidak ada riwayat sesuai filter"
            description="Coba ubah atau reset filter jenis analisis dan tanggal untuk melihat riwayat lain."
            actionLabel="Reset Filter"
            onAction={handleResetFilters}
          />
        ) : (
          <EmptyState
            title="Belum ada riwayat analisis"
            description="Riwayat eksplorasi, kesiapan, atau career matching akan tersimpan otomatis di sini."
            actionLabel="Mulai Matching"
            actionTo={ROUTES.APP_MATCHING}
          />
        )
      ) : (
        <div className="space-y-4">
          <div className="divide-y divide-border rounded-xl border border-border bg-surface">
            {items.map((item) => {
              const typeBadge = getTypeDisplay(item.type)
              const isExploration = item.type === 'eksplorasi'
              return (
                <div
                  key={String(item.id)}
                  className="flex h-auto flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-text-muted">
                        {item.created_at
                          ? formatDateWib(item.created_at)
                          : 'Tanggal tidak tersedia'}
                      </span>
                      <Badge tone={typeBadge.tone}>{typeBadge.label}</Badge>
                    </div>

                    <p className="break-words text-sm font-medium text-navy sm:text-base">
                      {item.input_summary?.trim() || 'Ringkasan input tidak tersedia'}
                    </p>

                    <p className="text-xs font-medium text-teal-strong">
                      {isExploration
                        ? 'Tanpa skor'
                        : item.algorithm_version
                          ? `Versi algoritma: ${item.algorithm_version}`
                          : 'Versi tidak tercatat'}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="w-full sm:w-auto"
                      onClick={() => handleOpenResult(item)}
                    >
                      Lihat hasil
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>

          {meta && meta.last_page > 1 && (
            <Pagination
              currentPage={meta.current_page}
              lastPage={meta.last_page}
              total={meta.total}
              perPage={meta.per_page}
              itemLabel="riwayat"
              onPageChange={(nextPage) => {
                setIsLoading(true)
                setLoadError(null)
                setPage(nextPage)
              }}
            />
          )}
        </div>
      )}

      <Dialog
        open={Boolean(proposedDialogSnapshot)}
        onOpenChange={(open) => {
          if (!open) {
            setProposedDialogSnapshot(null)
          }
        }}
        title="Detail Snapshot Menunggu Pengesahan Kontrak"
        description="Endpoint detail snapshot (GET /api/me/analysis-history/{snapshotId}) masih berstatus PROPOSED (API-OD-11)."
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setProposedDialogSnapshot(null)}
            >
              Tutup
            </Button>
            <Button asChild variant="primary">
              <Link to={ROUTES.APP_HOME}>Kembali ke Ringkasan</Link>
            </Button>
          </div>
        }
      >
        {proposedDialogSnapshot && (
          <div className="space-y-3">
            <NoticeBanner
              tone="info"
              title="Snapshot lama tetap immutable"
              description="Ringkasan di bawah diambil langsung dari snapshot tersimpan tanpa menghitung ulang hasil menggunakan profil terbarumu."
            />
            <dl className="space-y-2 rounded-lg border border-border bg-surface-muted/40 p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <dt className="text-text-muted">Jenis analisis</dt>
                <dd className="font-medium text-navy">
                  {dialogTypeDisplay?.label ?? proposedDialogSnapshot.type}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <dt className="text-text-muted">Waktu tersimpan</dt>
                <dd className="font-medium text-navy">
                  {proposedDialogSnapshot.created_at
                    ? formatDateWib(proposedDialogSnapshot.created_at)
                    : 'Tanggal tidak tersedia'}
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-text-muted">Ringkasan input</dt>
                <dd className="font-medium text-navy">
                  {proposedDialogSnapshot.input_summary}
                </dd>
              </div>
              <div className="flex items-start gap-2 pt-1 text-xs text-text-muted">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Halaman detail snapshot penuh akan terbuka otomatis setelah
                  kontrak endpoint detail dan target_route_id disahkan.
                </span>
              </div>
            </dl>
          </div>
        )}
      </Dialog>
    </motion.div>
  )
}

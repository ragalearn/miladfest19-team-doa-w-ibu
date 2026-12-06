import { motion } from 'motion/react'
import {
  ArrowRight,
  CheckSquare,
  ClipboardList,
  Clock,
  FileClock,
  FileEdit,
  FolderTree,
  Globe,
  GraduationCap,
  Layers,
  Link2,
  Map,
  RefreshCw,
  Upload,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiClientError, adminApi, normalizeUnknownError } from '@/api'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  LoadingState,
  ResponsiveDataTable,
  Skeleton,
  StatusLabel,
  type DataColumn,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import { formatDateWib, formatValueOrUnavailable } from '@/lib/formatDate'
import type { AdminDashboardSummaryDto, ReviewQueueItemDto } from '@/types/admin'

interface DashboardFetchState {
  requestKey: number
  status: 'success' | 'error'
  summary: AdminDashboardSummaryDto | null
  error: ApiClientError | null
}

interface AdminShortcutItem {
  label: string
  description: string
  to: string
  icon: React.ReactNode
}

const MASTER_DATA_SHORTCUTS: readonly AdminShortcutItem[] = [
  {
    label: 'Taksonomi Bidang',
    description: 'Kelola kategori, subkategori, dan grup profesi.',
    to: ROUTES.ADMIN_TAXONOMY,
    icon: <FolderTree className="h-4 w-4 text-teal-strong" aria-hidden="true" />,
  },
  {
    label: 'Daftar Profesi',
    description: 'Kelola master profesi, status publikasi, dan syarat.',
    to: ROUTES.ADMIN_OCCUPATIONS,
    icon: <Globe className="h-4 w-4 text-teal-strong" aria-hidden="true" />,
  },
  {
    label: 'Master Skill',
    description: 'Kelola daftar skill dan kerangka level.',
    to: ROUTES.ADMIN_SKILLS,
    icon: <Layers className="h-4 w-4 text-teal-strong" aria-hidden="true" />,
  },
  {
    label: 'Program Pendidikan',
    description: 'Kelola master program dan jenjang pendidikan.',
    to: ROUTES.ADMIN_EDUCATION,
    icon: <GraduationCap className="h-4 w-4 text-teal-strong" aria-hidden="true" />,
  },
  {
    label: 'Template Roadmap',
    description: 'Kelola template tahapan pengembangan profesi.',
    to: ROUTES.ADMIN_ROADMAPS,
    icon: <Map className="h-4 w-4 text-teal-strong" aria-hidden="true" />,
  },
] as const

const GOVERNANCE_IMPORT_SHORTCUTS: readonly AdminShortcutItem[] = [
  {
    label: 'Review dan Publikasi',
    description: 'Setujui, kembalikan revisi, atau arsipkan konten.',
    to: ROUTES.ADMIN_REVIEW,
    icon: <CheckSquare className="h-4 w-4 text-blue" aria-hidden="true" />,
  },
  {
    label: 'Sumber dan Verifikasi',
    description: 'Kelola rujukan resmi dan tanggal verifikasi.',
    to: ROUTES.ADMIN_SOURCES,
    icon: <Link2 className="h-4 w-4 text-blue" aria-hidden="true" />,
  },
  {
    label: 'Import Data (.xlsx)',
    description: 'Unduh template dan unggah batch master data.',
    to: ROUTES.ADMIN_IMPORT,
    icon: <Upload className="h-4 w-4 text-blue" aria-hidden="true" />,
  },
  {
    label: 'Riwayat Import',
    description: 'Tinjau status batch dan laporan validasi impor.',
    to: ROUTES.ADMIN_IMPORT_HISTORY,
    icon: <FileClock className="h-4 w-4 text-blue" aria-hidden="true" />,
  },
  {
    label: 'Audit Log',
    description: 'Pantau catatan aktivitas administratif read-only.',
    to: ROUTES.ADMIN_AUDIT,
    icon: <ClipboardList className="h-4 w-4 text-blue" aria-hidden="true" />,
  },
] as const

function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat ringkasan administrasi"
      className="space-y-6"
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={`admin-stat-skeleton-${index}`}
            className="space-y-3 rounded-xl border border-border bg-surface p-5"
          >
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>

      <LoadingState
        variant="table"
        title="Memuat antrean review administrasi..."
      />
    </div>
  )
}

function ShortcutList({
  title,
  items,
}: {
  title: string
  items: readonly AdminShortcutItem[]
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold text-navy">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border/80">
          {items.map((item) => (
            <li key={item.to} className="py-2.5 first:pt-0 last:pb-0">
              <Link
                to={item.to}
                className="group flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted">
                    {item.icon}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-navy group-hover:text-teal-strong">
                      {item.label}
                    </p>
                    <p className="text-xs text-text-muted">{item.description}</p>
                  </div>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-teal-strong"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

/**
 * A01 — Admin Overview (/admin).
 * Fetches operational counts and pending review queue from GET /api/admin/dashboard.
 * Renders strictly non-decorative operational counts, review table, and module shortcuts
 * (no decorative charts or out-of-scope product analytics).
 */
export function AdminOverviewPage() {
  const [reloadTick, setReloadTick] = useState(0)
  const [fetchState, setFetchState] = useState<DashboardFetchState | null>(null)

  const isLoading = fetchState === null || fetchState.requestKey !== reloadTick
  const loadStatus: 'loading' | 'success' | 'error' = isLoading
    ? 'loading'
    : fetchState.status
  const summary = isLoading ? null : fetchState.summary
  const error = isLoading ? null : fetchState.error

  useEffect(() => {
    const controller = new AbortController()

    adminApi
      .getDashboard(controller.signal)
      .then((response) => {
        if (controller.signal.aborted) {
          return
        }
        setFetchState({
          requestKey: reloadTick,
          status: 'success',
          summary: response.data ?? null,
          error: null,
        })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        setFetchState({
          requestKey: reloadTick,
          status: 'error',
          summary: null,
          error: normalizeUnknownError(err),
        })
      })

    return () => controller.abort()
  }, [reloadTick])

  const handleRetry = useCallback(() => {
    setReloadTick((prev) => prev + 1)
  }, [])

  const reviewColumns = useMemo<readonly DataColumn<ReviewQueueItemDto>[]>(
    () => [
      {
        key: 'entity',
        header: 'Item',
        mobileLabel: 'Item',
        cell: (row) => (
          <div className="space-y-0.5">
            <p className="font-medium text-navy">{row.entity_name}</p>
            <p className="text-xs text-text-muted">{row.entity_type}</p>
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        mobileLabel: 'Status',
        cell: (row) => <StatusLabel status={row.status} />,
      },
      {
        key: 'submitted_by',
        header: 'Pengaju',
        mobileLabel: 'Pengaju',
        cell: (row) => (
          <span className="text-sm text-text">
            {formatValueOrUnavailable(row.submitted_by)}
          </span>
        ),
      },
      {
        key: 'submitted_at',
        header: 'Waktu Pengajuan',
        mobileLabel: 'Waktu Pengajuan',
        cell: (row) => (
          <span className="text-xs text-text-muted whitespace-nowrap">
            {formatDateWib(row.submitted_at)}
          </span>
        ),
      },
      {
        key: 'note',
        header: 'Catatan',
        mobileLabel: 'Catatan',
        cell: (row) => (
          <span className="text-xs text-text-muted">
            {row.reviewer_note && row.reviewer_note.trim().length > 0
              ? row.reviewer_note
              : '—'}
          </span>
        ),
      },
      {
        key: 'action',
        header: 'Aksi',
        mobileLabel: 'Aksi',
        cell: () => (
          <Link
            to={ROUTES.ADMIN_REVIEW}
            className="inline-flex items-center gap-1 rounded-sm text-xs font-medium text-teal-strong hover:text-teal-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong whitespace-nowrap"
          >
            <span>Tinjau</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        ),
      },
    ],
    [],
  )

  const counts = summary?.counts
  const pendingReviews = summary?.pending_reviews ?? []

  const statItems = [
    {
      id: 'published',
      label: 'Profesi Published',
      value: counts?.published_occupations,
      to: ROUTES.ADMIN_OCCUPATIONS,
      linkLabel: 'Kelola profesi →',
      icon: <Globe className="h-4 w-4 text-success" aria-hidden="true" />,
    },
    {
      id: 'pending-reviews',
      label: 'Menunggu Review',
      value: counts?.pending_reviews,
      to: ROUTES.ADMIN_REVIEW,
      linkLabel: 'Buka antrean →',
      icon: <Clock className="h-4 w-4 text-blue-strong" aria-hidden="true" />,
    },
    {
      id: 'drafts',
      label: 'Item Draft',
      value: counts?.draft_items,
      to: ROUTES.ADMIN_OCCUPATIONS,
      linkLabel: 'Lihat draft →',
      icon: <FileEdit className="h-4 w-4 text-navy" aria-hidden="true" />,
    },
    {
      id: 'skills',
      label: 'Skill Aktif',
      value: counts?.active_skills,
      to: ROUTES.ADMIN_SKILLS,
      linkLabel: 'Kelola skill →',
      icon: <Layers className="h-4 w-4 text-teal-strong" aria-hidden="true" />,
    },
  ]

  return (
    <div className="space-y-8 pb-4">
      {/* Page Header */}
      <motion.section
        aria-labelledby="a01-heading"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface p-6 sm:flex-row sm:items-center"
      >
        <div className="max-w-2xl space-y-1.5">
          <h1
            id="a01-heading"
            className="text-2xl font-bold leading-tight text-navy"
          >
            Ringkasan Administrasi
          </h1>
          <p className="text-sm leading-relaxed text-text-muted">
            Ringkasan operasional master data, antrean kurasi yang membutuhkan
            tindakan, serta pintasan menuju modul Master Data dan Import.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="secondary"
            size="md"
            isLoading={isLoading}
            loadingText="Memuat..."
            onClick={handleRetry}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Muat Ulang</span>
          </Button>

          <Button asChild variant="primary" size="md">
            <Link to={ROUTES.ADMIN_REVIEW}>Buka Antrean Review</Link>
          </Button>
        </div>
      </motion.section>

      {/* Dashboard Data Area: Loading / Error / Counts + Review Queue */}
      {loadStatus === 'loading' && <DashboardSkeleton />}

      {loadStatus === 'error' && (
        <ErrorState
          title="Ringkasan administrasi belum dapat dimuat"
          message={
            error?.message ??
            'Terjadi gangguan saat mengambil ringkasan dashboard admin. Silakan coba lagi.'
          }
          requestId={error?.request_id}
          onRetry={handleRetry}
          secondaryAction={
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.ADMIN_REVIEW}>Buka Antrean Review</Link>
            </Button>
          }
        />
      )}

      {loadStatus === 'success' && (
        <div className="space-y-8">
          {/* Hitungan Data Seperlunya */}
          <section aria-labelledby="a01-counts-heading" className="space-y-3">
            <h2
              id="a01-counts-heading"
              className="text-lg font-semibold text-navy"
            >
              Ringkasan Data
            </h2>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {statItems.map((item) => (
                <Card key={item.id}>
                  <CardContent className="space-y-3 p-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                        {item.label}
                      </p>
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-muted">
                        {item.icon}
                      </span>
                    </div>
                    <p className="text-3xl font-bold text-navy tabular-nums">
                      {typeof item.value === 'number' ? item.value : '—'}
                    </p>
                    <div>
                      <Link
                        to={item.to}
                        className="inline-flex items-center rounded-sm text-xs font-medium text-teal-strong hover:text-teal-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
                      >
                        {item.linkLabel}
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          {/* Item Review yang Memerlukan Tindakan */}
          <section aria-labelledby="a01-reviews-heading" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="a01-reviews-heading"
                className="text-lg font-semibold text-navy"
              >
                Antrean Review yang Memerlukan Tindakan
              </h2>
              <Link
                to={ROUTES.ADMIN_REVIEW}
                className="rounded-sm text-sm font-medium text-teal-strong hover:text-teal-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
              >
                Lihat semua review →
              </Link>
            </div>

            {pendingReviews.length === 0 ? (
              <EmptyState
                title="Tidak ada item menunggu review"
                description="Seluruh pengajuan kurasi dan publikasi telah ditinjau atau belum ada item baru dalam antrean."
                actionLabel="Buka Review dan Publikasi"
                actionTo={ROUTES.ADMIN_REVIEW}
              />
            ) : (
              <ResponsiveDataTable
                data={pendingReviews}
                columns={reviewColumns}
                getRowKey={(row) => String(row.id)}
                caption="Daftar item kurasi yang memerlukan tinjauan admin"
              />
            )}
          </section>
        </div>
      )}

      {/* Pintasan Master Data & Import */}
      <section aria-labelledby="a01-shortcuts-heading" className="space-y-3">
        <h2
          id="a01-shortcuts-heading"
          className="text-lg font-semibold text-navy"
        >
          Pintasan Master Data dan Import
        </h2>

        <div className="grid gap-6 lg:grid-cols-2">
          <ShortcutList title="Master Data" items={MASTER_DATA_SHORTCUTS} />
          <ShortcutList
            title="Kurasi dan Import Data"
            items={GOVERNANCE_IMPORT_SHORTCUTS}
          />
        </div>
      </section>
    </div>
  )
}

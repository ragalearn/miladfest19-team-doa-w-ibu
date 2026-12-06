import { motion } from 'motion/react'
import {
  Archive,
  ChevronRight,
  ClipboardCheck,
  Pencil,
  Plus,
  RefreshCw,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ApiClientError, adminApi, normalizeUnknownError } from '@/api'
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
  NoticeBanner,
  Pagination,
  ResponsiveDataTable,
  SearchInput,
  Select,
  StatusLabel,
  type DataColumn,
  type SelectOption,
} from '@/components/ui'
import { ROUTES, buildPath } from '@/config/routes'
import type { CareerPathStatusKey } from '@/config/status'
import type { PaginationMeta } from '@/types/api'
import type { OccupationSummaryDto } from '@/types/occupation'

const DEFAULT_PER_PAGE = 20
const ALL_STATUS = 'all'

const STATUS_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: ALL_STATUS, label: 'Semua status' },
  { value: 'Draft', label: 'Draft' },
  { value: 'Review', label: 'Review' },
  { value: 'Published', label: 'Published' },
  { value: 'Archived', label: 'Archived' },
] as const

interface OccupationsFetchState {
  requestKey: string
  status: 'success' | 'error'
  items: OccupationSummaryDto[]
  meta: PaginationMeta
  error: ApiClientError | null
}

function parsePositivePage(raw: string | null): number {
  if (!raw) {
    return 1
  }
  const num = Number(raw)
  return Number.isInteger(num) && num >= 1 ? num : 1
}

function normalizeStatusKey(raw?: string | null): CareerPathStatusKey {
  switch ((raw ?? '').trim().toLowerCase()) {
    case 'review':
      return 'Review'
    case 'published':
      return 'Published'
    case 'archived':
      return 'Archived'
    case 'draft':
    default:
      return 'Draft'
  }
}

function formatSourceSummary(row: OccupationSummaryDto): string {
  if (row.source_name && row.source_name.trim().length > 0) {
    return row.source_name
  }
  if (Array.isArray(row.sources) && row.sources.length > 0) {
    const names = row.sources
      .map((s) => s.source_name?.trim())
      .filter((name): name is string => Boolean(name && name.length > 0))
    if (names.length > 0) {
      return names.join(', ')
    }
  }
  return 'Belum tersedia'
}

function formatGroupSummary(row: OccupationSummaryDto): string {
  if (row.group?.name && row.group.name.trim().length > 0) {
    return row.group.name
  }
  if (row.group_id !== undefined && row.group_id !== null && String(row.group_id) !== '') {
    return `Grup #${row.group_id}`
  }
  return 'Belum tersedia'
}

/**
 * A03 — Admin Occupation Management (/admin/profesi).
 * Lists occupations from GET /api/admin/occupations with search, status filter, pagination,
 * navigation to A04 (create/edit) and A05 (requirements), and ConfirmDialog archive
 * via POST /api/admin/occupations/{id}/archive per DOC-04 §11.2.
 */
export function AdminOccupationsPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const activeSearch = (searchParams.get('search') ?? '').trim()
  const activeStatus = (searchParams.get('status') ?? ALL_STATUS).trim() || ALL_STATUS
  const activePage = parsePositivePage(searchParams.get('page'))

  const [draftSearch, setDraftSearch] = useState(() => ({
    syncedFor: activeSearch,
    value: activeSearch,
  }))
  const searchInput =
    draftSearch.syncedFor === activeSearch ? draftSearch.value : activeSearch

  const [reloadTick, setReloadTick] = useState(0)
  const requestKey = `${activeSearch}::${activeStatus}::${activePage}::${reloadTick}`

  const [fetchState, setFetchState] = useState<OccupationsFetchState | null>(null)
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: 'success' | 'info'
    title: string
    description?: string
  } | null>(null)

  const [archiveTarget, setArchiveTarget] = useState<OccupationSummaryDto | null>(null)
  const [isArchiving, setIsArchiving] = useState(false)
  const [archiveError, setArchiveError] = useState<{
    message: string
    requestId: string | null
  } | null>(null)

  const isLoading = fetchState === null || fetchState.requestKey !== requestKey
  const loadStatus: 'loading' | 'success' | 'error' = isLoading
    ? 'loading'
    : fetchState.status

  const occupations = useMemo(
    () => (isLoading ? [] : fetchState.items),
    [fetchState, isLoading],
  )
  const meta = useMemo<PaginationMeta>(
    () =>
      isLoading
        ? {
            current_page: activePage,
            per_page: DEFAULT_PER_PAGE,
            total: 0,
            last_page: 1,
          }
        : fetchState.meta,
    [activePage, fetchState, isLoading],
  )
  const error = isLoading ? null : fetchState.error

  useEffect(() => {
    const controller = new AbortController()

    adminApi
      .getOccupations(
        {
          search: activeSearch || undefined,
          status: activeStatus !== ALL_STATUS ? activeStatus : undefined,
          page: activePage,
          per_page: DEFAULT_PER_PAGE,
        },
        controller.signal,
      )
      .then((res) => {
        if (controller.signal.aborted) {
          return
        }
        const items = Array.isArray(res.data) ? res.data : []
        const rawMeta = res.meta
        const normalizedMeta: PaginationMeta = {
          current_page: rawMeta?.current_page ?? activePage,
          per_page: rawMeta?.per_page ?? DEFAULT_PER_PAGE,
          total: rawMeta?.total ?? items.length,
          last_page:
            rawMeta?.last_page ??
            Math.max(
              1,
              Math.ceil((rawMeta?.total ?? items.length) / DEFAULT_PER_PAGE),
            ),
        }

        setFetchState({
          requestKey,
          status: 'success',
          items,
          meta: normalizedMeta,
          error: null,
        })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        setFetchState({
          requestKey,
          status: 'error',
          items: [],
          meta: {
            current_page: activePage,
            per_page: DEFAULT_PER_PAGE,
            total: 0,
            last_page: 1,
          },
          error: normalizeUnknownError(err),
        })
      })

    return () => controller.abort()
  }, [activePage, activeSearch, activeStatus, requestKey])

  const updateQueryParams = useCallback(
    (updates: { search?: string; status?: string; page?: number }) => {
      const next = new URLSearchParams(searchParams)

      if ('search' in updates) {
        if (updates.search && updates.search.trim().length > 0) {
          next.set('search', updates.search.trim())
        } else {
          next.delete('search')
        }
      }

      if ('status' in updates) {
        if (updates.status && updates.status !== ALL_STATUS) {
          next.set('status', updates.status)
        } else {
          next.delete('status')
        }
      }

      if ('page' in updates) {
        if (updates.page && updates.page > 1) {
          next.set('page', String(updates.page))
        } else {
          next.delete('page')
        }
      }

      setSearchParams(next)
    },
    [searchParams, setSearchParams],
  )

  const handleSearchSubmit = useCallback(() => {
    const trimmed = searchInput.trim()
    setDraftSearch({ syncedFor: trimmed, value: trimmed })
    updateQueryParams({ search: trimmed, page: 1 })
  }, [searchInput, updateQueryParams])

  const handleResetFilters = useCallback(() => {
    setDraftSearch({ syncedFor: '', value: '' })
    setSearchParams({})
  }, [setSearchParams])

  const handleReload = useCallback(() => {
    setReloadTick((prev) => prev + 1)
  }, [])

  const handleConfirmArchive = async () => {
    if (!archiveTarget || isArchiving) {
      return
    }
    setIsArchiving(true)
    setArchiveError(null)

    try {
      await adminApi.archiveOccupation(archiveTarget.id)
      const archivedName = archiveTarget.name
      setArchiveTarget(null)
      setFeedbackBanner({
        tone: 'success',
        title: 'Profesi berhasil diarsipkan',
        description: `Profesi "${archivedName}" telah dipindahkan ke status Archived.`,
      })
      handleReload()
    } catch (err: unknown) {
      const apiErr = normalizeUnknownError(err)
      setArchiveTarget(null)
      setArchiveError({
        message:
          apiErr.kind === 'not_found'
            ? 'Profesi yang dipilih tidak ditemukan di server. Silakan muat ulang daftar.'
            : apiErr.message,
        requestId: apiErr.request_id,
      })
    } finally {
      setIsArchiving(false)
    }
  }

  const columns = useMemo<readonly DataColumn<OccupationSummaryDto>[]>(
    () => [
      {
        key: 'name',
        header: 'Nama Profesi',
        mobileLabel: 'Nama Profesi',
        cell: (row) => (
          <div className="space-y-0.5">
            <Link
              to={buildPath.adminOccupationEdit(row.id)}
              className="rounded-sm font-semibold text-navy hover:text-teal-strong hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
            >
              {row.name}
            </Link>
            {row.slug && (
              <p className="font-mono text-[11px] text-text-muted">{row.slug}</p>
            )}
          </div>
        ),
      },
      {
        key: 'code',
        header: 'Kode',
        mobileLabel: 'Kode',
        cell: (row) => (
          <span className="font-mono text-xs font-semibold text-navy">
            {row.code && row.code.trim().length > 0 ? row.code : '—'}
          </span>
        ),
      },
      {
        key: 'group',
        header: 'Grup',
        mobileLabel: 'Grup',
        cell: (row) => <Badge tone="neutral">{formatGroupSummary(row)}</Badge>,
      },
      {
        key: 'status',
        header: 'Status Publikasi',
        mobileLabel: 'Status Publikasi',
        cell: (row) => (
          <StatusLabel status={normalizeStatusKey(row.publication_status)} />
        ),
      },
      {
        key: 'source',
        header: 'Sumber',
        mobileLabel: 'Sumber',
        cell: (row) => (
          <span className="text-xs text-text-muted">
            {formatSourceSummary(row)}
          </span>
        ),
      },
      {
        key: 'actions',
        header: 'Aksi',
        mobileLabel: 'Aksi',
        cell: (row) => {
          const isArchived =
            normalizeStatusKey(row.publication_status) === 'Archived'
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              <Button asChild variant="secondary" size="sm">
                <Link to={buildPath.adminOccupationRequirements(row.id)}>
                  <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Persyaratan</span>
                </Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link
                  to={buildPath.adminOccupationEdit(row.id)}
                  aria-label={`Edit profesi ${row.name}`}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </Link>
              </Button>
              {!isArchived && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Arsip profesi ${row.name}`}
                  className="text-danger hover:bg-danger-bg hover:text-danger"
                  onClick={() => {
                    setArchiveError(null)
                    setArchiveTarget(row)
                  }}
                >
                  <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Arsip</span>
                </Button>
              )}
            </div>
          )
        },
      },
    ],
    [],
  )

  if (loadStatus === 'error' && error?.kind === 'forbidden') {
    return (
      <div className="py-6">
        <ForbiddenState
          backTo={ROUTES.ADMIN_HOME}
          backLabel="Kembali ke Ringkasan Admin"
        />
      </div>
    )
  }

  const hasFilter = Boolean(activeSearch || activeStatus !== ALL_STATUS)

  return (
    <div className="space-y-6 pb-4">
      {/* Page Header */}
      <motion.section
        aria-labelledby="a03-heading"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface p-6 sm:flex-row sm:items-center"
      >
        <div className="max-w-2xl space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-text-muted">
            <Link to={ROUTES.ADMIN_HOME} className="hover:text-navy hover:underline">
              Ringkasan Admin
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-navy">Profesi</span>
          </div>
          <h1
            id="a03-heading"
            className="text-2xl font-bold leading-tight text-navy"
          >
            Manajemen Profesi
          </h1>
          <p className="text-sm leading-relaxed text-text-muted">
            Kelola daftar master profesi, kode, grup taksonomi, status publikasi,
            rujukan sumber, dan akses persyaratan pendidikan maupun skill.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="secondary"
            size="md"
            isLoading={isLoading}
            loadingText="Memuat..."
            onClick={handleReload}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Muat Ulang</span>
          </Button>
          <Button asChild variant="secondary" size="md">
            <Link to={ROUTES.ADMIN_REVIEW}>Antrean Review</Link>
          </Button>
          <Button asChild variant="primary" size="md">
            <Link to={ROUTES.ADMIN_OCCUPATION_NEW}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Tambah Profesi</span>
            </Link>
          </Button>
        </div>
      </motion.section>

      {/* Search & Publication Status Filter */}
      <section
        aria-label="Pencarian dan filter profesi"
        className="grid gap-4 rounded-xl border border-border bg-surface p-4 lg:grid-cols-12 lg:items-end"
      >
        <div className="lg:col-span-8">
          <SearchInput
            id="a03-search"
            label="Cari profesi"
            placeholder="Cari nama, kode, atau slug profesi..."
            value={searchInput}
            onChange={(nextValue) => {
              setDraftSearch({ syncedFor: activeSearch, value: nextValue })
              if (nextValue === '' && activeSearch !== '') {
                updateQueryParams({ search: '', page: 1 })
              }
            }}
            onSubmit={handleSearchSubmit}
          />
        </div>

        <div className="space-y-1.5 lg:col-span-4">
          <label
            htmlFor="a03-status-filter"
            className="block text-sm font-medium text-navy"
          >
            Status publikasi
          </label>
          <Select
            id="a03-status-filter"
            ariaLabel="Filter status publikasi"
            value={activeStatus}
            onValueChange={(value) => {
              updateQueryParams({ status: value, page: 1 })
            }}
            options={STATUS_FILTER_OPTIONS}
          />
        </div>
      </section>

      {feedbackBanner && (
        <NoticeBanner
          tone={feedbackBanner.tone}
          title={feedbackBanner.title}
          description={feedbackBanner.description}
        />
      )}

      {archiveError && (
        <ErrorState
          title="Gagal mengarsipkan profesi"
          message={archiveError.message}
          requestId={archiveError.requestId}
          onRetry={() => setArchiveError(null)}
          retryLabel="Tutup Pesan"
        />
      )}

      {/* Table / Loading / Empty / Error */}
      <section aria-labelledby="a03-list-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="a03-list-heading" className="text-lg font-semibold text-navy">
            Daftar Master Profesi
          </h2>
          {loadStatus === 'success' && meta.total > 0 && (
            <p className="text-sm text-text-muted">
              Total {meta.total} profesi tercatat
            </p>
          )}
        </div>

        {loadStatus === 'loading' && (
          <LoadingState variant="table" title="Memuat daftar profesi..." />
        )}

        {loadStatus === 'error' && error && (
          <ErrorState
            title="Daftar profesi belum dapat dimuat"
            message={error.message}
            requestId={error.request_id}
            onRetry={handleReload}
            secondaryAction={
              <Button asChild variant="secondary" size="sm">
                <Link to={ROUTES.ADMIN_TAXONOMY}>Buka Taksonomi (A02)</Link>
              </Button>
            }
          />
        )}

        {loadStatus === 'success' && occupations.length === 0 && (
          <EmptyState
            title={
              hasFilter
                ? 'Tidak ada profesi yang sesuai dengan filter'
                : 'Belum ada master profesi tersedia'
            }
            description={
              hasFilter
                ? 'Coba ubah kata kunci pencarian atau pilih "Semua status" untuk melihat seluruh daftar profesi.'
                : 'Mulai tambahkan data master profesi pertama untuk dikelola dan dikurasi.'
            }
            actionLabel={hasFilter ? 'Reset Filter Profesi' : 'Tambah Profesi'}
            onAction={hasFilter ? handleResetFilters : undefined}
            actionTo={hasFilter ? undefined : ROUTES.ADMIN_OCCUPATION_NEW}
          />
        )}

        {loadStatus === 'success' && occupations.length > 0 && (
          <div className="space-y-4">
            <ResponsiveDataTable
              data={occupations}
              columns={columns}
              getRowKey={(row) => String(row.id)}
              caption="Daftar master profesi beserta kode, grup, status publikasi, dan sumber"
            />
            <Pagination
              currentPage={meta.current_page}
              lastPage={meta.last_page}
              total={meta.total}
              perPage={meta.per_page}
              itemLabel="profesi"
              onPageChange={(nextPage) => updateQueryParams({ page: nextPage })}
            />
          </div>
        )}
      </section>

      {/* Archive Occupation ConfirmDialog */}
      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isArchiving) {
            setArchiveTarget(null)
          }
        }}
        title={`Arsipkan Profesi "${archiveTarget?.name ?? ''}"?`}
        description="Profesi yang diarsipkan tidak lagi tampil pada katalog publik maupun kandidat matching baru, tetapi histori analisis lama tetap terjaga."
        confirmLabel="Ya, Arsipkan"
        cancelLabel="Batal"
        tone="danger"
        isSubmitting={isArchiving}
        onConfirm={handleConfirmArchive}
      />
    </div>
  )
}

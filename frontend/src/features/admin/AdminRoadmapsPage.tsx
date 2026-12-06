import { motion, useReducedMotion } from 'motion/react'
import {
  Archive,
  ClipboardCheck,
  ExternalLink,
  ListOrdered,
  Map as MapIcon,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ApiClientError, adminApi, normalizeUnknownError } from '@/api'
import {
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Dialog,
  EmptyState,
  ErrorState,
  ForbiddenState,
  FormField,
  Input,
  LoadingState,
  NoticeBanner,
  Pagination,
  ResponsiveDataTable,
  Select,
  StatusLabel,
  Textarea,
  ValidationSummary,
  type DataColumn,
  type SelectOption,
} from '@/components/ui'
import { ROUTES, buildPath } from '@/config/routes'
import type { OpaqueId, PaginationMeta } from '@/types/api'
import type { OccupationSummaryDto } from '@/types/occupation'
import type { AdminRoadmapDto, AdminRoadmapFormPayload } from '@/types/roadmap'
import type { PublicationStatus } from '@/types/taxonomy'

interface RoadmapFormDraft {
  id: OpaqueId | null
  occupation_id: string
  title: string
  description: string
  version: string
  source_name: string
  publication_status: PublicationStatus
}

const STATUS_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'Semua status' },
  { value: 'Draft', label: 'Draft' },
  { value: 'Review', label: 'Review' },
  { value: 'Published', label: 'Published' },
  { value: 'Archived', label: 'Archived' },
]

const STATUS_FORM_OPTIONS: readonly SelectOption[] = [
  { value: 'Draft', label: 'Draft' },
  { value: 'Review', label: 'Review' },
  { value: 'Published', label: 'Published' },
  { value: 'Archived', label: 'Archived' },
]

function normalizePublicationStatus(status?: string | null): PublicationStatus {
  const lower = (status ?? '').trim().toLowerCase()
  if (lower === 'review') return 'Review'
  if (lower === 'published') return 'Published'
  if (lower === 'archived') return 'Archived'
  return 'Draft'
}

function createEmptyDraft(): RoadmapFormDraft {
  return {
    id: null,
    occupation_id: '',
    title: '',
    description: '',
    version: '',
    source_name: '',
    publication_status: 'Draft',
  }
}

/**
 * A10 — Roadmap Management (/admin/roadmap).
 * Displays compact reference roadmap templates per profession (no decorative statistics),
 * supporting Create/Edit metadata, Archive/Restore, and deep navigation to A11 (/admin/roadmap/baru, /:id).
 */
export function AdminRoadmapsPage() {
  const prefersReducedMotion = useReducedMotion()
  const [searchParams, setSearchParams] = useSearchParams()

  const urlSearch = searchParams.get('search') ?? ''
  const urlStatus = searchParams.get('status') ?? 'all'
  const urlOccupationId = searchParams.get('occupation_id') ?? 'all'
  const urlPage = Math.max(
    1,
    Number.parseInt(searchParams.get('page') ?? '1', 10) || 1,
  )

  const [draftSearch, setDraftSearch] = useState({
    syncedFor: urlSearch,
    value: urlSearch,
  })
  const searchInput =
    draftSearch.syncedFor === urlSearch ? draftSearch.value : urlSearch

  const [roadmaps, setRoadmaps] = useState<AdminRoadmapDto[]>([])
  const [meta, setMeta] = useState<PaginationMeta | null>(null)
  const [occupations, setOccupations] = useState<OccupationSummaryDto[]>([])

  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  )
  const [loadError, setLoadError] = useState<ApiClientError | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  const [notice, setNotice] = useState<{
    tone: 'success' | 'info' | 'warning'
    title: string
    description?: string
  } | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [draft, setDraft] = useState<RoadmapFormDraft>(() => createEmptyDraft())
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formServerErrors, setFormServerErrors] = useState<string[]>([])
  const [isSaving, setIsSaving] = useState(false)

  const [statusTarget, setStatusTarget] = useState<{
    item: AdminRoadmapDto
    nextStatus: 'Archived' | 'Draft'
  } | null>(null)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      setLoadStatus('loading')
      setLoadError(null)

      const [rmRes, occRes] = await Promise.allSettled([
        adminApi.getRoadmaps(
          {
            search: urlSearch || undefined,
            occupation_id:
              urlOccupationId !== 'all' ? urlOccupationId : undefined,
            status: urlStatus !== 'all' ? urlStatus : undefined,
            page: urlPage,
            per_page: 20,
          },
          controller.signal,
        ),
        adminApi.getOccupations({ per_page: 100 }, controller.signal),
      ])

      if (controller.signal.aborted) return

      if (occRes.status === 'fulfilled' && Array.isArray(occRes.value.data)) {
        setOccupations(occRes.value.data)
      }

      if (rmRes.status === 'rejected') {
        setLoadError(normalizeUnknownError(rmRes.reason))
        setLoadStatus('error')
        return
      }

      setRoadmaps(Array.isArray(rmRes.value.data) ? rmRes.value.data : [])
      setMeta(
        typeof rmRes.value.meta?.total === 'number' ? rmRes.value.meta : null,
      )
      setLoadStatus('ready')
    }

    void load()

    return () => {
      controller.abort()
    }
  }, [reloadTick, urlOccupationId, urlPage, urlSearch, urlStatus])

  const occupationNameById = useMemo(() => {
    const map = new Map<string, string>()
    for (const o of occupations) {
      map.set(String(o.id), o.name)
    }
    return map
  }, [occupations])

  const occupationSelectOptions: SelectOption[] = useMemo(
    () =>
      occupations.map((o) => ({
        value: String(o.id),
        label: o.code ? `${o.code} — ${o.name}` : o.name,
      })),
    [occupations],
  )

  const occupationFilterOptions: SelectOption[] = useMemo(
    () => [
      { value: 'all', label: 'Semua profesi' },
      ...occupationSelectOptions,
    ],
    [occupationSelectOptions],
  )

  const resolveOccupationName = (row: AdminRoadmapDto) =>
    row.occupation_name ??
    row.occupation?.name ??
    occupationNameById.get(String(row.occupation_id)) ??
    `Profesi #${row.occupation_id}`

  const resolveStageCountLabel = (row: AdminRoadmapDto) => {
    if (typeof row.stages_count === 'number') {
      return `${row.stages_count}`
    }
    if (Array.isArray(row.stages)) {
      return `${row.stages.length}`
    }
    return 'Belum tersedia'
  }

  const updateUrlParams = (patch: {
    search?: string
    occupation_id?: string
    status?: string
    page?: number
  }) => {
    const next = new URLSearchParams(searchParams)
    const nextSearch = patch.search !== undefined ? patch.search : urlSearch
    const nextOcc =
      patch.occupation_id !== undefined ? patch.occupation_id : urlOccupationId
    const nextStatus = patch.status !== undefined ? patch.status : urlStatus
    const nextPage = patch.page !== undefined ? patch.page : 1

    if (nextSearch.trim()) next.set('search', nextSearch.trim())
    else next.delete('search')

    if (nextOcc && nextOcc !== 'all') next.set('occupation_id', nextOcc)
    else next.delete('occupation_id')

    if (nextStatus && nextStatus !== 'all') next.set('status', nextStatus)
    else next.delete('status')

    if (nextPage > 1) next.set('page', String(nextPage))
    else next.delete('page')

    setSearchParams(next)
  }

  const handleOpenCreate = () => {
    setDraft(createEmptyDraft())
    setFieldErrors({})
    setFormServerErrors([])
    setFormOpen(true)
  }

  const handleOpenEdit = (item: AdminRoadmapDto) => {
    setDraft({
      id: item.id,
      occupation_id: item.occupation_id ? String(item.occupation_id) : '',
      title: item.title ?? '',
      description: item.description ?? '',
      version: item.version ?? '',
      source_name: item.source_name ?? '',
      publication_status: normalizePublicationStatus(item.publication_status),
    })
    setFieldErrors({})
    setFormServerErrors([])
    setFormOpen(true)
  }

  const handleSubmitForm = async () => {
    const errs: Record<string, string> = {}
    if (!draft.occupation_id.trim()) {
      errs.occupation_id = 'Profesi target wajib dipilih.'
    }
    if (!draft.title.trim()) {
      errs.title = 'Judul roadmap wajib diisi.'
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      return
    }

    setFieldErrors({})
    setFormServerErrors([])
    setIsSaving(true)

    const payload: AdminRoadmapFormPayload = {
      occupation_id: draft.occupation_id.trim(),
      title: draft.title.trim(),
      description: draft.description.trim() || null,
      version: draft.version.trim() || null,
      source_name: draft.source_name.trim() || null,
      publication_status: draft.id ? draft.publication_status : 'Draft',
    }

    try {
      const response = draft.id
        ? await adminApi.updateRoadmap(draft.id, payload)
        : await adminApi.createRoadmap(payload)

      setFormOpen(false)
      setNotice({
        tone: 'success',
        title: draft.id
          ? `Roadmap "${draft.title.trim()}" berhasil diperbarui.`
          : `Roadmap "${draft.title.trim()}" berhasil dibuat sebagai Draft.`,
        description:
          response.message ||
          'Tahapan roadmap dapat disusun dan diurutkan pada Form Roadmap (A11).',
      })
      setReloadTick((t) => t + 1)
    } catch (err) {
      const apiErr = normalizeUnknownError(err)
      const nextFieldErrors: Record<string, string> = {}
      const collected: string[] = []
      for (const [key, messages] of Object.entries(apiErr.errors)) {
        if (messages[0]) {
          nextFieldErrors[key] = messages[0]
        }
        for (const msg of messages) {
          collected.push(msg)
        }
      }
      if (Object.keys(nextFieldErrors).length > 0) {
        setFieldErrors(nextFieldErrors)
      }
      if (collected.length === 0) {
        collected.push(
          apiErr.request_id
            ? `${apiErr.message} (ID Referensi: ${apiErr.request_id})`
            : apiErr.message,
        )
      }
      setFormServerErrors(collected)
    } finally {
      setIsSaving(false)
    }
  }

  const handleConfirmStatusChange = async () => {
    if (!statusTarget) return
    setIsUpdatingStatus(true)
    setNotice(null)

    try {
      await adminApi.updateRoadmap(statusTarget.item.id, {
        occupation_id: statusTarget.item.occupation_id,
        title: statusTarget.item.title,
        publication_status: statusTarget.nextStatus,
      })

      setNotice({
        tone: 'success',
        title:
          statusTarget.nextStatus === 'Archived'
            ? `Roadmap "${statusTarget.item.title}" diarsipkan.`
            : `Roadmap "${statusTarget.item.title}" dipulihkan ke Draft.`,
      })
      setStatusTarget(null)
      setReloadTick((t) => t + 1)
    } catch (err) {
      const apiErr = normalizeUnknownError(err)
      setStatusTarget(null)
      setNotice({
        tone: 'warning',
        title: 'Status roadmap belum dapat diperbarui.',
        description: apiErr.request_id
          ? `${apiErr.message} (ID Referensi: ${apiErr.request_id})`
          : apiErr.message,
      })
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  if (loadStatus === 'error' && loadError) {
    if (loadError.kind === 'forbidden') {
      return (
        <ForbiddenState
          backTo={ROUTES.ADMIN_HOME}
          backLabel="Kembali ke Dashboard Admin"
        />
      )
    }

    return (
      <ErrorState
        title="Daftar roadmap belum dapat dimuat"
        message={loadError.message}
        requestId={loadError.request_id}
        onRetry={() => setReloadTick((t) => t + 1)}
      />
    )
  }

  const hasActiveFilters =
    Boolean(urlSearch.trim()) ||
    urlStatus !== 'all' ||
    urlOccupationId !== 'all'

  const columns: DataColumn<AdminRoadmapDto>[] = [
    {
      key: 'roadmap',
      header: 'Roadmap',
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-navy">{row.title}</p>
          {row.description && (
            <p className="max-w-md text-xs text-text-muted line-clamp-2">
              {row.description}
            </p>
          )}
          {row.source_name && (
            <p className="text-[11px] text-text-muted">
              Sumber: {row.source_name}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'profession',
      header: 'Profesi',
      cell: (row) => (
        <span className="text-sm font-medium text-navy">
          {resolveOccupationName(row)}
        </span>
      ),
    },
    {
      key: 'version',
      header: 'Versi',
      cell: (row) => (
        <span className="font-mono text-xs text-text">
          {row.version?.trim() || 'Belum tersedia'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => (
        <StatusLabel
          status={normalizePublicationStatus(row.publication_status)}
        />
      ),
    },
    {
      key: 'stages_count',
      header: 'Jumlah tahap',
      cell: (row) => (
        <span className="text-sm font-medium text-navy">
          {resolveStageCountLabel(row)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: (row) => {
        const normalized = normalizePublicationStatus(row.publication_status)
        return (
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <Button asChild variant="secondary" size="sm">
              <Link to={buildPath.adminRoadmapEdit(row.id)}>
                <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
                Atur Tahap
              </Link>
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-label={`Ubah roadmap ${row.title}`}
              onClick={() => handleOpenEdit(row)}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Ubah
            </Button>
            {normalized === 'Archived' ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Pulihkan roadmap ${row.title}`}
                onClick={() =>
                  setStatusTarget({ item: row, nextStatus: 'Draft' })
                }
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Pulihkan
              </Button>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-danger hover:bg-danger-bg hover:text-danger"
                aria-label={`Arsipkan roadmap ${row.title}`}
                onClick={() =>
                  setStatusTarget({ item: row, nextStatus: 'Archived' })
                }
              >
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                Arsipkan
              </Button>
            )}
          </div>
        )
      },
    },
  ]

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: 'easeOut' }}
      className="space-y-6"
    >
      {/* Header matching Figma Page 159 */}
      <div className="space-y-3">
        <Breadcrumb
          items={[
            { label: 'Dashboard Admin', to: ROUTES.ADMIN_HOME },
            { label: 'Master Data', to: ROUTES.ADMIN_ROADMAPS },
            { label: 'Roadmap' },
          ]}
        />

        <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <MapIcon
                className="h-4 w-4 text-teal-strong"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-strong">
                A10 · Template Roadmap Referensi
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Roadmap
            </h1>
            <p className="text-sm text-text-muted">
              Template roadmap per profesi. Pengguna hanya mengubah status tahap, bukan isinya.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.ADMIN_ROADMAP_NEW}>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                Form Tahap (A11)
              </Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.ADMIN_REVIEW}>
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                Antrean Review
              </Link>
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleOpenCreate}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Buat Roadmap
            </Button>
          </div>
        </div>
      </div>

      {notice && (
        <NoticeBanner
          tone={notice.tone}
          title={notice.title}
          description={notice.description}
        />
      )}

      {/* Compact Filter Card (no decorative KPI statistics per DOC-02 §804) */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Cari & Filter Template Roadmap</CardTitle>
          <CardDescription>
            Temukan template roadmap referensi berdasarkan judul, profesi target, atau status publikasi.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              updateUrlParams({ search: searchInput, page: 1 })
            }}
            className="grid gap-3 md:grid-cols-[1fr_220px_180px_auto]"
          >
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-muted"
                aria-hidden="true"
              />
              <Input
                aria-label="Cari roadmap atau profesi"
                placeholder="Cari roadmap atau profesi"
                value={searchInput}
                onChange={(e) =>
                  setDraftSearch({
                    syncedFor: urlSearch,
                    value: e.target.value,
                  })
                }
                className="pr-9 pl-10"
              />
              {searchInput.length > 0 && (
                <button
                  type="button"
                  aria-label="Bersihkan kata kunci pencarian"
                  onClick={() => {
                    setDraftSearch({ syncedFor: '', value: '' })
                    updateUrlParams({ search: '', page: 1 })
                  }}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-text-muted hover:bg-surface-muted hover:text-navy"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <Select
              ariaLabel="Filter profesi"
              value={urlOccupationId}
              onValueChange={(val) =>
                updateUrlParams({ occupation_id: val, page: 1 })
              }
              options={occupationFilterOptions}
            />

            <Select
              ariaLabel="Filter status"
              value={urlStatus}
              onValueChange={(val) => updateUrlParams({ status: val, page: 1 })}
              options={STATUS_FILTER_OPTIONS}
            />

            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" variant="secondary">
                Terapkan
              </Button>
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setDraftSearch({ syncedFor: '', value: '' })
                    setSearchParams(new URLSearchParams())
                  }}
                >
                  Reset
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Main Compact Table */}
      <Card>
        <CardContent className="pt-6">
          {loadStatus === 'loading' ? (
            <LoadingState
              variant="table"
              title="Memuat daftar template roadmap..."
            />
          ) : roadmaps.length === 0 ? (
            <EmptyState
              title={
                hasActiveFilters
                  ? 'Tidak ada template roadmap yang cocok'
                  : 'Belum ada template roadmap'
              }
              description={
                hasActiveFilters
                  ? 'Ubah kata kunci pencarian, profesi target, atau filter status untuk melihat template lainnya.'
                  : 'Buat template roadmap referensi pertama untuk profesi terkait; tahapan detailnya disusun pada Form Roadmap (A11).'
              }
              actionLabel={hasActiveFilters ? 'Reset Filter' : 'Buat Roadmap'}
              onAction={
                hasActiveFilters
                  ? () => {
                      setDraftSearch({ syncedFor: '', value: '' })
                      setSearchParams(new URLSearchParams())
                    }
                  : handleOpenCreate
              }
            />
          ) : (
            <div className="space-y-4">
              <ResponsiveDataTable
                data={roadmaps}
                columns={columns}
                getRowKey={(row) => String(row.id)}
                caption="Daftar template roadmap referensi per profesi"
              />

              {meta && (
                <Pagination
                  currentPage={meta.current_page}
                  lastPage={meta.last_page}
                  total={meta.total}
                  perPage={meta.per_page}
                  itemLabel="roadmap"
                  onPageChange={(page) => updateUrlParams({ page })}
                />
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Metadata Dialog */}
      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!isSaving) setFormOpen(open)
        }}
        title={
          draft.id ? 'Ubah Metadata Roadmap' : 'Buat Template Roadmap'
        }
        description="Atur identitas template roadmap referensi per profesi. Penyusunan urutan tahap dilakukan di Form Roadmap (A11)."
        maxWidthClassName="max-w-lg"
        footer={
          <>
            {draft.id && (
              <Button asChild variant="secondary" className="mr-auto">
                <Link to={buildPath.adminRoadmapEdit(draft.id)}>
                  Atur Tahap (A11)
                </Link>
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
              disabled={isSaving}
              onClick={() => setFormOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              form="admin-roadmap-form"
              variant="primary"
              isLoading={isSaving}
              loadingText="Menyimpan..."
            >
              {draft.id ? 'Simpan Perubahan' : 'Buat Roadmap'}
            </Button>
          </>
        }
      >
        <form
          id="admin-roadmap-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void handleSubmitForm()
          }}
          className="max-h-[70vh] space-y-4 overflow-y-auto pr-1"
        >
          <ValidationSummary
            title="Roadmap belum dapat disimpan:"
            errors={formServerErrors}
          />

          <FormField
            id="rm-occupation"
            label="Profesi Target"
            required
            error={fieldErrors.occupation_id}
          >
            <Select
              id="rm-occupation"
              value={draft.occupation_id}
              onValueChange={(val) => {
                setFieldErrors((p) => ({ ...p, occupation_id: '' }))
                setDraft((p) => ({ ...p, occupation_id: val }))
              }}
              options={occupationSelectOptions}
              placeholder="Pilih profesi target..."
              error={Boolean(fieldErrors.occupation_id)}
            />
          </FormField>

          <FormField
            id="rm-title"
            label="Nama Roadmap"
            required
            error={fieldErrors.title}
          >
            <Input
              id="rm-title"
              value={draft.title}
              onChange={(e) => {
                setFieldErrors((p) => ({ ...p, title: '' }))
                setDraft((p) => ({ ...p, title: e.target.value }))
              }}
              placeholder="Contoh: Roadmap Perawat Klinis"
              error={Boolean(fieldErrors.title)}
            />
          </FormField>

          <FormField
            id="rm-description"
            label="Deskripsi"
            optional
            error={fieldErrors.description}
          >
            <Textarea
              id="rm-description"
              rows={3}
              value={draft.description}
              onChange={(e) =>
                setDraft((p) => ({ ...p, description: e.target.value }))
              }
              placeholder="Ringkasan alur belajar dari dasar hingga praktik terapan."
              error={Boolean(fieldErrors.description)}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="rm-version"
              label="Versi"
              optional
              error={fieldErrors.version}
            >
              <Input
                id="rm-version"
                value={draft.version}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, version: e.target.value }))
                }
                placeholder="Contoh: v1.0"
                error={Boolean(fieldErrors.version)}
              />
            </FormField>

            <FormField
              id="rm-source"
              label="Sumber Referensi"
              optional
              error={fieldErrors.source_name}
            >
              <Input
                id="rm-source"
                value={draft.source_name}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, source_name: e.target.value }))
                }
                placeholder="Contoh: Kurikulum Nasional"
                error={Boolean(fieldErrors.source_name)}
              />
            </FormField>
          </div>

          {draft.id && (
            <FormField
              id="rm-status"
              label="Status Publikasi"
              helperText="Roadmap tanpa tahap ditolak server bila langsung dipublikasikan."
              error={fieldErrors.publication_status}
            >
              <Select
                id="rm-status"
                value={draft.publication_status}
                onValueChange={(val) =>
                  setDraft((p) => ({
                    ...p,
                    publication_status: val as PublicationStatus,
                  }))
                }
                options={STATUS_FORM_OPTIONS}
                error={Boolean(fieldErrors.publication_status)}
              />
            </FormField>
          )}
        </form>
      </Dialog>

      {/* Archive / Restore Confirmation */}
      <ConfirmDialog
        open={statusTarget !== null}
        onOpenChange={(open) => {
          if (!open) setStatusTarget(null)
        }}
        title={
          statusTarget?.nextStatus === 'Archived'
            ? 'Arsipkan Template Roadmap?'
            : 'Pulihkan Template Roadmap?'
        }
        description={
          statusTarget
            ? statusTarget.nextStatus === 'Archived'
              ? `Roadmap "${statusTarget.item.title}" akan diarsipkan agar tidak dipakai untuk adopsi baru tanpa menghapus progres pengguna lama.`
              : `Roadmap "${statusTarget.item.title}" akan dipulihkan ke status Draft untuk peninjauan ulang.`
            : ''
        }
        confirmLabel={
          statusTarget?.nextStatus === 'Archived'
            ? 'Ya, Arsipkan'
            : 'Ya, Pulihkan'
        }
        cancelLabel="Batal"
        tone={statusTarget?.nextStatus === 'Archived' ? 'danger' : 'primary'}
        isSubmitting={isUpdatingStatus}
        onConfirm={handleConfirmStatusChange}
      />
    </motion.div>
  )
}

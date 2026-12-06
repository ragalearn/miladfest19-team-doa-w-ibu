import { motion, useReducedMotion } from 'motion/react'
import {
  Archive,
  Briefcase,
  Building2,
  ClipboardCheck,
  GitMerge,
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
import { ROUTES } from '@/config/routes'
import type { OpaqueId, PaginationMeta } from '@/types/api'
import type { PublicationStatus } from '@/types/taxonomy'
import type { IndustryDto, WorkplaceTypeDto } from '@/types/workplace'

type EntityKind = 'industry' | 'workplace'

interface FormDraft {
  entityKind: EntityKind
  id: OpaqueId | null
  industry_id: string
  code: string
  name: string
  description: string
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

function createEmptyDraft(kind: EntityKind = 'industry'): FormDraft {
  return {
    entityKind: kind,
    id: null,
    industry_id: '',
    code: '',
    name: '',
    description: '',
    publication_status: 'Draft',
  }
}

/**
 * A08 — Industry and Workplace Type Management (/admin/industri-tempat-kerja).
 * Side-by-side master lists for Industries and Workplace Types against DOC-04 §11.2.
 * Context data only (non-recruitment).
 */
export function AdminIndustriesWorkplacesPage() {
  const prefersReducedMotion = useReducedMotion()
  const [searchParams, setSearchParams] = useSearchParams()

  const urlSearch = searchParams.get('search') ?? ''
  const urlStatus = searchParams.get('status') ?? 'all'
  const urlIndustryId = searchParams.get('industry_id') ?? 'all'
  const urlIndustryPage = Math.max(
    1,
    Number.parseInt(searchParams.get('ind_page') ?? '1', 10) || 1,
  )
  const urlWorkplacePage = Math.max(
    1,
    Number.parseInt(searchParams.get('wp_page') ?? '1', 10) || 1,
  )

  const [draftSearch, setDraftSearch] = useState({
    syncedFor: urlSearch,
    value: urlSearch,
  })
  const searchInput =
    draftSearch.syncedFor === urlSearch ? draftSearch.value : urlSearch

  const [industries, setIndustries] = useState<IndustryDto[]>([])
  const [industryOptionsPool, setIndustryOptionsPool] = useState<IndustryDto[]>(
    [],
  )
  const [industryMeta, setIndustryMeta] = useState<PaginationMeta | null>(null)

  const [workplaces, setWorkplaces] = useState<WorkplaceTypeDto[]>([])
  const [workplaceMeta, setWorkplaceMeta] = useState<PaginationMeta | null>(
    null,
  )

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

  // Modal Form state
  const [formOpen, setFormOpen] = useState(false)
  const [draft, setDraft] = useState<FormDraft>(() =>
    createEmptyDraft('industry'),
  )
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formServerErrors, setFormServerErrors] = useState<string[]>([])
  const [isSaving, setIsSaving] = useState(false)

  // Archive / Restore state
  const [archiveTarget, setArchiveTarget] = useState<{
    entityKind: EntityKind
    id: OpaqueId
    name: string
    nextStatus: 'Archived' | 'Draft'
  } | null>(null)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      setLoadStatus('loading')
      setLoadError(null)

      const sharedFilter = {
        search: urlSearch || undefined,
        status: urlStatus !== 'all' ? urlStatus : undefined,
      }

      const [indRes, wpRes, poolRes] = await Promise.allSettled([
        adminApi.getIndustries(
          { ...sharedFilter, page: urlIndustryPage, per_page: 20 },
          controller.signal,
        ),
        adminApi.getWorkplaceTypes(
          {
            ...sharedFilter,
            industry_id: urlIndustryId !== 'all' ? urlIndustryId : undefined,
            page: urlWorkplacePage,
            per_page: 20,
          },
          controller.signal,
        ),
        adminApi.getIndustries({ per_page: 100 }, controller.signal),
      ])

      if (controller.signal.aborted) return

      if (indRes.status === 'rejected' && wpRes.status === 'rejected') {
        setLoadError(normalizeUnknownError(indRes.reason))
        setLoadStatus('error')
        return
      }

      if (indRes.status === 'rejected') {
        setLoadError(normalizeUnknownError(indRes.reason))
        setLoadStatus('error')
        return
      }
      if (wpRes.status === 'rejected') {
        setLoadError(normalizeUnknownError(wpRes.reason))
        setLoadStatus('error')
        return
      }

      const indList = Array.isArray(indRes.value.data) ? indRes.value.data : []
      const wpList = Array.isArray(wpRes.value.data) ? wpRes.value.data : []
      const poolList =
        poolRes.status === 'fulfilled' && Array.isArray(poolRes.value.data)
          ? poolRes.value.data
          : indList

      setIndustries(indList)
      setIndustryMeta(
        typeof indRes.value.meta?.total === 'number' ? indRes.value.meta : null,
      )
      setWorkplaces(wpList)
      setWorkplaceMeta(
        typeof wpRes.value.meta?.total === 'number' ? wpRes.value.meta : null,
      )
      setIndustryOptionsPool(poolList)
      setLoadStatus('ready')
    }

    void load()

    return () => {
      controller.abort()
    }
  }, [reloadTick, urlIndustryId, urlIndustryPage, urlSearch, urlStatus, urlWorkplacePage])

  const industryLookup = useMemo(() => {
    const map = new Map<string, string>()
    for (const item of industryOptionsPool) {
      map.set(String(item.id), item.name)
    }
    for (const item of industries) {
      if (!map.has(String(item.id))) {
        map.set(String(item.id), item.name)
      }
    }
    return map
  }, [industries, industryOptionsPool])

  const industryFilterOptions: SelectOption[] = useMemo(
    () => [
      { value: 'all', label: 'Semua industri' },
      ...industryOptionsPool.map((item) => ({
        value: String(item.id),
        label: item.code ? `${item.code} — ${item.name}` : item.name,
      })),
    ],
    [industryOptionsPool],
  )

  const industrySelectOptions: SelectOption[] = useMemo(
    () =>
      industryOptionsPool.map((item) => ({
        value: String(item.id),
        label: item.code ? `${item.code} — ${item.name}` : item.name,
      })),
    [industryOptionsPool],
  )

  const updateUrlParams = (patch: {
    search?: string
    status?: string
    industry_id?: string
    ind_page?: number
    wp_page?: number
  }) => {
    const next = new URLSearchParams(searchParams)
    const nextSearch = patch.search !== undefined ? patch.search : urlSearch
    const nextStatus = patch.status !== undefined ? patch.status : urlStatus
    const nextIndId =
      patch.industry_id !== undefined ? patch.industry_id : urlIndustryId
    const nextIndPage = patch.ind_page ?? 1
    const nextWpPage = patch.wp_page ?? 1

    if (nextSearch.trim()) next.set('search', nextSearch.trim())
    else next.delete('search')

    if (nextStatus && nextStatus !== 'all') next.set('status', nextStatus)
    else next.delete('status')

    if (nextIndId && nextIndId !== 'all') next.set('industry_id', nextIndId)
    else next.delete('industry_id')

    if (nextIndPage > 1) next.set('ind_page', String(nextIndPage))
    else next.delete('ind_page')

    if (nextWpPage > 1) next.set('wp_page', String(nextWpPage))
    else next.delete('wp_page')

    setSearchParams(next)
  }

  const openCreateDialog = (kind: EntityKind = 'industry') => {
    setDraft(createEmptyDraft(kind))
    setFieldErrors({})
    setFormServerErrors([])
    setFormOpen(true)
  }

  const openEditIndustry = (item: IndustryDto) => {
    setDraft({
      entityKind: 'industry',
      id: item.id,
      industry_id: '',
      code: item.code ?? '',
      name: item.name ?? '',
      description: item.description ?? '',
      publication_status: normalizePublicationStatus(item.publication_status),
    })
    setFieldErrors({})
    setFormServerErrors([])
    setFormOpen(true)
  }

  const openEditWorkplace = (item: WorkplaceTypeDto) => {
    setDraft({
      entityKind: 'workplace',
      id: item.id,
      industry_id: item.industry_id ? String(item.industry_id) : '',
      code: item.code ?? '',
      name: item.name ?? '',
      description: item.description ?? '',
      publication_status: normalizePublicationStatus(item.publication_status),
    })
    setFieldErrors({})
    setFormServerErrors([])
    setFormOpen(true)
  }

  const handleSubmitForm = async () => {
    const errs: Record<string, string> = {}
    if (!draft.code.trim()) {
      errs.code = 'Kode wajib diisi.'
    }
    if (!draft.name.trim()) {
      errs.name =
        draft.entityKind === 'industry'
          ? 'Nama industri wajib diisi.'
          : 'Nama jenis tempat kerja wajib diisi.'
    }
    if (draft.entityKind === 'workplace' && !draft.industry_id.trim()) {
      errs.industry_id = 'Industri induk wajib dipilih.'
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      return
    }

    setFieldErrors({})
    setFormServerErrors([])
    setIsSaving(true)

    try {
      if (draft.entityKind === 'industry') {
        const payload = {
          code: draft.code.trim(),
          name: draft.name.trim(),
          description: draft.description.trim() || null,
          publication_status: draft.id ? draft.publication_status : 'Draft',
        } as const
        const res = draft.id
          ? await adminApi.updateIndustry(draft.id, payload)
          : await adminApi.createIndustry(payload)

        setFormOpen(false)
        setNotice({
          tone: 'success',
          title: draft.id
            ? `Industri "${draft.name.trim()}" berhasil diperbarui.`
            : `Industri "${draft.name.trim()}" berhasil ditambahkan.`,
          description: res.message || undefined,
        })
      } else {
        const payload = {
          industry_id: draft.industry_id.trim(),
          code: draft.code.trim(),
          name: draft.name.trim(),
          description: draft.description.trim() || null,
          publication_status: draft.id ? draft.publication_status : 'Draft',
        } as const
        const res = draft.id
          ? await adminApi.updateWorkplaceType(draft.id, payload)
          : await adminApi.createWorkplaceType(payload)

        setFormOpen(false)
        setNotice({
          tone: 'success',
          title: draft.id
            ? `Jenis tempat kerja "${draft.name.trim()}" berhasil diperbarui.`
            : `Jenis tempat kerja "${draft.name.trim()}" berhasil ditambahkan.`,
          description: res.message || undefined,
        })
      }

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
    if (!archiveTarget) return
    setIsUpdatingStatus(true)
    setNotice(null)

    try {
      if (archiveTarget.entityKind === 'industry') {
        await adminApi.updateIndustry(archiveTarget.id, {
          publication_status: archiveTarget.nextStatus,
        })
      } else {
        await adminApi.updateWorkplaceType(archiveTarget.id, {
          publication_status: archiveTarget.nextStatus,
        })
      }

      setNotice({
        tone: 'success',
        title:
          archiveTarget.nextStatus === 'Archived'
            ? `"${archiveTarget.name}" diarsipkan.`
            : `"${archiveTarget.name}" dipulihkan ke Draft.`,
      })
      setArchiveTarget(null)
      setReloadTick((t) => t + 1)
    } catch (err) {
      const apiErr = normalizeUnknownError(err)
      setArchiveTarget(null)
      setNotice({
        tone: 'warning',
        title: 'Status data belum dapat diperbarui.',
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
        title="Data industri dan tempat kerja belum dapat dimuat"
        message={loadError.message}
        requestId={loadError.request_id}
        onRetry={() => setReloadTick((t) => t + 1)}
      />
    )
  }

  const hasActiveFilters =
    Boolean(urlSearch.trim()) || urlStatus !== 'all' || urlIndustryId !== 'all'

  const industryColumns: DataColumn<IndustryDto>[] = [
    {
      key: 'code',
      header: 'Kode',
      cell: (row) => (
        <span className="font-mono text-xs font-medium text-navy">
          {row.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Nama',
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="font-medium text-navy">{row.name}</p>
          {row.description && (
            <p className="text-xs text-text-muted line-clamp-2">
              {row.description}
            </p>
          )}
        </div>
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
      key: 'actions',
      header: 'Aksi',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: (row) => {
        const normalized = normalizePublicationStatus(row.publication_status)
        return (
          <div className="flex flex-wrap items-center justify-end gap-1">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-label={`Ubah industri ${row.name}`}
              onClick={() => openEditIndustry(row)}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Ubah
            </Button>
            {normalized === 'Archived' ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Pulihkan industri ${row.name}`}
                onClick={() =>
                  setArchiveTarget({
                    entityKind: 'industry',
                    id: row.id,
                    name: row.name,
                    nextStatus: 'Draft',
                  })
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
                aria-label={`Arsipkan industri ${row.name}`}
                onClick={() =>
                  setArchiveTarget({
                    entityKind: 'industry',
                    id: row.id,
                    name: row.name,
                    nextStatus: 'Archived',
                  })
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

  const workplaceColumns: DataColumn<WorkplaceTypeDto>[] = [
    {
      key: 'name',
      header: 'Nama',
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="font-medium text-navy">{row.name}</p>
          {row.code && (
            <span className="inline-block rounded border border-border bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-text-muted">
              {row.code}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'environment',
      header: 'Lingkungan',
      cell: (row) => {
        const indName =
          row.industry?.name ??
          row.industry_name ??
          industryLookup.get(String(row.industry_id)) ??
          null
        return (
          <div className="space-y-0.5 text-xs">
            <p className="font-medium text-navy">
              {indName || 'Belum tersedia'}
            </p>
            {row.description && (
              <p className="text-text-muted line-clamp-2">{row.description}</p>
            )}
          </div>
        )
      },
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
      key: 'actions',
      header: 'Aksi',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: (row) => {
        const normalized = normalizePublicationStatus(row.publication_status)
        return (
          <div className="flex flex-wrap items-center justify-end gap-1">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-label={`Ubah tempat kerja ${row.name}`}
              onClick={() => openEditWorkplace(row)}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Ubah
            </Button>
            {normalized === 'Archived' ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Pulihkan tempat kerja ${row.name}`}
                onClick={() =>
                  setArchiveTarget({
                    entityKind: 'workplace',
                    id: row.id,
                    name: row.name,
                    nextStatus: 'Draft',
                  })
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
                aria-label={`Arsipkan tempat kerja ${row.name}`}
                onClick={() =>
                  setArchiveTarget({
                    entityKind: 'workplace',
                    id: row.id,
                    name: row.name,
                    nextStatus: 'Archived',
                  })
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
      {/* Header */}
      <div className="space-y-3">
        <Breadcrumb
          items={[
            { label: 'Dashboard Admin', to: ROUTES.ADMIN_HOME },
            { label: 'Master Data', to: ROUTES.ADMIN_INDUSTRY_WORKPLACE },
            { label: 'Industri dan Tempat Kerja' },
          ]}
        />

        <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Building2
                className="h-4 w-4 text-teal-strong"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-strong">
                A08 · Master Data Lingkungan Kerja
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Industri dan tempat kerja
            </h1>
            <p className="text-sm text-text-muted">
              Informasi lingkungan kerja, bukan lowongan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.ADMIN_WORKPLACE_MAPPING}>
                <GitMerge className="h-4 w-4" aria-hidden="true" />
                Pemetaan Tempat Kerja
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
              onClick={() => openCreateDialog('industry')}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah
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

      {/* Search & Filters */}
      <Card>
        <CardContent className="pt-5">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              updateUrlParams({ search: searchInput, ind_page: 1, wp_page: 1 })
            }}
            className="grid gap-3 md:grid-cols-[1fr_200px_170px_auto]"
          >
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-muted"
                aria-hidden="true"
              />
              <Input
                aria-label="Cari kode atau nama industri dan tempat kerja"
                placeholder="Cari kode atau nama..."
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
                    updateUrlParams({ search: '', ind_page: 1, wp_page: 1 })
                  }}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-text-muted hover:bg-surface-muted hover:text-navy"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <Select
              ariaLabel="Filter industri induk"
              value={urlIndustryId}
              onValueChange={(val) =>
                updateUrlParams({ industry_id: val, wp_page: 1 })
              }
              options={industryFilterOptions}
            />

            <Select
              ariaLabel="Filter status"
              value={urlStatus}
              onValueChange={(val) =>
                updateUrlParams({ status: val, ind_page: 1, wp_page: 1 })
              }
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

      {/* Side-by-side panels matching Figma Page 157 */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Panel 1: Industri */}
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Building2 className="h-4 w-4 text-teal-strong" aria-hidden="true" />
                Industri
              </CardTitle>
              <CardDescription>
                Klasifikasi sektor industri dengan kode dan nama unik.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => openCreateDialog('industry')}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Tambah Industri
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {loadStatus === 'loading' ? (
              <LoadingState variant="table" title="Memuat master industri..." />
            ) : industries.length === 0 ? (
              <EmptyState
                title={
                  hasActiveFilters
                    ? 'Tidak ada industri yang cocok'
                    : 'Belum ada data industri'
                }
                description={
                  hasActiveFilters
                    ? 'Ubah pencarian atau filter status untuk melihat daftar industri lainnya.'
                    : 'Tambahkan master industri pertama untuk mengelompokkan jenis tempat kerja.'
                }
                actionLabel={hasActiveFilters ? 'Reset Filter' : 'Tambah Industri'}
                onAction={
                  hasActiveFilters
                    ? () => {
                        setDraftSearch({ syncedFor: '', value: '' })
                        setSearchParams(new URLSearchParams())
                      }
                    : () => openCreateDialog('industry')
                }
              />
            ) : (
              <>
                <ResponsiveDataTable
                  data={industries}
                  columns={industryColumns}
                  getRowKey={(row) => String(row.id)}
                  caption="Daftar master industri"
                />
                {industryMeta && (
                  <Pagination
                    currentPage={industryMeta.current_page}
                    lastPage={industryMeta.last_page}
                    total={industryMeta.total}
                    perPage={industryMeta.per_page}
                    itemLabel="industri"
                    onPageChange={(page) =>
                      updateUrlParams({ ind_page: page, wp_page: urlWorkplacePage })
                    }
                  />
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Panel 2: Jenis tempat kerja */}
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Briefcase className="h-4 w-4 text-teal-strong" aria-hidden="true" />
                Jenis tempat kerja
              </CardTitle>
              <CardDescription>
                Jenis organisasi atau lingkungan kerja yang terhubung ke industri induk.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => openCreateDialog('workplace')}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Tambah Tempat Kerja
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {loadStatus === 'loading' ? (
              <LoadingState
                variant="table"
                title="Memuat jenis tempat kerja..."
              />
            ) : workplaces.length === 0 ? (
              <EmptyState
                title={
                  hasActiveFilters
                    ? 'Tidak ada jenis tempat kerja yang cocok'
                    : 'Belum ada jenis tempat kerja'
                }
                description={
                  hasActiveFilters
                    ? 'Ubah pencarian, filter industri, atau status untuk melihat data lain.'
                    : 'Tambahkan jenis lingkungan kerja dan hubungkan ke industri induk.'
                }
                actionLabel={
                  hasActiveFilters ? 'Reset Filter' : 'Tambah Tempat Kerja'
                }
                onAction={
                  hasActiveFilters
                    ? () => {
                        setDraftSearch({ syncedFor: '', value: '' })
                        setSearchParams(new URLSearchParams())
                      }
                    : () => openCreateDialog('workplace')
                }
              />
            ) : (
              <>
                <ResponsiveDataTable
                  data={workplaces}
                  columns={workplaceColumns}
                  getRowKey={(row) => String(row.id)}
                  caption="Daftar jenis tempat kerja"
                />
                {workplaceMeta && (
                  <Pagination
                    currentPage={workplaceMeta.current_page}
                    lastPage={workplaceMeta.last_page}
                    total={workplaceMeta.total}
                    perPage={workplaceMeta.per_page}
                    itemLabel="jenis tempat kerja"
                    onPageChange={(page) =>
                      updateUrlParams({ wp_page: page, ind_page: urlIndustryPage })
                    }
                  />
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create / Edit Dialog */}
      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!isSaving) setFormOpen(open)
        }}
        title={
          draft.id
            ? draft.entityKind === 'industry'
              ? 'Ubah Industri'
              : 'Ubah Jenis Tempat Kerja'
            : draft.entityKind === 'industry'
              ? 'Tambah Industri'
              : 'Tambah Jenis Tempat Kerja'
        }
        description="Lengkapi informasi konteks industri atau lingkungan kerja tanpa data rekrutmen."
        footer={
          <>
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
              form="admin-industry-workplace-form"
              variant="primary"
              isLoading={isSaving}
              loadingText="Menyimpan..."
            >
              {draft.id ? 'Simpan Perubahan' : 'Simpan Data'}
            </Button>
          </>
        }
      >
        <form
          id="admin-industry-workplace-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void handleSubmitForm()
          }}
          className="max-h-[70vh] space-y-4 overflow-y-auto pr-1"
        >
          <ValidationSummary
            title="Penyimpanan data belum dapat diproses:"
            errors={formServerErrors}
          />

          {!draft.id && (
            <FormField id="iw-kind" label="Jenis Master Data" required>
              <Select
                id="iw-kind"
                value={draft.entityKind}
                onValueChange={(val) => {
                  setFieldErrors({})
                  setFormServerErrors([])
                  setDraft((p) => ({
                    ...p,
                    entityKind: val as EntityKind,
                  }))
                }}
                options={[
                  { value: 'industry', label: 'Industri' },
                  { value: 'workplace', label: 'Jenis Tempat Kerja' },
                ]}
              />
            </FormField>
          )}

          {draft.entityKind === 'workplace' && (
            <FormField
              id="iw-parent-industry"
              label="Industri Induk"
              required
              error={fieldErrors.industry_id}
            >
              <Select
                id="iw-parent-industry"
                value={draft.industry_id}
                onValueChange={(val) => {
                  setFieldErrors((p) => ({ ...p, industry_id: '' }))
                  setDraft((p) => ({ ...p, industry_id: val }))
                }}
                options={industrySelectOptions}
                placeholder="Pilih industri induk..."
                error={Boolean(fieldErrors.industry_id)}
              />
            </FormField>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="iw-code"
              label="Kode"
              required
              error={fieldErrors.code}
            >
              <Input
                id="iw-code"
                value={draft.code}
                onChange={(e) => {
                  setFieldErrors((p) => ({ ...p, code: '' }))
                  setDraft((p) => ({ ...p, code: e.target.value }))
                }}
                placeholder={
                  draft.entityKind === 'industry' ? 'Contoh: IN-01' : 'Contoh: WP-01'
                }
                error={Boolean(fieldErrors.code)}
              />
            </FormField>

            <FormField
              id="iw-name"
              label={
                draft.entityKind === 'industry'
                  ? 'Nama Industri'
                  : 'Nama Jenis Tempat Kerja'
              }
              required
              error={fieldErrors.name}
            >
              <Input
                id="iw-name"
                value={draft.name}
                onChange={(e) => {
                  setFieldErrors((p) => ({ ...p, name: '' }))
                  setDraft((p) => ({ ...p, name: e.target.value }))
                }}
                placeholder={
                  draft.entityKind === 'industry'
                    ? 'Contoh: Layanan kesehatan'
                    : 'Contoh: Rumah sakit'
                }
                error={Boolean(fieldErrors.name)}
              />
            </FormField>
          </div>

          <FormField
            id="iw-description"
            label="Deskripsi Lingkungan"
            optional
            error={fieldErrors.description}
          >
            <Textarea
              id="iw-description"
              rows={3}
              value={draft.description}
              onChange={(e) =>
                setDraft((p) => ({ ...p, description: e.target.value }))
              }
              placeholder="Contoh: Konteks aktivitas operasional atau pola kerja lingkungan."
              error={Boolean(fieldErrors.description)}
            />
          </FormField>

          {draft.id && (
            <FormField id="iw-status" label="Status Publikasi">
              <Select
                id="iw-status"
                value={draft.publication_status}
                onValueChange={(val) =>
                  setDraft((p) => ({
                    ...p,
                    publication_status: val as PublicationStatus,
                  }))
                }
                options={STATUS_FORM_OPTIONS}
              />
            </FormField>
          )}
        </form>
      </Dialog>

      {/* Archive / Restore Confirmation */}
      <ConfirmDialog
        open={archiveTarget !== null}
        onOpenChange={(open) => {
          if (!open) setArchiveTarget(null)
        }}
        title={
          archiveTarget?.nextStatus === 'Archived'
            ? 'Arsipkan Data Lingkungan Kerja?'
            : 'Pulihkan Data Lingkungan Kerja?'
        }
        description={
          archiveTarget
            ? archiveTarget.nextStatus === 'Archived'
              ? `"${archiveTarget.name}" akan diarsipkan untuk menjaga histori tanpa dihapus permanen.`
              : `"${archiveTarget.name}" akan dipulihkan ke status Draft.`
            : ''
        }
        confirmLabel={
          archiveTarget?.nextStatus === 'Archived'
            ? 'Ya, Arsipkan'
            : 'Ya, Pulihkan'
        }
        cancelLabel="Batal"
        tone={archiveTarget?.nextStatus === 'Archived' ? 'danger' : 'primary'}
        isSubmitting={isUpdatingStatus}
        onConfirm={handleConfirmStatusChange}
      />
    </motion.div>
  )
}

import { motion, useReducedMotion } from 'motion/react'
import {
  Briefcase,
  Building2,
  ClipboardCheck,
  GitMerge,
  Pencil,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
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
  Textarea,
  ValidationSummary,
  type DataColumn,
  type SelectOption,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import type { DataSourceDto } from '@/types/admin'
import type { OpaqueId, PaginationMeta } from '@/types/api'
import type { OccupationSummaryDto } from '@/types/occupation'
import type {
  AdminWorkplaceMappingPayload,
  OccupationWorkplaceMappingDto,
  WorkplaceTypeDto,
} from '@/types/workplace'

interface MappingDraft {
  id: OpaqueId | null
  occupation_id: string
  workplace_type_id: string
  source_id: string
  source_name: string
  relevance_reason: string
  activity_example: string
}

function createEmptyDraft(): MappingDraft {
  return {
    id: null,
    occupation_id: '',
    workplace_type_id: '',
    source_id: '',
    source_name: '',
    relevance_reason: '',
    activity_example: '',
  }
}

/**
 * A09 — Occupation–Workplace Mapping (/admin/pemetaan-tempat-kerja).
 * Manages many-to-many occupation <-> workplace_type mappings with server-authoritative
 * relevance_reason, activity_example, and source reference (DOC-04 §11.2).
 */
export function AdminWorkplaceMappingPage() {
  const prefersReducedMotion = useReducedMotion()
  const [searchParams, setSearchParams] = useSearchParams()
  const formRef = useRef<HTMLDivElement | null>(null)

  const urlSearch = searchParams.get('search') ?? ''
  const urlOccupationId = searchParams.get('occupation_id') ?? 'all'
  const urlWorkplaceId = searchParams.get('workplace_type_id') ?? 'all'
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

  const [mappings, setMappings] = useState<OccupationWorkplaceMappingDto[]>([])
  const [meta, setMeta] = useState<PaginationMeta | null>(null)
  const [occupations, setOccupations] = useState<OccupationSummaryDto[]>([])
  const [workplaceTypes, setWorkplaceTypes] = useState<WorkplaceTypeDto[]>([])
  const [dataSources, setDataSources] = useState<DataSourceDto[]>([])

  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  )
  const [loadError, setLoadError] = useState<ApiClientError | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  const [draft, setDraft] = useState<MappingDraft>(() => createEmptyDraft())
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formServerErrors, setFormServerErrors] = useState<string[]>([])
  const [isSaving, setIsSaving] = useState(false)

  const [notice, setNotice] = useState<{
    tone: 'success' | 'info' | 'warning'
    title: string
    description?: string
  } | null>(null)

  const [deleteTarget, setDeleteTarget] =
    useState<OccupationWorkplaceMappingDto | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      setLoadStatus('loading')
      setLoadError(null)

      const [mapRes, occRes, wpRes, srcRes] = await Promise.allSettled([
        adminApi.getWorkplaceMappings(
          {
            search: urlSearch || undefined,
            occupation_id: urlOccupationId !== 'all' ? urlOccupationId : undefined,
            workplace_type_id:
              urlWorkplaceId !== 'all' ? urlWorkplaceId : undefined,
            page: urlPage,
            per_page: 20,
          },
          controller.signal,
        ),
        adminApi.getOccupations({ per_page: 100 }, controller.signal),
        adminApi.getWorkplaceTypes({ per_page: 100 }, controller.signal),
        adminApi.getDataSources(controller.signal),
      ])

      if (controller.signal.aborted) return

      if (occRes.status === 'fulfilled' && Array.isArray(occRes.value.data)) {
        setOccupations(occRes.value.data)
      }
      if (wpRes.status === 'fulfilled' && Array.isArray(wpRes.value.data)) {
        setWorkplaceTypes(wpRes.value.data)
      }
      if (srcRes.status === 'fulfilled' && Array.isArray(srcRes.value.data)) {
        setDataSources(srcRes.value.data)
      }

      if (mapRes.status === 'rejected') {
        setLoadError(normalizeUnknownError(mapRes.reason))
        setLoadStatus('error')
        return
      }

      setMappings(Array.isArray(mapRes.value.data) ? mapRes.value.data : [])
      setMeta(
        typeof mapRes.value.meta?.total === 'number' ? mapRes.value.meta : null,
      )
      setLoadStatus('ready')
    }

    void load()

    return () => {
      controller.abort()
    }
  }, [reloadTick, urlOccupationId, urlPage, urlSearch, urlWorkplaceId])

  const occupationNameById = useMemo(() => {
    const map = new Map<string, string>()
    for (const o of occupations) {
      map.set(String(o.id), o.name)
    }
    return map
  }, [occupations])

  const workplaceById = useMemo(() => {
    const map = new Map<string, WorkplaceTypeDto>()
    for (const w of workplaceTypes) {
      map.set(String(w.id), w)
    }
    return map
  }, [workplaceTypes])

  const sourceNameById = useMemo(() => {
    const map = new Map<string, string>()
    for (const s of dataSources) {
      map.set(String(s.id), s.source_name)
    }
    return map
  }, [dataSources])

  const occupationSelectOptions: SelectOption[] = useMemo(
    () =>
      occupations.map((o) => ({
        value: String(o.id),
        label: o.code ? `${o.code} — ${o.name}` : o.name,
      })),
    [occupations],
  )

  const workplaceSelectOptions: SelectOption[] = useMemo(
    () =>
      workplaceTypes.map((w) => ({
        value: String(w.id),
        label: w.industry_name ? `${w.name} (${w.industry_name})` : w.name,
      })),
    [workplaceTypes],
  )

  const sourceSelectOptions: SelectOption[] = useMemo(
    () =>
      dataSources.map((s) => ({
        value: String(s.id),
        label: s.source_name,
      })),
    [dataSources],
  )

  const occupationFilterOptions: SelectOption[] = useMemo(
    () => [
      { value: 'all', label: 'Semua profesi' },
      ...occupationSelectOptions,
    ],
    [occupationSelectOptions],
  )

  const workplaceFilterOptions: SelectOption[] = useMemo(
    () => [
      { value: 'all', label: 'Semua tempat kerja' },
      ...workplaceSelectOptions,
    ],
    [workplaceSelectOptions],
  )

  const updateUrlParams = (patch: {
    search?: string
    occupation_id?: string
    workplace_type_id?: string
    page?: number
  }) => {
    const next = new URLSearchParams(searchParams)
    const nextSearch = patch.search !== undefined ? patch.search : urlSearch
    const nextOcc =
      patch.occupation_id !== undefined ? patch.occupation_id : urlOccupationId
    const nextWp =
      patch.workplace_type_id !== undefined
        ? patch.workplace_type_id
        : urlWorkplaceId
    const nextPage = patch.page !== undefined ? patch.page : 1

    if (nextSearch.trim()) next.set('search', nextSearch.trim())
    else next.delete('search')

    if (nextOcc && nextOcc !== 'all') next.set('occupation_id', nextOcc)
    else next.delete('occupation_id')

    if (nextWp && nextWp !== 'all') next.set('workplace_type_id', nextWp)
    else next.delete('workplace_type_id')

    if (nextPage > 1) next.set('page', String(nextPage))
    else next.delete('page')

    setSearchParams(next)
  }

  const resolveOccupationLabel = (row: OccupationWorkplaceMappingDto) =>
    row.occupation?.name ??
    row.occupation_name ??
    occupationNameById.get(String(row.occupation_id)) ??
    `Profesi #${row.occupation_id}`

  const resolveWorkplaceLabel = (row: OccupationWorkplaceMappingDto) =>
    row.workplace_type?.name ??
    row.workplace_type_name ??
    workplaceById.get(String(row.workplace_type_id))?.name ??
    `Tempat Kerja #${row.workplace_type_id}`

  const handleStartEdit = (row: OccupationWorkplaceMappingDto) => {
    setDraft({
      id: row.id,
      occupation_id: String(row.occupation_id),
      workplace_type_id: String(row.workplace_type_id),
      source_id: row.source_id ? String(row.source_id) : '',
      source_name: row.source?.source_name ?? row.source_name ?? '',
      relevance_reason: row.relevance_reason ?? '',
      activity_example: row.activity_example ?? '',
    })
    setFieldErrors({})
    setFormServerErrors([])
    setNotice(null)
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView?.({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      })
    })
  }

  const handleCancelEdit = () => {
    setDraft(createEmptyDraft())
    setFieldErrors({})
    setFormServerErrors([])
  }

  const handleSubmitMapping = async () => {
    const errs: Record<string, string> = {}
    if (!draft.occupation_id.trim()) {
      errs.occupation_id = 'Profesi wajib dipilih.'
    }
    if (!draft.workplace_type_id.trim()) {
      errs.workplace_type_id = 'Jenis tempat kerja wajib dipilih.'
    }
    if (!draft.relevance_reason.trim()) {
      errs.relevance_reason = 'Deskripsi relevansi wajib diisi.'
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      return
    }

    setFieldErrors({})
    setFormServerErrors([])
    setNotice(null)
    setIsSaving(true)

    const payload: AdminWorkplaceMappingPayload = {
      occupation_id: draft.occupation_id.trim(),
      workplace_type_id: draft.workplace_type_id.trim(),
      relevance_reason: draft.relevance_reason.trim(),
      activity_example: draft.activity_example.trim() || null,
      source_id: draft.source_id.trim() || null,
      source_name: draft.source_name.trim() || null,
    }

    try {
      const response = draft.id
        ? await adminApi.updateWorkplaceMapping(draft.id, payload)
        : await adminApi.createWorkplaceMapping(payload)

      const isEdit = Boolean(draft.id)
      setDraft(createEmptyDraft())
      setNotice({
        tone: 'success',
        title: isEdit
          ? 'Pemetaan profesi dan tempat kerja berhasil diperbarui.'
          : 'Pemetaan profesi dan tempat kerja berhasil disimpan.',
        description:
          response.message ||
          'Relasi terbaru telah disinkronkan dengan server.',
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

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    setNotice(null)

    try {
      await adminApi.deleteWorkplaceMapping(deleteTarget.id)
      if (draft.id === deleteTarget.id) {
        setDraft(createEmptyDraft())
      }
      setNotice({
        tone: 'success',
        title: `Pemetaan "${resolveOccupationLabel(deleteTarget)} — ${resolveWorkplaceLabel(deleteTarget)}" berhasil dihapus.`,
      })
      setDeleteTarget(null)
      setReloadTick((t) => t + 1)
    } catch (err) {
      const apiErr = normalizeUnknownError(err)
      setDeleteTarget(null)
      setNotice({
        tone: 'warning',
        title: 'Pemetaan belum dapat dihapus.',
        description: apiErr.request_id
          ? `${apiErr.message} (ID Referensi: ${apiErr.request_id})`
          : apiErr.message,
      })
    } finally {
      setIsDeleting(false)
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
        title="Data pemetaan profesi dan tempat kerja belum dapat dimuat"
        message={loadError.message}
        requestId={loadError.request_id}
        onRetry={() => setReloadTick((t) => t + 1)}
      />
    )
  }

  const hasActiveFilters =
    Boolean(urlSearch.trim()) ||
    urlOccupationId !== 'all' ||
    urlWorkplaceId !== 'all'

  const columns: DataColumn<OccupationWorkplaceMappingDto>[] = [
    {
      key: 'occupation',
      header: 'Profesi',
      cell: (row) => (
        <span className="font-semibold text-navy">
          {resolveOccupationLabel(row)}
        </span>
      ),
    },
    {
      key: 'workplace',
      header: 'Tempat kerja',
      cell: (row) => {
        const indLabel =
          row.workplace_type?.industry_name ??
          row.industry_name ??
          workplaceById.get(String(row.workplace_type_id))?.industry_name
        return (
          <div className="space-y-0.5">
            <p className="font-medium text-navy">
              {resolveWorkplaceLabel(row)}
            </p>
            {indLabel && (
              <p className="text-xs text-text-muted">{indLabel}</p>
            )}
          </div>
        )
      },
    },
    {
      key: 'relevance',
      header: 'Deskripsi relevansi',
      cell: (row) => (
        <div className="space-y-1">
          <p className="text-sm text-text">{row.relevance_reason}</p>
          {row.activity_example && (
            <p className="text-xs text-text-muted">
              Aktivitas umum: {row.activity_example}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'source',
      header: 'Sumber',
      cell: (row) => {
        const resolvedSource =
          row.source?.source_name ??
          row.source_name ??
          (row.source_id ? sourceNameById.get(String(row.source_id)) : null)
        return resolvedSource ? (
          <span className="text-xs font-medium text-navy">{resolvedSource}</span>
        ) : (
          <span className="text-xs text-text-muted">Belum tersedia</span>
        )
      },
    },
    {
      key: 'actions',
      header: 'Aksi',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: (row) => {
        const label = `${resolveOccupationLabel(row)} — ${resolveWorkplaceLabel(row)}`
        return (
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-label={`Ubah pemetaan ${label}`}
              onClick={() => handleStartEdit(row)}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Ubah
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-danger hover:bg-danger-bg hover:text-danger"
              aria-label={`Hapus pemetaan ${label}`}
              onClick={() => setDeleteTarget(row)}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Hapus
            </Button>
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
            { label: 'Master Data', to: ROUTES.ADMIN_WORKPLACE_MAPPING },
            { label: 'Pemetaan Tempat Kerja' },
          ]}
        />

        <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <GitMerge
                className="h-4 w-4 text-teal-strong"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-strong">
                A09 · Relasi Profesi & Tempat Kerja
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Pemetaan profesi dan tempat kerja
            </h1>
            <p className="text-sm text-text-muted">
              Hubungan banyak-ke-banyak antara profesi dan jenis tempat kerja.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.ADMIN_OCCUPATIONS}>
                <Briefcase className="h-4 w-4" aria-hidden="true" />
                Daftar Profesi
              </Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.ADMIN_INDUSTRY_WORKPLACE}>
                <Building2 className="h-4 w-4" aria-hidden="true" />
                Industri & Tempat Kerja
              </Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.ADMIN_REVIEW}>
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                Antrean Review
              </Link>
            </Button>
            <Button
              type="submit"
              form="workplace-mapping-form"
              variant="primary"
              isLoading={isSaving}
              loadingText="Menyimpan..."
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Simpan Pemetaan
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

      {/* Mapping Form Card matching Figma Page 158 */}
      <div ref={formRef}>
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle className="text-base">
                {draft.id ? 'Ubah Pemetaan Terpilih' : 'Tambah Pemetaan Baru'}
              </CardTitle>
              <CardDescription>
                Hubungkan satu profesi ke jenis tempat kerja beserta alasan relevansi dan sumber rujukan. Bukan data lowongan.
              </CardDescription>
            </div>
            {draft.id && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleCancelEdit}
              >
                Batal Ubah
              </Button>
            )}
          </CardHeader>
          <CardContent>
            <form
              id="workplace-mapping-form"
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                void handleSubmitMapping()
              }}
              className="space-y-4"
            >
              <ValidationSummary
                title="Pemetaan belum dapat disimpan:"
                errors={formServerErrors}
              />

              <div className="grid gap-4 md:grid-cols-3">
                <FormField
                  id="map-occupation"
                  label="Profesi"
                  required
                  error={fieldErrors.occupation_id}
                >
                  <Select
                    id="map-occupation"
                    value={draft.occupation_id}
                    onValueChange={(val) => {
                      setFieldErrors((p) => ({ ...p, occupation_id: '' }))
                      setDraft((p) => ({ ...p, occupation_id: val }))
                    }}
                    options={occupationSelectOptions}
                    placeholder="Pilih profesi..."
                    error={Boolean(fieldErrors.occupation_id)}
                  />
                </FormField>

                <FormField
                  id="map-workplace"
                  label="Tempat kerja"
                  required
                  error={fieldErrors.workplace_type_id}
                >
                  <Select
                    id="map-workplace"
                    value={draft.workplace_type_id}
                    onValueChange={(val) => {
                      setFieldErrors((p) => ({ ...p, workplace_type_id: '' }))
                      setDraft((p) => ({ ...p, workplace_type_id: val }))
                    }}
                    options={workplaceSelectOptions}
                    placeholder="Pilih tempat kerja..."
                    error={Boolean(fieldErrors.workplace_type_id)}
                  />
                </FormField>

                {sourceSelectOptions.length > 0 ? (
                  <FormField
                    id="map-source-select"
                    label="Sumber"
                    optional
                    error={fieldErrors.source_id}
                  >
                    <Select
                      id="map-source-select"
                      value={draft.source_id}
                      onValueChange={(val) => {
                        setFieldErrors((p) => ({ ...p, source_id: '' }))
                        setDraft((p) => ({
                          ...p,
                          source_id: val,
                          source_name:
                            sourceNameById.get(val) ?? p.source_name,
                        }))
                      }}
                      options={sourceSelectOptions}
                      placeholder="Pilih sumber verifikasi..."
                    />
                  </FormField>
                ) : (
                  <FormField
                    id="map-source-name"
                    label="Sumber"
                    optional
                    error={fieldErrors.source_name}
                  >
                    <Input
                      id="map-source-name"
                      value={draft.source_name}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, source_name: e.target.value }))
                      }
                      placeholder="Contoh: Dokumen Standar Kerja"
                      error={Boolean(fieldErrors.source_name)}
                    />
                  </FormField>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  id="map-relevance"
                  label="Deskripsi relevansi"
                  required
                  error={fieldErrors.relevance_reason}
                >
                  <Textarea
                    id="map-relevance"
                    rows={3}
                    value={draft.relevance_reason}
                    onChange={(e) => {
                      setFieldErrors((p) => ({ ...p, relevance_reason: '' }))
                      setDraft((p) => ({
                        ...p,
                        relevance_reason: e.target.value,
                      }))
                    }}
                    placeholder="Jelaskan keterkaitan profesi dengan jenis tempat kerja ini..."
                    error={Boolean(fieldErrors.relevance_reason)}
                  />
                </FormField>

                <FormField
                  id="map-activity"
                  label="Contoh aktivitas umum"
                  optional
                  error={fieldErrors.activity_example}
                >
                  <Textarea
                    id="map-activity"
                    rows={3}
                    value={draft.activity_example}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        activity_example: e.target.value,
                      }))
                    }
                    placeholder="Contoh: Koordinasi tim lintas unit, evaluasi data harian."
                    error={Boolean(fieldErrors.activity_example)}
                  />
                </FormField>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Existing Mappings Table Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Pemetaan yang ada</CardTitle>
          <CardDescription>
            Daftar relasi many-to-many profesi dan jenis tempat kerja yang dikelola server.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              updateUrlParams({ search: searchInput, page: 1 })
            }}
            className="grid gap-3 md:grid-cols-[1fr_200px_200px_auto]"
          >
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-muted"
                aria-hidden="true"
              />
              <Input
                aria-label="Cari pemetaan profesi atau tempat kerja"
                placeholder="Cari profesi, tempat kerja, atau relevansi..."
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
              ariaLabel="Filter tempat kerja"
              value={urlWorkplaceId}
              onValueChange={(val) =>
                updateUrlParams({ workplace_type_id: val, page: 1 })
              }
              options={workplaceFilterOptions}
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

          {loadStatus === 'loading' ? (
            <LoadingState
              variant="table"
              title="Memuat pemetaan profesi dan tempat kerja..."
            />
          ) : mappings.length === 0 ? (
            <EmptyState
              title={
                hasActiveFilters
                  ? 'Tidak ada pemetaan yang cocok'
                  : 'Belum ada pemetaan profesi dan tempat kerja'
              }
              description={
                hasActiveFilters
                  ? 'Ubah kata kunci pencarian atau filter untuk melihat pemetaan lainnya.'
                  : 'Pilih profesi, jenis tempat kerja, dan deskripsi relevansi pada formulir di atas lalu tekan Simpan Pemetaan.'
              }
              actionLabel={hasActiveFilters ? 'Reset Filter' : undefined}
              onAction={
                hasActiveFilters
                  ? () => {
                      setDraftSearch({ syncedFor: '', value: '' })
                      setSearchParams(new URLSearchParams())
                    }
                  : undefined
              }
            />
          ) : (
            <div className="space-y-4">
              <ResponsiveDataTable
                data={mappings}
                columns={columns}
                getRowKey={(row) => String(row.id)}
                caption="Daftar pemetaan profesi dan jenis tempat kerja"
              />

              {meta && (
                <Pagination
                  currentPage={meta.current_page}
                  lastPage={meta.last_page}
                  total={meta.total}
                  perPage={meta.per_page}
                  itemLabel="pemetaan"
                  onPageChange={(page) => updateUrlParams({ page })}
                />
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title="Hapus Pemetaan Tempat Kerja?"
        description={
          deleteTarget
            ? `Relasi antara "${resolveOccupationLabel(deleteTarget)}" dan "${resolveWorkplaceLabel(deleteTarget)}" akan dihapus dari daftar pemetaan.`
            : ''
        }
        confirmLabel="Ya, Hapus Pemetaan"
        cancelLabel="Batal"
        tone="danger"
        isSubmitting={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </motion.div>
  )
}

import { motion, useReducedMotion } from 'motion/react'
import {
  Archive,
  ClipboardCheck,
  ExternalLink,
  GraduationCap,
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
  Checkbox,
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
import type {
  AdminEducationFormPayload,
  EducationProgramDto,
} from '@/types/education'
import type { OccupationSummaryDto } from '@/types/occupation'
import type { PublicationStatus } from '@/types/taxonomy'

interface EducationFormDraft {
  id: OpaqueId | null
  code: string
  level: string
  field: string
  program_name: string
  institution: string
  description: string
  occupation_ids: string[]
  source_name: string
  source_url: string
  verified_at: string
  publication_status: PublicationStatus
}

const DEFAULT_LEVEL_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'Semua jenjang' },
  { value: 'SMA/SMK', label: 'SMA/SMK' },
  { value: 'D3', label: 'D3' },
  { value: 'D4', label: 'D4' },
  { value: 'S1', label: 'S1' },
  { value: 'Profesi', label: 'Profesi' },
  { value: 'S2', label: 'S2' },
  { value: 'S3', label: 'S3' },
  { value: 'Kursus / Pelatihan', label: 'Kursus / Pelatihan' },
]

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

function normalizePublicationStatus(
  status?: string | null,
): PublicationStatus {
  const lower = (status ?? '').trim().toLowerCase()
  if (lower === 'review') return 'Review'
  if (lower === 'published') return 'Published'
  if (lower === 'archived') return 'Archived'
  return 'Draft'
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

function createEmptyDraft(): EducationFormDraft {
  return {
    id: null,
    code: '',
    level: '',
    field: '',
    program_name: '',
    institution: '',
    description: '',
    occupation_ids: [],
    source_name: '',
    source_url: '',
    verified_at: '',
    publication_status: 'Draft',
  }
}

/**
 * A07 — Education and Program Management (/admin/pendidikan).
 * Manages master education programs (jenjang, bidang/program, institusi opsional,
 * relasi profesi, sumber, status) against DOC-04 §11.2.
 */
export function AdminEducationPage() {
  const prefersReducedMotion = useReducedMotion()
  const [searchParams, setSearchParams] = useSearchParams()

  const urlSearch = searchParams.get('search') ?? ''
  const urlLevel = searchParams.get('level') ?? 'all'
  const urlStatus = searchParams.get('status') ?? 'all'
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
  const [programs, setPrograms] = useState<EducationProgramDto[]>([])
  const [meta, setMeta] = useState<PaginationMeta | null>(null)
  const [occupationCatalog, setOccupationCatalog] = useState<
    OccupationSummaryDto[]
  >([])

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
  const [draft, setDraft] = useState<EducationFormDraft>(() =>
    createEmptyDraft(),
  )
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formServerErrors, setFormServerErrors] = useState<string[]>([])
  const [isSaving, setIsSaving] = useState(false)

  // Archive/Restore confirmation state
  const [statusTarget, setStatusTarget] = useState<{
    item: EducationProgramDto
    nextStatus: 'Archived' | 'Draft'
  } | null>(null)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      setLoadStatus('loading')
      setLoadError(null)

      const [eduRes, occRes] = await Promise.allSettled([
        adminApi.getEducationPrograms(
          {
            search: urlSearch || undefined,
            level: urlLevel !== 'all' ? urlLevel : undefined,
            status: urlStatus !== 'all' ? urlStatus : undefined,
            page: urlPage,
            per_page: 20,
          },
          controller.signal,
        ),
        adminApi.getOccupations({ per_page: 100 }, controller.signal),
      ])

      if (controller.signal.aborted) return

      if (occRes.status === 'fulfilled') {
        setOccupationCatalog(occRes.value.data)
      }

      if (eduRes.status === 'rejected') {
        setLoadError(normalizeUnknownError(eduRes.reason))
        setLoadStatus('error')
        return
      }

      setPrograms(eduRes.value.data)
      setMeta(eduRes.value.meta ?? null)
      setLoadStatus('ready')
    }

    void load()

    return () => {
      controller.abort()
    }
  }, [reloadTick, urlLevel, urlPage, urlSearch, urlStatus])

  const levelFilterOptions: SelectOption[] = useMemo(() => {
    const existing = new Set<string>(
      DEFAULT_LEVEL_OPTIONS.filter((o) => o.value !== 'all').map(
        (o) => o.value,
      ),
    )
    const extras: SelectOption[] = []
    for (const p of programs) {
      const lv = p.level?.trim()
      if (lv && !existing.has(lv)) {
        existing.add(lv)
        extras.push({ value: lv, label: lv })
      }
    }
    return [...DEFAULT_LEVEL_OPTIONS, ...extras]
  }, [programs])

  const updateUrlParams = (patch: {
    search?: string
    level?: string
    status?: string
    page?: number
  }) => {
    const next = new URLSearchParams(searchParams)
    const nextSearch = patch.search !== undefined ? patch.search : urlSearch
    const nextLevel = patch.level !== undefined ? patch.level : urlLevel
    const nextStatus = patch.status !== undefined ? patch.status : urlStatus
    const nextPage = patch.page !== undefined ? patch.page : 1

    if (nextSearch.trim()) next.set('search', nextSearch.trim())
    else next.delete('search')

    if (nextLevel && nextLevel !== 'all') next.set('level', nextLevel)
    else next.delete('level')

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

  const handleOpenEdit = (item: EducationProgramDto) => {
    setDraft({
      id: item.id,
      code: item.code ?? '',
      level: item.level ?? '',
      field: item.field ?? '',
      program_name: item.program_name ?? '',
      institution: item.institution ?? '',
      description: item.description ?? '',
      occupation_ids: (item.related_occupations ?? []).map((o) => String(o.id)),
      source_name: item.source_name ?? '',
      source_url: item.source_url ?? '',
      verified_at: item.verified_at ? item.verified_at.slice(0, 10) : '',
      publication_status: normalizePublicationStatus(item.publication_status),
    })
    setFieldErrors({})
    setFormServerErrors([])
    setFormOpen(true)
  }

  const handleSubmitForm = async () => {
    const errs: Record<string, string> = {}
    if (!draft.level.trim()) {
      errs.level = 'Jenjang pendidikan wajib diisi.'
    }
    if (!draft.field.trim()) {
      errs.field = 'Bidang pendidikan wajib diisi.'
    }
    if (!draft.program_name.trim()) {
      errs.program_name = 'Nama program pendidikan wajib diisi.'
    }
    if (draft.source_url.trim() && !isValidHttpUrl(draft.source_url.trim())) {
      errs.source_url = 'URL sumber harus diawali http:// atau https://.'
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      return
    }

    setFieldErrors({})
    setFormServerErrors([])
    setIsSaving(true)

    const payload: AdminEducationFormPayload = {
      code: draft.code.trim() || null,
      level: draft.level.trim(),
      field: draft.field.trim(),
      program_name: draft.program_name.trim(),
      institution: draft.institution.trim() || null,
      description: draft.description.trim() || null,
      occupation_ids:
        draft.occupation_ids.length > 0 ? draft.occupation_ids : undefined,
      source_name: draft.source_name.trim() || null,
      source_url: draft.source_url.trim() || null,
      verified_at: draft.verified_at.trim() || null,
      publication_status: draft.id ? draft.publication_status : 'Draft',
    }

    try {
      const response = draft.id
        ? await adminApi.updateEducationProgram(draft.id, payload)
        : await adminApi.createEducationProgram(payload)

      setFormOpen(false)
      setNotice({
        tone: 'success',
        title: draft.id
          ? `Program pendidikan "${draft.program_name.trim()}" berhasil diperbarui.`
          : `Program pendidikan "${draft.program_name.trim()}" berhasil ditambahkan.`,
        description:
          response.message ||
          'Data master pendidikan disinkronkan dari server.',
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
      await adminApi.updateEducationProgram(statusTarget.item.id, {
        publication_status: statusTarget.nextStatus,
      })
      setNotice({
        tone: 'success',
        title:
          statusTarget.nextStatus === 'Archived'
            ? `Program pendidikan "${statusTarget.item.program_name}" diarsipkan.`
            : `Program pendidikan "${statusTarget.item.program_name}" dipulihkan ke Draft.`,
      })
      setStatusTarget(null)
      setReloadTick((t) => t + 1)
    } catch (err) {
      const apiErr = normalizeUnknownError(err)
      setStatusTarget(null)
      setNotice({
        tone: 'warning',
        title: 'Status program pendidikan belum dapat diperbarui.',
        description: apiErr.request_id
          ? `${apiErr.message} (ID Referensi: ${apiErr.request_id})`
          : apiErr.message,
      })
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  const toggleOccupationSelection = (occId: string, checked: boolean) => {
    setDraft((prev) => {
      if (checked) {
        if (prev.occupation_ids.includes(occId)) return prev
        return { ...prev, occupation_ids: [...prev.occupation_ids, occId] }
      }
      return {
        ...prev,
        occupation_ids: prev.occupation_ids.filter((id) => id !== occId),
      }
    })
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
        title="Data pendidikan belum dapat dimuat"
        message={loadError.message}
        requestId={loadError.request_id}
        onRetry={() => setReloadTick((t) => t + 1)}
      />
    )
  }

  const hasActiveFilters =
    Boolean(urlSearch.trim()) || urlLevel !== 'all' || urlStatus !== 'all'

  const columns: DataColumn<EducationProgramDto>[] = [
    {
      key: 'level',
      header: 'Jenjang',
      cell: (row) => (
        <div className="space-y-1">
          <p className="font-semibold text-navy">{row.level}</p>
          {row.code && (
            <span className="inline-block rounded border border-border bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-text-muted">
              {row.code}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'program',
      header: 'Program / bidang',
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="font-medium text-navy">{row.program_name}</p>
          <p className="text-xs text-text-muted">{row.field}</p>
          {row.description && (
            <p className="max-w-xs text-xs text-text-muted line-clamp-2">
              {row.description}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'institution',
      header: 'Institusi (opsional)',
      cell: (row) => (
        <span className="text-sm text-text">
          {row.institution?.trim() || '—'}
        </span>
      ),
    },
    {
      key: 'occupations',
      header: 'Terkait profesi',
      cell: (row) => {
        if (row.related_occupations && row.related_occupations.length > 0) {
          return (
            <div className="flex flex-wrap gap-1.5">
              {row.related_occupations.map((occ) => (
                <Link
                  key={String(occ.id)}
                  to={buildPath.adminOccupationRequirements(occ.id)}
                  className="inline-flex items-center rounded-md border border-border bg-surface-muted px-2 py-0.5 text-xs font-medium text-teal-strong hover:underline"
                >
                  {occ.name}
                </Link>
              ))}
            </div>
          )
        }
        if (row.occupation_names && row.occupation_names.length > 0) {
          return (
            <span className="text-sm text-text">
              {row.occupation_names.join(', ')}
            </span>
          )
        }
        return (
          <span className="text-xs text-text-muted">Belum tersedia</span>
        )
      },
    },
    {
      key: 'source',
      header: 'Sumber',
      cell: (row) => {
        if (!row.source_name?.trim()) {
          return (
            <span className="text-xs text-text-muted">Belum tersedia</span>
          )
        }
        return (
          <div className="space-y-0.5 text-xs">
            <p className="font-medium text-navy">{row.source_name}</p>
            {row.source_url && isValidHttpUrl(row.source_url) && (
              <a
                href={row.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-teal-strong hover:underline"
              >
                <span>Tautan sumber</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
            {row.verified_at && (
              <p className="text-[11px] text-text-muted">
                Diverifikasi: {row.verified_at.slice(0, 10)}
              </p>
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
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-label={`Ubah pendidikan ${row.program_name}`}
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
                aria-label={`Pulihkan pendidikan ${row.program_name}`}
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
                aria-label={`Arsipkan pendidikan ${row.program_name}`}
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
      {/* Header */}
      <div className="space-y-3">
        <Breadcrumb
          items={[
            { label: 'Dashboard Admin', to: ROUTES.ADMIN_HOME },
            { label: 'Master Data', to: ROUTES.ADMIN_EDUCATION },
            { label: 'Pendidikan' },
          ]}
        />

        <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <GraduationCap
                className="h-4 w-4 text-teal-strong"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-strong">
                A07 · Master Data Pendidikan
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Pendidikan
            </h1>
            <p className="text-sm text-text-muted">
              Jenjang dan bidang pendidikan beserta relasinya ke profesi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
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
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Cari & Filter Program Pendidikan</CardTitle>
          <CardDescription>
            Saring daftar berdasarkan jenjang, nama program atau bidang, dan status publikasi.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              updateUrlParams({ search: searchInput, page: 1 })
            }}
            className="grid gap-3 md:grid-cols-[1fr_180px_180px_auto]"
          >
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-muted"
                aria-hidden="true"
              />
              <Input
                aria-label="Cari jenjang atau program"
                placeholder="Cari jenjang atau program"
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
              ariaLabel="Filter jenjang"
              value={urlLevel}
              onValueChange={(val) => updateUrlParams({ level: val, page: 1 })}
              options={levelFilterOptions}
            />

            <Select
              ariaLabel="Filter status"
              value={urlStatus}
              onValueChange={(val) =>
                updateUrlParams({ status: val, page: 1 })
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

      {/* Main Table */}
      <Card>
        <CardContent className="pt-6">
          {loadStatus === 'loading' ? (
            <LoadingState
              variant="table"
              title="Memuat daftar program pendidikan..."
            />
          ) : programs.length === 0 ? (
            <EmptyState
              title={
                hasActiveFilters
                  ? 'Tidak ada program pendidikan yang cocok'
                  : 'Belum ada data pendidikan'
              }
              description={
                hasActiveFilters
                  ? 'Ubah kata kunci pencarian, filter jenjang, atau status untuk melihat program lain.'
                  : 'Tambahkan master jenjang dan program pendidikan beserta sumber referensinya.'
              }
              actionLabel={hasActiveFilters ? 'Reset Filter' : 'Tambah'}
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
                data={programs}
                columns={columns}
                getRowKey={(row) => String(row.id)}
                caption="Daftar master program pendidikan dan relasi profesi"
              />

              {meta && (
                <Pagination
                  currentPage={meta.current_page}
                  lastPage={meta.last_page}
                  total={meta.total}
                  perPage={meta.per_page}
                  itemLabel="program pendidikan"
                  onPageChange={(page) => updateUrlParams({ page })}
                />
              )}
            </div>
          )}

          <p className="mt-4 border-t border-border pt-3 text-xs text-text-muted">
            Tidak ada peringkat kampus, akreditasi, atau biaya karena belum ada data valid.
          </p>
        </CardContent>
      </Card>

      {/* Create / Edit Dialog */}
      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!isSaving) setFormOpen(open)
        }}
        title={
          draft.id ? 'Ubah Program Pendidikan' : 'Tambah Program Pendidikan'
        }
        description="Lengkapi jenjang, bidang/program, relasi profesi, dan sumber referensi. Perubahan disimpan ke server melalui backend."
        maxWidthClassName="max-w-2xl"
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
              form="admin-education-form"
              variant="primary"
              isLoading={isSaving}
              loadingText="Menyimpan..."
            >
              {draft.id ? 'Simpan Perubahan' : 'Simpan Program'}
            </Button>
          </>
        }
      >
        <form
          id="admin-education-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void handleSubmitForm()
          }}
          className="max-h-[70vh] space-y-4 overflow-y-auto pr-1"
        >
          <ValidationSummary
            title="Penyimpanan program pendidikan belum dapat diproses:"
            errors={formServerErrors}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="edu-code"
              label="Kode Program"
              optional
              error={fieldErrors.code}
            >
              <Input
                id="edu-code"
                value={draft.code}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, code: e.target.value }))
                }
                placeholder="Contoh: EDU-01"
                error={Boolean(fieldErrors.code)}
              />
            </FormField>

            <FormField
              id="edu-level"
              label="Jenjang"
              required
              error={fieldErrors.level}
            >
              <Input
                id="edu-level"
                value={draft.level}
                onChange={(e) => {
                  setFieldErrors((p) => ({ ...p, level: '' }))
                  setDraft((p) => ({ ...p, level: e.target.value }))
                }}
                placeholder="Contoh: D3 / S1 / Profesi"
                error={Boolean(fieldErrors.level)}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="edu-field"
              label="Bidang"
              required
              error={fieldErrors.field}
            >
              <Input
                id="edu-field"
                value={draft.field}
                onChange={(e) => {
                  setFieldErrors((p) => ({ ...p, field: '' }))
                  setDraft((p) => ({ ...p, field: e.target.value }))
                }}
                placeholder="Contoh: Keperawatan / Informatika"
                error={Boolean(fieldErrors.field)}
              />
            </FormField>

            <FormField
              id="edu-program-name"
              label="Nama Program"
              required
              error={fieldErrors.program_name}
            >
              <Input
                id="edu-program-name"
                value={draft.program_name}
                onChange={(e) => {
                  setFieldErrors((p) => ({ ...p, program_name: '' }))
                  setDraft((p) => ({ ...p, program_name: e.target.value }))
                }}
                placeholder="Contoh: S1 Keperawatan"
                error={Boolean(fieldErrors.program_name)}
              />
            </FormField>
          </div>

          <FormField
            id="edu-institution"
            label="Institusi (opsional)"
            optional
            helperText="Isi hanya jika relevan dan terverifikasi sumber; bukan klaim peringkat."
            error={fieldErrors.institution}
          >
            <Input
              id="edu-institution"
              value={draft.institution}
              onChange={(e) =>
                setDraft((p) => ({ ...p, institution: e.target.value }))
              }
              placeholder="Kosongkan jika bersifat umum"
              error={Boolean(fieldErrors.institution)}
            />
          </FormField>

          <FormField
            id="edu-description"
            label="Deskripsi"
            optional
            error={fieldErrors.description}
          >
            <Textarea
              id="edu-description"
              rows={3}
              value={draft.description}
              onChange={(e) =>
                setDraft((p) => ({ ...p, description: e.target.value }))
              }
              placeholder="Ringkasan kompetensi atau cakupan program pendidikan."
              error={Boolean(fieldErrors.description)}
            />
          </FormField>

          {occupationCatalog.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-navy">
                Relasi Profesi <span className="text-xs font-normal text-text-muted">(opsional)</span>
              </p>
              <div className="grid max-h-36 gap-2 overflow-y-auto rounded-lg border border-border bg-surface-muted/40 p-3 sm:grid-cols-2">
                {occupationCatalog.map((occ) => {
                  const occIdStr = String(occ.id)
                  return (
                    <Checkbox
                      key={occIdStr}
                      id={`edu-occ-${occIdStr}`}
                      checked={draft.occupation_ids.includes(occIdStr)}
                      onCheckedChange={(checked) =>
                        toggleOccupationSelection(occIdStr, Boolean(checked))
                      }
                      label={occ.name}
                    />
                  )
                })}
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="edu-source-name"
              label="Sumber Referensi"
              optional
              error={fieldErrors.source_name}
            >
              <Input
                id="edu-source-name"
                value={draft.source_name}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, source_name: e.target.value }))
                }
                placeholder="Contoh: Kurikulum Nasional / SKKNI"
                error={Boolean(fieldErrors.source_name)}
              />
            </FormField>

            <FormField
              id="edu-source-url"
              label="URL Sumber"
              optional
              error={fieldErrors.source_url}
            >
              <Input
                id="edu-source-url"
                type="url"
                value={draft.source_url}
                onChange={(e) => {
                  setFieldErrors((p) => ({ ...p, source_url: '' }))
                  setDraft((p) => ({ ...p, source_url: e.target.value }))
                }}
                placeholder="https://..."
                error={Boolean(fieldErrors.source_url)}
              />
            </FormField>
          </div>

          {draft.id && (
            <FormField id="edu-status" label="Status Publikasi">
              <Select
                id="edu-status"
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
        open={statusTarget !== null}
        onOpenChange={(open) => {
          if (!open) setStatusTarget(null)
        }}
        title={
          statusTarget?.nextStatus === 'Archived'
            ? 'Arsipkan Program Pendidikan?'
            : 'Pulihkan Program Pendidikan?'
        }
        description={
          statusTarget
            ? statusTarget.nextStatus === 'Archived'
              ? `Program "${statusTarget.item.program_name}" akan diarsipkan dan tidak muncul sebagai pilihan aktif baru.`
              : `Program "${statusTarget.item.program_name}" akan dipulihkan ke status Draft untuk kurasi ulang.`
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

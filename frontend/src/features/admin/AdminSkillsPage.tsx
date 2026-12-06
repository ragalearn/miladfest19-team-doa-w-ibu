import { motion, useReducedMotion } from 'motion/react'
import {
  AlertTriangle,
  Archive,
  ExternalLink,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Search,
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
  SearchInput,
  Select,
  StatusLabel,
  Textarea,
  ValidationSummary,
  type DataColumn,
  type SelectOption,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import {
  CONFIGURED_SKILL_LEVELS,
  UNKNOWN_SKILL_LEVEL_OPTION,
} from '@/config/skillLevels'
import type { PaginationMeta } from '@/types/api'
import type { AdminSkillFormPayload, SkillDto } from '@/types/skill'
import type { PublicationStatus } from '@/types/taxonomy'

type FilterStatus = 'all' | PublicationStatus

interface SkillsFetchState {
  requestKey: string
  status: 'success' | 'error'
  items: SkillDto[]
  meta: PaginationMeta | null
  error: ApiClientError | null
}

interface SkillFormDraft {
  code: string
  name: string
  category: string
  level_framework_ref: string
  description: string
  publication_status: PublicationStatus
}

interface SkillFormErrors {
  code?: string
  name?: string
  category?: string
  level_framework_ref?: string
  description?: string
  publication_status?: string
}

const VALID_STATUSES: readonly PublicationStatus[] = [
  'Draft',
  'Review',
  'Published',
  'Archived',
]

const EMPTY_SKILLS: SkillDto[] = []

const CREATE_STATUS_OPTIONS: readonly SelectOption[] = [
  { value: 'Draft', label: 'Draft' },
  { value: 'Review', label: 'Review' },
]

const EDIT_STATUS_OPTIONS: readonly SelectOption[] = [
  { value: 'Draft', label: 'Draft' },
  { value: 'Review', label: 'Review' },
  { value: 'Published', label: 'Published' },
  { value: 'Archived', label: 'Archived' },
]

const STATUS_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'Semua Status' },
  { value: 'Draft', label: 'Draft' },
  { value: 'Review', label: 'Review' },
  { value: 'Published', label: 'Published' },
  { value: 'Archived', label: 'Archived' },
]

const CODE_PATTERN = /^[A-Za-z0-9._-]+$/

function parseFilterStatus(raw: string | null): FilterStatus {
  if (raw && (VALID_STATUSES as readonly string[]).includes(raw)) {
    return raw as PublicationStatus
  }
  return 'all'
}

function parsePositivePage(raw: string | null): number {
  if (!raw) return 1
  const parsed = Number.parseInt(raw, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1
}

function emptyDraft(): SkillFormDraft {
  return {
    code: '',
    name: '',
    category: '',
    level_framework_ref: '',
    description: '',
    publication_status: 'Draft',
  }
}

function draftFromSkill(skill: SkillDto): SkillFormDraft {
  return {
    code: skill.code ?? '',
    name: skill.name ?? '',
    category: skill.category ?? '',
    level_framework_ref: skill.level_framework_ref ?? '',
    description: skill.description ?? '',
    publication_status: skill.publication_status ?? 'Draft',
  }
}

function validateSkillDraft(draft: SkillFormDraft): {
  errors: SkillFormErrors
  summary: string[]
} {
  const errors: SkillFormErrors = {}
  const summary: string[] = []

  const addError = (field: keyof SkillFormErrors, msg: string) => {
    if (!errors[field]) {
      errors[field] = msg
      summary.push(msg)
    }
  }

  const trimmedCode = draft.code.trim()
  const trimmedName = draft.name.trim()

  if (!trimmedCode) {
    addError('code', 'Kode skill wajib diisi.')
  } else if (trimmedCode.length > 60) {
    addError('code', 'Kode skill maksimal 60 karakter.')
  } else if (!CODE_PATTERN.test(trimmedCode)) {
    addError(
      'code',
      'Kode skill hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.',
    )
  }

  if (!trimmedName) {
    addError('name', 'Nama skill wajib diisi.')
  } else if (trimmedName.length > 255) {
    addError('name', 'Nama skill maksimal 255 karakter.')
  }

  return { errors, summary }
}

function mapSkillApiErrors(apiError: ApiClientError): {
  errors: SkillFormErrors
  summary: string[]
} {
  const errors: SkillFormErrors = {}
  const summary: string[] = []
  const knownFields = new Set<keyof SkillFormErrors>([
    'code',
    'name',
    'category',
    'level_framework_ref',
    'description',
    'publication_status',
  ])

  for (const [key, messages] of Object.entries(apiError.errors)) {
    const first = messages[0]
    if (!first) continue
    const fieldKey = key.split('.')[0] as keyof SkillFormErrors
    if (knownFields.has(fieldKey) && !errors[fieldKey]) {
      errors[fieldKey] = first
    }
    for (const msg of messages) {
      summary.push(msg)
    }
  }

  if (summary.length === 0 && apiError.message) {
    summary.push(apiError.message)
  }

  return { errors, summary }
}

function isDuplicateError(apiError: ApiClientError): boolean {
  if (apiError.kind === 'conflict') {
    return true
  }
  const combined = [
    apiError.message,
    ...Object.values(apiError.errors).flat(),
  ]
    .join(' ')
    .toLowerCase()
  return (
    combined.includes('duplikat') ||
    combined.includes('duplicate') ||
    combined.includes('sudah ada') ||
    combined.includes('sudah digunakan')
  )
}

/**
 * A05 (Figma) / A06 (DOC-01..05) — Skill Management (/admin/skill).
 * Manages master skills, category/status filters, server-side pagination,
 * server-authoritative duplicate conflict feedback, and configured skill level reference.
 */
export function AdminSkillsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const prefersReducedMotion = useReducedMotion()

  const activeSearch = (searchParams.get('search') ?? '').trim()
  const activeCategory = (searchParams.get('category') ?? '').trim()
  const activeStatus = parseFilterStatus(searchParams.get('status'))
  const activePage = parsePositivePage(searchParams.get('page'))

  const [draftSearch, setDraftSearch] = useState(() => ({
    syncedFor: activeSearch,
    value: activeSearch,
  }))
  const searchInput =
    draftSearch.syncedFor === activeSearch ? draftSearch.value : activeSearch

  const [reloadTick, setReloadTick] = useState(0)
  const requestKey = `${activeSearch}::${activeCategory}::${activeStatus}::${activePage}::${reloadTick}`
  const [fetchState, setFetchState] = useState<SkillsFetchState | null>(null)

  const [pageNotice, setPageNotice] = useState<{
    tone: 'success' | 'info' | 'warning'
    title: string
    description?: string
  } | null>(null)

  // Dialog create/edit state
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingSkill, setEditingSkill] = useState<SkillDto | null>(null)
  const [formDraft, setFormDraft] = useState<SkillFormDraft>(() => emptyDraft())
  const [formErrors, setFormErrors] = useState<SkillFormErrors>({})
  const [formSummaryErrors, setFormSummaryErrors] = useState<string[]>([])
  const [duplicateAlert, setDuplicateAlert] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  // Archive confirm dialog state (via PUT publication_status: 'Archived')
  const [archiveTarget, setArchiveTarget] = useState<SkillDto | null>(null)
  const [isArchiving, setIsArchiving] = useState(false)

  // Collapsible level framework reference notice
  const [showFrameworkRef, setShowFrameworkRef] = useState(false)

  const isLoading = fetchState === null || fetchState.requestKey !== requestKey
  const loadStatus: 'loading' | 'success' | 'error' = isLoading
    ? 'loading'
    : fetchState.status
  const items = isLoading ? EMPTY_SKILLS : fetchState.items
  const meta = isLoading ? null : fetchState.meta
  const error = isLoading ? null : fetchState.error

  useEffect(() => {
    const controller = new AbortController()

    adminApi
      .getSkills(
        {
          search: activeSearch || undefined,
          category: activeCategory || undefined,
          status: activeStatus === 'all' ? undefined : activeStatus,
          page: activePage,
          per_page: 20,
        },
        controller.signal,
      )
      .then((res) => {
        if (controller.signal.aborted) return
        setFetchState({
          requestKey,
          status: 'success',
          items: res.data,
          meta: res.meta ?? {
            current_page: activePage,
            per_page: 20,
            total: res.data.length,
            last_page: 1,
          },
          error: null,
        })
      })
      .catch((err) => {
        if (controller.signal.aborted) return
        setFetchState({
          requestKey,
          status: 'error',
          items: [],
          meta: null,
          error: normalizeUnknownError(err),
        })
      })

    return () => {
      controller.abort()
    }
  }, [activeCategory, activePage, activeSearch, activeStatus, requestKey])

  const categoryFilterOptions: SelectOption[] = useMemo(() => {
    const seen = new Set<string>()
    const options: SelectOption[] = [{ value: 'all', label: 'Semua Kategori' }]

    if (activeCategory) {
      seen.add(activeCategory)
      options.push({ value: activeCategory, label: activeCategory })
    }

    for (const item of items) {
      const cat = item.category?.trim()
      if (cat && !seen.has(cat)) {
        seen.add(cat)
        options.push({ value: cat, label: cat })
      }
    }
    return options
  }, [activeCategory, items])

  const updateQueryParams = (updates: {
    search?: string
    category?: string
    status?: FilterStatus
    page?: number
  }) => {
    const next = new URLSearchParams(searchParams)

    if ('search' in updates) {
      const val = (updates.search ?? '').trim()
      if (val) {
        next.set('search', val)
      } else {
        next.delete('search')
      }
    }

    if ('category' in updates) {
      const val = (updates.category ?? '').trim()
      if (val && val !== 'all') {
        next.set('category', val)
      } else {
        next.delete('category')
      }
    }

    if ('status' in updates) {
      if (updates.status && updates.status !== 'all') {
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
    } else {
      next.delete('page')
    }

    setSearchParams(next)
  }

  const handleSearchChange = (value: string) => {
    setDraftSearch({ syncedFor: activeSearch, value })
    if (value === '' && activeSearch !== '') {
      updateQueryParams({ search: '' })
    }
  }

  const handleSearchSubmit = () => {
    updateQueryParams({ search: searchInput })
  }

  const handleResetFilters = () => {
    setDraftSearch({ syncedFor: '', value: '' })
    setSearchParams({})
  }

  const openCreateDialog = () => {
    setEditingSkill(null)
    setFormDraft(emptyDraft())
    setFormErrors({})
    setFormSummaryErrors([])
    setDuplicateAlert(null)
    setDialogOpen(true)
  }

  const openEditDialog = (skill: SkillDto) => {
    setEditingSkill(skill)
    setFormDraft(draftFromSkill(skill))
    setFormErrors({})
    setFormSummaryErrors([])
    setDuplicateAlert(null)
    setDialogOpen(true)
  }

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (isSaving) return
    setDialogOpen(nextOpen)
  }

  const handleSaveSkill = async () => {
    setDuplicateAlert(null)
    const { errors, summary } = validateSkillDraft(formDraft)
    if (summary.length > 0) {
      setFormErrors(errors)
      setFormSummaryErrors(summary)
      return
    }

    setFormErrors({})
    setFormSummaryErrors([])
    setIsSaving(true)

    const payload: AdminSkillFormPayload = {
      code: formDraft.code.trim(),
      name: formDraft.name.trim(),
      category: formDraft.category.trim() || null,
      level_framework_ref: formDraft.level_framework_ref.trim() || null,
      description: formDraft.description.trim() || null,
      publication_status: formDraft.publication_status,
    }

    try {
      const response = editingSkill
        ? await adminApi.updateSkill(editingSkill.id, payload)
        : await adminApi.createSkill(payload)

      setDialogOpen(false)
      setPageNotice({
        tone: 'success',
        title: editingSkill
          ? 'Data skill berhasil diperbarui.'
          : 'Skill baru berhasil ditambahkan.',
        description:
          response.message ||
          `Skill "${response.data?.name ?? payload.name}" telah disimpan sesuai respons server.`,
      })
      setReloadTick((tick) => tick + 1)
    } catch (err) {
      const apiError = normalizeUnknownError(err)
      const mapped = mapSkillApiErrors(apiError)
      setFormErrors(mapped.errors)
      setFormSummaryErrors(mapped.summary)

      if (isDuplicateError(apiError)) {
        setDuplicateAlert(
          apiError.message ||
            'Server mendeteksi kode atau nama skill yang duplikat.',
        )
      }
    } finally {
      setIsSaving(false)
    }
  }

  const handleInspectDuplicateInList = () => {
    const query = (formDraft.name.trim() || formDraft.code.trim()).trim()
    setDialogOpen(false)
    if (query) {
      setDraftSearch({ syncedFor: query, value: query })
      updateQueryParams({ search: query })
    }
  }

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return
    setIsArchiving(true)
    setPageNotice(null)

    const payload: AdminSkillFormPayload = {
      code: (archiveTarget.code ?? '').trim(),
      name: archiveTarget.name.trim(),
      category: archiveTarget.category ?? null,
      description: archiveTarget.description ?? null,
      level_framework_ref: archiveTarget.level_framework_ref ?? null,
      publication_status: 'Archived',
    }

    try {
      const res = await adminApi.updateSkill(archiveTarget.id, payload)
      setArchiveTarget(null)
      setPageNotice({
        tone: 'success',
        title: 'Skill berhasil diarsipkan.',
        description:
          res.message ||
          `Status publikasi skill "${archiveTarget.name}" diperbarui menjadi Archived.`,
      })
      setReloadTick((tick) => tick + 1)
    } catch (err) {
      const apiError = normalizeUnknownError(err)
      setArchiveTarget(null)
      setPageNotice({
        tone: 'warning',
        title: 'Gagal mengarsipkan skill.',
        description: apiError.message,
      })
    } finally {
      setIsArchiving(false)
    }
  }

  if (loadStatus === 'error' && error?.kind === 'forbidden') {
    return (
      <ForbiddenState
        backTo={ROUTES.ADMIN_HOME}
        backLabel="Kembali ke Dashboard Admin"
      />
    )
  }

  const hasActiveFilters =
    activeSearch.length > 0 ||
    activeCategory.length > 0 ||
    activeStatus !== 'all'

  const columns: DataColumn<SkillDto>[] = [
    {
      key: 'code',
      header: 'Kode',
      cell: (row) =>
        row.code ? (
          <span className="inline-block rounded-md border border-border bg-surface-muted px-2 py-0.5 font-mono text-xs font-medium text-navy">
            {row.code}
          </span>
        ) : (
          <span className="text-xs text-text-muted">Belum tersedia</span>
        ),
    },
    {
      key: 'name',
      header: 'Nama Skill',
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-navy">{row.name}</p>
          {row.description && (
            <p className="line-clamp-2 max-w-md text-xs text-text-muted">
              {row.description}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Kategori',
      cell: (row) => (
        <span className="text-sm text-text">
          {row.category?.trim() || 'Belum tersedia'}
        </span>
      ),
    },
    {
      key: 'level_framework_ref',
      header: 'Kerangka Level',
      cell: (row) => (
        <span className="text-sm text-text">
          {row.level_framework_ref?.trim() || 'Belum ditetapkan'}
        </span>
      ),
    },
    {
      key: 'publication_status',
      header: 'Status',
      cell: (row) => (
        <StatusLabel status={row.publication_status ?? 'Draft'} />
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: (row) => (
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-label={`Edit skill ${row.name}`}
            onClick={() => openEditDialog(row)}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
          {row.publication_status !== 'Archived' && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-danger hover:bg-danger-bg hover:text-danger"
              aria-label={`Arsipkan skill ${row.name}`}
              onClick={() => setArchiveTarget(row)}
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              Arsip
            </Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: 'easeOut' }}
      className="space-y-6"
    >
      <div className="space-y-3">
        <Breadcrumb
          items={[
            { label: 'Dashboard Admin', to: ROUTES.ADMIN_HOME },
            { label: 'Master Data: Skill' },
          ]}
        />

        <div className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-strong">
              Master Data Skill
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Skill
            </h1>
            <p className="max-w-3xl text-sm text-text-muted">
              Master skill beserta kerangka levelnya. Sistem mengecek duplikat
              sebelum skill baru dibuat.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.ADMIN_REVIEW}>
                Antrean Review
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
            <Button type="button" variant="primary" onClick={openCreateDialog}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Skill
            </Button>
          </div>
        </div>
      </div>

      {pageNotice && (
        <NoticeBanner
          tone={pageNotice.tone}
          title={pageNotice.title}
          description={pageNotice.description}
        />
      )}

      {/* Search & Filter Toolbar */}
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-6">
              <SearchInput
                id="a05-skill-search"
                label="Cari kode atau nama skill"
                placeholder="Cari kode atau nama skill..."
                value={searchInput}
                onChange={handleSearchChange}
                onSubmit={handleSearchSubmit}
              />
            </div>

            <div className="lg:col-span-3">
              <FormField id="a05-skill-category-filter" label="Kategori">
                <Select
                  id="a05-skill-category-filter"
                  value={activeCategory || 'all'}
                  onValueChange={(value) =>
                    updateQueryParams({ category: value === 'all' ? '' : value })
                  }
                  options={categoryFilterOptions}
                  placeholder="Semua Kategori"
                />
              </FormField>
            </div>

            <div className="lg:col-span-3">
              <FormField id="a05-skill-status-filter" label="Status Publikasi">
                <Select
                  id="a05-skill-status-filter"
                  value={activeStatus}
                  onValueChange={(value) =>
                    updateQueryParams({ status: parseFilterStatus(value) })
                  }
                  options={STATUS_FILTER_OPTIONS}
                  placeholder="Semua Status"
                />
              </FormField>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-text-muted">
              <span>
                Filter aktif:{' '}
                {[
                  activeSearch ? `kata kunci "${activeSearch}"` : null,
                  activeCategory ? `kategori "${activeCategory}"` : null,
                  activeStatus !== 'all' ? `status ${activeStatus}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Filter
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Main Content States */}
      {loadStatus === 'loading' && (
        <LoadingState variant="table" title="Memuat daftar master skill..." />
      )}

      {loadStatus === 'error' && error && (
        <ErrorState
          title="Daftar skill belum dapat dimuat"
          message={error.message}
          requestId={error.request_id}
          onRetry={() => setReloadTick((tick) => tick + 1)}
        />
      )}

      {loadStatus === 'success' && items.length === 0 && (
        <EmptyState
          title={
            hasActiveFilters
              ? 'Tidak ada skill yang sesuai dengan filter'
              : 'Belum ada master skill terdaftar'
          }
          description={
            hasActiveFilters
              ? 'Coba ubah kata kunci pencarian, kategori, atau filter status untuk melihat data skill lainnya.'
              : 'Tambahkan master skill pertama beserta kode, kategori, dan referensi kerangka levelnya.'
          }
          actionLabel={hasActiveFilters ? 'Reset Filter' : 'Tambah Skill'}
          onAction={hasActiveFilters ? handleResetFilters : openCreateDialog}
        />
      )}

      {loadStatus === 'success' && items.length > 0 && (
        <div className="space-y-4">
          <ResponsiveDataTable
            data={items}
            columns={columns}
            getRowKey={(row) => String(row.id)}
            caption="Daftar master skill CareerPath"
          />

          {meta && (
            <Pagination
              currentPage={meta.current_page}
              lastPage={meta.last_page}
              total={meta.total}
              perPage={meta.per_page}
              itemLabel="skill"
              onPageChange={(page) => updateQueryParams({ page })}
            />
          )}
        </div>
      )}

      {/* Informative Configured Skill Level Framework Reference (API-OD-04) */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <Layers className="h-4 w-4 text-teal-strong" aria-hidden="true" />
              Referensi Kerangka Level Skill
            </CardTitle>
            <CardDescription>
              Mengikuti konfigurasi sementara proyek (API-OD-04); nilai kosong
              (Unknown) dibedakan dari Level 0.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-expanded={showFrameworkRef}
            onClick={() => setShowFrameworkRef((prev) => !prev)}
          >
            {showFrameworkRef ? 'Sembunyikan Referensi' : 'Lihat Skala Level'}
          </Button>
        </CardHeader>
        {showFrameworkRef && (
          <CardContent className="space-y-3 border-t border-border pt-4">
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-lg border border-warning/35 bg-warning-bg/50 p-3">
                <p className="text-xs font-semibold text-warning">
                  {UNKNOWN_SKILL_LEVEL_OPTION.label}
                </p>
                <p className="mt-1 text-xs text-text-muted">
                  {UNKNOWN_SKILL_LEVEL_OPTION.description}
                </p>
              </div>
              {CONFIGURED_SKILL_LEVELS.map((lvl) => (
                <div
                  key={String(lvl.value)}
                  className="rounded-lg border border-border bg-bg/50 p-3"
                >
                  <p className="text-xs font-semibold text-navy">{lvl.label}</p>
                  <p className="mt-1 text-xs text-text-muted">
                    {lvl.description}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        )}
      </Card>

      {/* Create / Edit Skill Dialog */}
      <Dialog
        open={dialogOpen}
        onOpenChange={handleDialogOpenChange}
        title={
          editingSkill ? `Edit Skill: ${editingSkill.name}` : 'Tambah Skill Baru'
        }
        description="Sistem memeriksa potensi duplikasi kode maupun nama skill di server saat data disimpan."
        maxWidthClassName="max-w-xl"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={isSaving}
              onClick={() => handleDialogOpenChange(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              form="a05-skill-form"
              variant="primary"
              isLoading={isSaving}
              loadingText="Menyimpan..."
            >
              {editingSkill ? 'Simpan Perubahan' : 'Simpan Skill'}
            </Button>
          </>
        }
      >
        <form
          id="a05-skill-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            void handleSaveSkill()
          }}
          className="space-y-4"
        >
          {duplicateAlert && (
            <div
              role="alert"
              className="space-y-2.5 rounded-lg border border-warning/40 bg-warning-bg p-3.5 text-sm text-warning"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Potensi Duplikat Skill Terdeteksi
                  </p>
                  <p className="text-xs text-navy">{duplicateAlert}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pl-6">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleInspectDuplicateInList}
                >
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  Cari Skill Terkait di Daftar
                </Button>
              </div>
            </div>
          )}

          {!duplicateAlert && (
            <ValidationSummary
              title="Periksa kembali isian skill berikut:"
              errors={formSummaryErrors}
            />
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="skill-code"
              label="Kode Skill"
              required
              helperText="Contoh: SKL-SQL-01 (unik, maks. 60 karakter)."
              error={formErrors.code}
            >
              <Input
                id="skill-code"
                value={formDraft.code}
                onChange={(e) => {
                  setFormErrors((prev) => ({ ...prev, code: undefined }))
                  setFormDraft((prev) => ({ ...prev, code: e.target.value }))
                }}
                placeholder="SKL-SQL-01"
                error={Boolean(formErrors.code)}
                disabled={isSaving}
              />
            </FormField>

            <FormField
              id="skill-name"
              label="Nama Skill"
              required
              helperText="Gunakan nama skill yang jelas dan konsisten."
              error={formErrors.name}
            >
              <Input
                id="skill-name"
                value={formDraft.name}
                onChange={(e) => {
                  setFormErrors((prev) => ({ ...prev, name: undefined }))
                  setFormDraft((prev) => ({ ...prev, name: e.target.value }))
                }}
                placeholder="Contoh: Analisis Data SQL"
                error={Boolean(formErrors.name)}
                disabled={isSaving}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="skill-category"
              label="Kategori"
              optional
              helperText="Opsional sesuai pengelompokan master skill."
              error={formErrors.category}
            >
              <Input
                id="skill-category"
                value={formDraft.category}
                onChange={(e) => {
                  setFormErrors((prev) => ({ ...prev, category: undefined }))
                  setFormDraft((prev) => ({ ...prev, category: e.target.value }))
                }}
                placeholder="Contoh: Teknis / Data"
                error={Boolean(formErrors.category)}
                disabled={isSaving}
              />
            </FormField>

            <FormField
              id="skill-level-framework"
              label="Referensi Kerangka Level"
              optional
              helperText="Opsional; skema final menunggu API-OD-04."
              error={formErrors.level_framework_ref}
            >
              <Input
                id="skill-level-framework"
                value={formDraft.level_framework_ref}
                onChange={(e) => {
                  setFormErrors((prev) => ({
                    ...prev,
                    level_framework_ref: undefined,
                  }))
                  setFormDraft((prev) => ({
                    ...prev,
                    level_framework_ref: e.target.value,
                  }))
                }}
                placeholder="Contoh: SKALA-0-4"
                error={Boolean(formErrors.level_framework_ref)}
                disabled={isSaving}
              />
            </FormField>
          </div>

          <FormField
            id="skill-status"
            label="Status Publikasi"
            helperText={
              editingSkill
                ? 'Perubahan status mengikuti aturan kurasi server.'
                : 'Skill baru dibuat sebagai Draft atau Review.'
            }
            error={formErrors.publication_status}
          >
            <Select
              id="skill-status"
              value={formDraft.publication_status}
              onValueChange={(value) => {
                setFormErrors((prev) => ({
                  ...prev,
                  publication_status: undefined,
                }))
                setFormDraft((prev) => ({
                  ...prev,
                  publication_status: value as PublicationStatus,
                }))
              }}
              options={
                editingSkill ? EDIT_STATUS_OPTIONS : CREATE_STATUS_OPTIONS
              }
              disabled={isSaving}
              error={Boolean(formErrors.publication_status)}
            />
          </FormField>

          <FormField
            id="skill-description"
            label="Deskripsi Skill"
            optional
            error={formErrors.description}
          >
            <Textarea
              id="skill-description"
              rows={3}
              value={formDraft.description}
              onChange={(e) => {
                setFormErrors((prev) => ({ ...prev, description: undefined }))
                setFormDraft((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }}
              placeholder="Jelaskan cakupan kemampuan atau konteks penggunaan skill ini."
              error={Boolean(formErrors.description)}
              disabled={isSaving}
            />
          </FormField>
        </form>
      </Dialog>

      {/* Archive Skill Confirmation Dialog */}
      <ConfirmDialog
        open={archiveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !isArchiving) {
            setArchiveTarget(null)
          }
        }}
        title="Arsipkan Skill Ini?"
        description={
          archiveTarget
            ? `Skill "${archiveTarget.name}" akan diperbarui statusnya menjadi Archived dan tidak dihapus secara permanen.`
            : ''
        }
        confirmLabel="Ya, Arsipkan Skill"
        cancelLabel="Batal"
        tone="danger"
        isSubmitting={isArchiving}
        onConfirm={handleConfirmArchive}
      />
    </motion.div>
  )
}

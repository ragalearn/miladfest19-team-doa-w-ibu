import { motion, useReducedMotion } from 'motion/react'
import {
  Archive,
  ArrowLeft,
  ClipboardCheck,
  ExternalLink,
  Plus,
  RefreshCw,
  Send,
  Save,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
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
  ErrorState,
  ForbiddenState,
  FormField,
  Input,
  NotFoundState,
  NoticeBanner,
  Select,
  Skeleton,
  StatusLabel,
  Textarea,
  ValidationSummary,
  type SelectOption,
} from '@/components/ui'
import { ROUTES, buildPath } from '@/config/routes'
import type { DataSourceDto } from '@/types/admin'
import type { OpaqueId } from '@/types/api'
import type {
  AdminOccupationFormPayload,
  AdminOccupationSourceInput,
  OccupationDetailDto,
} from '@/types/occupation'
import type {
  CategoryDto,
  OccupationGroupDto,
  PublicationStatus,
  SubcategoryDto,
} from '@/types/taxonomy'

type SubmitIntent = 'Draft' | 'Review'

interface SourceDraftRow {
  rowId: string
  source_name: string
  source_type: string
  source_url: string
  verified_at: string
}

interface OccupationFormState {
  name: string
  code: string
  slug: string
  summary: string
  categoryId: string
  subcategoryId: string
  groupId: string
  description: string
  activities: string[]
  responsibilities: string[]
  workplaceSummary: string
  sources: SourceDraftRow[]
}

interface OccupationFormErrors {
  name?: string
  code?: string
  slug?: string
  summary?: string
  category_id?: string
  subcategory_id?: string
  group_id?: string
  description?: string
  activities?: string
  responsibilities?: string
  workplace_summary?: string
  sources?: string
  sourceRows?: Record<string, { source_name?: string; source_url?: string }>
}

interface LocationNoticeState {
  notice?: {
    tone: 'success' | 'info' | 'warning'
    title: string
    description?: string
  }
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const CODE_PATTERN = /^[A-Za-z0-9._-]+$/

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

function createEmptySourceRow(seed: number): SourceDraftRow {
  return {
    rowId: `src-row-${seed}`,
    source_name: '',
    source_type: '',
    source_url: '',
    verified_at: '',
  }
}

function createInitialFormState(): OccupationFormState {
  return {
    name: '',
    code: '',
    slug: '',
    summary: '',
    categoryId: '',
    subcategoryId: '',
    groupId: '',
    description: '',
    activities: [''],
    responsibilities: [''],
    workplaceSummary: '',
    sources: [createEmptySourceRow(1)],
  }
}

function formStateFromDetail(
  detail: OccupationDetailDto,
  nextSeed: () => number,
): OccupationFormState {
  const activities =
    Array.isArray(detail.activities) && detail.activities.length > 0
      ? detail.activities
      : ['']
  const responsibilities =
    Array.isArray(detail.responsibilities) && detail.responsibilities.length > 0
      ? detail.responsibilities
      : ['']
  const sources =
    Array.isArray(detail.sources) && detail.sources.length > 0
      ? detail.sources.map((src) => ({
          rowId: `src-row-${nextSeed()}`,
          source_name: src.source_name ?? '',
          source_type: src.source_type ?? '',
          source_url: src.source_url ?? '',
          verified_at: src.verified_at ? src.verified_at.slice(0, 10) : '',
        }))
      : [createEmptySourceRow(nextSeed())]

  return {
    name: detail.name ?? '',
    code: detail.code ?? '',
    slug: detail.slug ?? '',
    summary: detail.summary ?? '',
    categoryId: detail.category ? String(detail.category.id) : '',
    subcategoryId: detail.subcategory ? String(detail.subcategory.id) : '',
    groupId: detail.group ? String(detail.group.id) : '',
    description: detail.description ?? '',
    activities,
    responsibilities,
    workplaceSummary: detail.workplace_summary ?? '',
    sources,
  }
}

function normalizeTextItems(items: string[]): string[] {
  return items.map((item) => item.trim()).filter((item) => item.length > 0)
}

function normalizeSourceInputs(rows: SourceDraftRow[]): AdminOccupationSourceInput[] {
  return rows
    .filter(
      (row) =>
        row.source_name.trim().length > 0 ||
        row.source_type.trim().length > 0 ||
        row.source_url.trim().length > 0 ||
        row.verified_at.trim().length > 0,
    )
    .map((row) => ({
      source_name: row.source_name.trim(),
      source_type: row.source_type.trim() || null,
      source_url: row.source_url.trim() || null,
      verified_at: row.verified_at.trim() || null,
    }))
}

function validateOccupationForm(
  form: OccupationFormState,
  intent: SubmitIntent,
): { errors: OccupationFormErrors; summary: string[] } {
  const errors: OccupationFormErrors = {}
  const summary: string[] = []
  const sourceRowErrors: Record<string, { source_name?: string; source_url?: string }> = {}

  const addError = (field: keyof Omit<OccupationFormErrors, 'sourceRows'>, message: string) => {
    if (!errors[field]) {
      errors[field] = message
      summary.push(message)
    }
  }

  const trimmedName = form.name.trim()
  const trimmedCode = form.code.trim()
  const trimmedSlug = form.slug.trim()
  const trimmedSummary = form.summary.trim()
  const trimmedDescription = form.description.trim()
  const trimmedWorkplace = form.workplaceSummary.trim()
  const nonEmptyActivities = normalizeTextItems(form.activities)
  const nonEmptyResponsibilities = normalizeTextItems(form.responsibilities)

  if (!trimmedName) {
    addError('name', 'Nama profesi wajib diisi.')
  } else if (trimmedName.length > 255) {
    addError('name', 'Nama profesi maksimal 255 karakter.')
  }

  if (!trimmedCode) {
    addError('code', 'Kode profesi wajib diisi.')
  } else if (trimmedCode.length > 60) {
    addError('code', 'Kode profesi maksimal 60 karakter.')
  } else if (!CODE_PATTERN.test(trimmedCode)) {
    addError(
      'code',
      'Kode profesi hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.',
    )
  }

  if (!trimmedSlug) {
    addError('slug', 'Slug URL wajib diisi.')
  } else if (!SLUG_PATTERN.test(trimmedSlug)) {
    addError(
      'slug',
      'Slug URL hanya boleh berisi huruf kecil, angka, dan tanda hubung (-).',
    )
  }

  if (!form.categoryId) {
    addError('category_id', 'Kategori bidang wajib dipilih.')
  }
  if (!form.subcategoryId) {
    addError('subcategory_id', 'Subkategori wajib dipilih.')
  }
  if (!form.groupId) {
    addError('group_id', 'Grup profesi wajib dipilih.')
  }

  // Validate partial/filled source rows in any mode
  let validNamedSources = 0
  form.sources.forEach((row, index) => {
    const hasAnyValue =
      row.source_name.trim().length > 0 ||
      row.source_type.trim().length > 0 ||
      row.source_url.trim().length > 0 ||
      row.verified_at.trim().length > 0

    if (!hasAnyValue) {
      return
    }

    const rowError: { source_name?: string; source_url?: string } = {}
    if (!row.source_name.trim()) {
      const msg = `Nama sumber referensi #${index + 1} wajib diisi.`
      rowError.source_name = msg
      summary.push(msg)
    } else {
      validNamedSources += 1
    }

    if (row.source_url.trim() && !isValidHttpUrl(row.source_url.trim())) {
      const msg = `URL sumber referensi #${index + 1} harus diawali http:// atau https://.`
      rowError.source_url = msg
      summary.push(msg)
    }

    if (rowError.source_name || rowError.source_url) {
      sourceRowErrors[row.rowId] = rowError
    }
  })

  if (Object.keys(sourceRowErrors).length > 0) {
    errors.sourceRows = sourceRowErrors
  }

  if (intent === 'Review') {
    if (!trimmedSummary) {
      addError('summary', 'Ringkasan singkat wajib diisi sebelum mengirim review.')
    }
    if (!trimmedDescription) {
      addError('description', 'Deskripsi profesi wajib diisi sebelum mengirim review.')
    }
    if (nonEmptyActivities.length === 0) {
      addError(
        'activities',
        'Minimal satu aktivitas utama wajib diisi sebelum mengirim review.',
      )
    }
    if (nonEmptyResponsibilities.length === 0) {
      addError(
        'responsibilities',
        'Minimal satu tanggung jawab utama wajib diisi sebelum mengirim review.',
      )
    }
    if (!trimmedWorkplace) {
      addError(
        'workplace_summary',
        'Ringkasan lingkungan kerja wajib diisi sebelum mengirim review.',
      )
    }
    if (validNamedSources === 0) {
      addError(
        'sources',
        'Minimal satu sumber referensi dengan nama sumber wajib diisi sebelum mengirim review.',
      )
    }
  }

  return { errors, summary }
}

function mapApiValidationErrors(
  apiError: ApiClientError,
): { errors: OccupationFormErrors; summary: string[] } {
  const errors: OccupationFormErrors = {}
  const summary: string[] = []
  const knownFields = new Set<keyof Omit<OccupationFormErrors, 'sourceRows'>>([
    'name',
    'code',
    'slug',
    'summary',
    'category_id',
    'subcategory_id',
    'group_id',
    'description',
    'activities',
    'responsibilities',
    'workplace_summary',
    'sources',
  ])

  for (const [key, messages] of Object.entries(apiError.errors)) {
    const firstMsg = messages[0]
    if (!firstMsg) continue

    const baseKey = key.split('.')[0] as keyof Omit<OccupationFormErrors, 'sourceRows'>
    if (knownFields.has(baseKey) && !errors[baseKey]) {
      errors[baseKey] = firstMsg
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

function resolveNumericOrStringId(raw: string): OpaqueId {
  const trimmed = raw.trim()
  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed)
  }
  return trimmed
}

function FormPageSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat form master profesi"
      className="space-y-6"
    >
      <div className="space-y-2">
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      {Array.from({ length: 3 }).map((_, idx) => (
        <div
          key={`form-skeleton-${idx}`}
          className="space-y-4 rounded-xl border border-border bg-surface p-6"
        >
          <Skeleton className="h-5 w-48" />
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
          <Skeleton className="h-24 w-full" />
        </div>
      ))}
    </div>
  )
}

/**
 * A04 — Occupation Form (/admin/profesi/baru and /admin/profesi/:id).
 * Admin-only editorial workspace to create or update occupation metadata,
 * parent taxonomy hierarchy, descriptions, activities, responsibilities,
 * workplace summary, and verifiable reference sources.
 */
export function AdminOccupationFormPage() {
  const { id } = useParams<{ id: string }>()
  const isEditMode = Boolean(id)
  const navigate = useNavigate()
  const location = useLocation()
  const prefersReducedMotion = useReducedMotion()

  const rowSeedRef = useRef(2)
  const nextRowSeed = useCallback(() => {
    const next = rowSeedRef.current
    rowSeedRef.current += 1
    return next
  }, [])

  const validationBannerRef = useRef<HTMLDivElement | null>(null)

  const initialFlashNotice = (location.state as LocationNoticeState | null)?.notice ?? null

  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [loadError, setLoadError] = useState<ApiClientError | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  const [taxonomyError, setTaxonomyError] = useState<ApiClientError | null>(null)
  const [isReloadingTaxonomy, setIsReloadingTaxonomy] = useState(false)

  const [categories, setCategories] = useState<CategoryDto[]>([])
  const [subcategories, setSubcategories] = useState<SubcategoryDto[]>([])
  const [occupationGroups, setOccupationGroups] = useState<OccupationGroupDto[]>([])
  const [dataSourcesCatalog, setDataSourcesCatalog] = useState<DataSourceDto[]>([])
  const [catalogPickKey, setCatalogPickKey] = useState('')

  const [detailSnapshot, setDetailSnapshot] = useState<OccupationDetailDto | null>(null)
  const [publicationStatus, setPublicationStatus] = useState<PublicationStatus>('Draft')
  const [form, setForm] = useState<OccupationFormState>(() => createInitialFormState())
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(isEditMode)

  const [fieldErrors, setFieldErrors] = useState<OccupationFormErrors>({})
  const [summaryErrors, setSummaryErrors] = useState<string[]>([])
  const [notice, setNotice] = useState<LocationNoticeState['notice'] | null>(
    initialFlashNotice,
  )

  const [submittingIntent, setSubmittingIntent] = useState<SubmitIntent | null>(null)
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false)
  const [isArchiving, setIsArchiving] = useState(false)

  const isBusy = submittingIntent !== null || isArchiving

  const fetchTaxonomy = useCallback(async (signal?: AbortSignal) => {
    const [catRes, subRes, grpRes, srcRes] = await Promise.allSettled([
      adminApi.getCategories(undefined, signal),
      adminApi.getSubcategories({ per_page: 100 }, signal),
      adminApi.getOccupationGroups({ per_page: 100 }, signal),
      adminApi.getDataSources(signal),
    ])

    if (signal?.aborted) {
      return
    }

    let firstFailure: ApiClientError | null = null

    if (catRes.status === 'fulfilled') {
      setCategories(catRes.value.data)
    } else {
      firstFailure = normalizeUnknownError(catRes.reason)
    }

    if (subRes.status === 'fulfilled') {
      setSubcategories(subRes.value.data)
    } else if (!firstFailure) {
      firstFailure = normalizeUnknownError(subRes.reason)
    }

    if (grpRes.status === 'fulfilled') {
      setOccupationGroups(grpRes.value.data)
    } else if (!firstFailure) {
      firstFailure = normalizeUnknownError(grpRes.reason)
    }

    if (srcRes.status === 'fulfilled') {
      setDataSourcesCatalog(srcRes.value.data)
    }

    setTaxonomyError(firstFailure)
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function loadScreen() {
      setLoadStatus('loading')
      setLoadError(null)
      setFieldErrors({})
      setSummaryErrors([])

      if (!isEditMode || !id) {
        setDetailSnapshot(null)
        setPublicationStatus('Draft')
        setForm(createInitialFormState())
        setIsSlugManuallyEdited(false)
        await fetchTaxonomy(controller.signal)
        if (!controller.signal.aborted) {
          setLoadStatus('ready')
        }
        return
      }

      const [detailOutcome] = await Promise.allSettled([
        adminApi.getOccupationDetail(id, controller.signal),
        fetchTaxonomy(controller.signal),
      ])

      if (controller.signal.aborted) {
        return
      }

      if (detailOutcome.status === 'rejected') {
        setLoadError(normalizeUnknownError(detailOutcome.reason))
        setLoadStatus('error')
        return
      }

      const detail = detailOutcome.value.data
      setDetailSnapshot(detail)
      setPublicationStatus(detail.publication_status ?? 'Draft')
      setForm(formStateFromDetail(detail, nextRowSeed))
      setIsSlugManuallyEdited(true)
      setLoadStatus('ready')
    }

    void loadScreen()

    return () => {
      controller.abort()
    }
  }, [fetchTaxonomy, id, isEditMode, nextRowSeed, reloadTick])

  const handleRetryTaxonomy = async () => {
    setIsReloadingTaxonomy(true)
    try {
      await fetchTaxonomy()
    } finally {
      setIsReloadingTaxonomy(false)
    }
  }

  // Merge detail's current category/subcategory/group if omitted by pagination
  const categoryOptions: SelectOption[] = useMemo(() => {
    const map = new Map<string, SelectOption>()
    for (const cat of categories) {
      map.set(String(cat.id), {
        value: String(cat.id),
        label: cat.code ? `${cat.code} — ${cat.name}` : cat.name,
      })
    }
    if (detailSnapshot?.category && !map.has(String(detailSnapshot.category.id))) {
      map.set(String(detailSnapshot.category.id), {
        value: String(detailSnapshot.category.id),
        label: detailSnapshot.category.name,
      })
    }
    return Array.from(map.values())
  }, [categories, detailSnapshot])

  const subcategoryOptions: SelectOption[] = useMemo(() => {
    const map = new Map<string, SelectOption>()
    for (const sub of subcategories) {
      const parentRef = String(sub.parent_id ?? sub.category_id ?? '')
      if (!form.categoryId || parentRef === form.categoryId) {
        map.set(String(sub.id), {
          value: String(sub.id),
          label: sub.code ? `${sub.code} — ${sub.name}` : sub.name,
        })
      }
    }
    if (
      detailSnapshot?.subcategory &&
      (!form.categoryId ||
        String(detailSnapshot.category?.id ?? '') === form.categoryId) &&
      !map.has(String(detailSnapshot.subcategory.id))
    ) {
      map.set(String(detailSnapshot.subcategory.id), {
        value: String(detailSnapshot.subcategory.id),
        label: detailSnapshot.subcategory.name,
      })
    }
    return Array.from(map.values())
  }, [detailSnapshot, form.categoryId, subcategories])

  const groupOptions: SelectOption[] = useMemo(() => {
    const map = new Map<string, SelectOption>()
    for (const grp of occupationGroups) {
      if (!form.subcategoryId || String(grp.subcategory_id) === form.subcategoryId) {
        map.set(String(grp.id), {
          value: String(grp.id),
          label: grp.code ? `${grp.code} — ${grp.name}` : grp.name,
        })
      }
    }
    if (
      detailSnapshot?.group &&
      (!form.subcategoryId ||
        String(detailSnapshot.subcategory?.id ?? '') === form.subcategoryId) &&
      !map.has(String(detailSnapshot.group.id))
    ) {
      map.set(String(detailSnapshot.group.id), {
        value: String(detailSnapshot.group.id),
        label: detailSnapshot.group.name,
      })
    }
    return Array.from(map.values())
  }, [detailSnapshot, form.subcategoryId, occupationGroups])

  const catalogOptions: SelectOption[] = useMemo(
    () =>
      dataSourcesCatalog.map((src) => ({
        value: String(src.id),
        label: src.source_type
          ? `${src.source_name} (${src.source_type})`
          : src.source_name,
      })),
    [dataSourcesCatalog],
  )

  const clearFieldError = (field: keyof Omit<OccupationFormErrors, 'sourceRows'>) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const handleNameChange = (value: string) => {
    clearFieldError('name')
    setForm((prev) => {
      const next: OccupationFormState = { ...prev, name: value }
      if (!isSlugManuallyEdited) {
        next.slug = toSlug(value)
        clearFieldError('slug')
      }
      return next
    })
  }

  const handleSlugChange = (value: string) => {
    clearFieldError('slug')
    setIsSlugManuallyEdited(true)
    setForm((prev) => ({ ...prev, slug: value.toLowerCase() }))
  }

  const handleCategoryChange = (nextCategoryId: string) => {
    clearFieldError('category_id')
    clearFieldError('subcategory_id')
    clearFieldError('group_id')
    setForm((prev) => {
      const validSub = subcategories.some(
        (sub) =>
          String(sub.id) === prev.subcategoryId &&
          String(sub.parent_id ?? sub.category_id ?? '') === nextCategoryId,
      )
      const nextSubId = validSub ? prev.subcategoryId : ''
      const validGrp =
        Boolean(nextSubId) &&
        occupationGroups.some(
          (grp) =>
            String(grp.id) === prev.groupId &&
            String(grp.subcategory_id) === nextSubId,
        )
      return {
        ...prev,
        categoryId: nextCategoryId,
        subcategoryId: nextSubId,
        groupId: validGrp ? prev.groupId : '',
      }
    })
  }

  const handleSubcategoryChange = (nextSubcategoryId: string) => {
    clearFieldError('subcategory_id')
    clearFieldError('group_id')
    setForm((prev) => {
      const validGrp = occupationGroups.some(
        (grp) =>
          String(grp.id) === prev.groupId &&
          String(grp.subcategory_id) === nextSubcategoryId,
      )
      return {
        ...prev,
        subcategoryId: nextSubcategoryId,
        groupId: validGrp ? prev.groupId : '',
      }
    })
  }

  const updateListItem = (
    key: 'activities' | 'responsibilities',
    index: number,
    value: string,
  ) => {
    clearFieldError(key)
    setForm((prev) => {
      const nextList = [...prev[key]]
      nextList[index] = value
      return { ...prev, [key]: nextList }
    })
  }

  const addListItem = (key: 'activities' | 'responsibilities') => {
    setForm((prev) => ({ ...prev, [key]: [...prev[key], ''] }))
  }

  const removeListItem = (key: 'activities' | 'responsibilities', index: number) => {
    clearFieldError(key)
    setForm((prev) => {
      if (prev[key].length <= 1) {
        return { ...prev, [key]: [''] }
      }
      return { ...prev, [key]: prev[key].filter((_, i) => i !== index) }
    })
  }

  const updateSourceField = (
    rowId: string,
    field: keyof Omit<SourceDraftRow, 'rowId'>,
    value: string,
  ) => {
    clearFieldError('sources')
    setFieldErrors((prev) => {
      if (!prev.sourceRows?.[rowId]) return prev
      const nextRows = { ...prev.sourceRows }
      delete nextRows[rowId]
      return { ...prev, sourceRows: nextRows }
    })
    setForm((prev) => ({
      ...prev,
      sources: prev.sources.map((row) =>
        row.rowId === rowId ? { ...row, [field]: value } : row,
      ),
    }))
  }

  const addSourceRow = () => {
    setForm((prev) => ({
      ...prev,
      sources: [...prev.sources, createEmptySourceRow(nextRowSeed())],
    }))
  }

  const removeSourceRow = (rowId: string) => {
    clearFieldError('sources')
    setForm((prev) => {
      if (prev.sources.length <= 1) {
        return { ...prev, sources: [createEmptySourceRow(nextRowSeed())] }
      }
      return { ...prev, sources: prev.sources.filter((row) => row.rowId !== rowId) }
    })
  }

  const handleSelectCatalogSource = (sourceId: string) => {
    setCatalogPickKey('')
    const selected = dataSourcesCatalog.find((src) => String(src.id) === sourceId)
    if (!selected) return

    clearFieldError('sources')
    const newRow: SourceDraftRow = {
      rowId: `src-row-${nextRowSeed()}`,
      source_name: selected.source_name,
      source_type: selected.source_type ?? '',
      source_url: selected.url ?? '',
      verified_at: selected.verified_at ? selected.verified_at.slice(0, 10) : '',
    }

    setForm((prev) => {
      const hasSingleBlankRow =
        prev.sources.length === 1 &&
        !prev.sources[0].source_name.trim() &&
        !prev.sources[0].source_url.trim()
      return {
        ...prev,
        sources: hasSingleBlankRow ? [newRow] : [...prev.sources, newRow],
      }
    })
  }

  const focusValidationSummary = () => {
    requestAnimationFrame(() => {
      validationBannerRef.current?.scrollIntoView?.({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'center',
      })
    })
  }

  const handleSubmitIntent = async (intent: SubmitIntent) => {
    setNotice(null)
    const { errors, summary } = validateOccupationForm(form, intent)
    if (summary.length > 0) {
      setFieldErrors(errors)
      setSummaryErrors(summary)
      focusValidationSummary()
      return
    }

    setFieldErrors({})
    setSummaryErrors([])
    setSubmittingIntent(intent)

    const payload: AdminOccupationFormPayload = {
      code: form.code.trim(),
      slug: form.slug.trim(),
      name: form.name.trim(),
      summary: form.summary.trim() || null,
      description: form.description.trim() || null,
      category_id: resolveNumericOrStringId(form.categoryId),
      subcategory_id: resolveNumericOrStringId(form.subcategoryId),
      group_id: resolveNumericOrStringId(form.groupId),
      activities: normalizeTextItems(form.activities),
      responsibilities: normalizeTextItems(form.responsibilities),
      workplace_summary: form.workplaceSummary.trim() || null,
      sources: normalizeSourceInputs(form.sources),
      publication_status: intent,
    }

    try {
      const response =
        isEditMode && id
          ? await adminApi.updateOccupation(id, payload)
          : await adminApi.createOccupation(payload)

      const updated = response.data
      const nextStatus: PublicationStatus = updated.publication_status ?? intent
      setPublicationStatus(nextStatus)
      setDetailSnapshot(updated)

      const successNotice: NonNullable<LocationNoticeState['notice']> =
        intent === 'Review'
          ? {
              tone: 'success',
              title: 'Profesi dikirim ke antrean review.',
              description:
                response.message ||
                'Status publikasi diperbarui menjadi Review untuk proses kurasi di A14.',
            }
          : {
              tone: 'success',
              title: 'Draft profesi berhasil disimpan.',
              description:
                response.message ||
                'Perubahan master profesi tersimpan sebagai Draft dan belum dipublikasikan ke pengguna.',
            }

      setNotice(successNotice)

      if (!isEditMode && updated?.id !== undefined && updated?.id !== null) {
        navigate(buildPath.adminOccupationEdit(updated.id), {
          replace: true,
          state: { notice: successNotice } satisfies LocationNoticeState,
        })
        return
      }
    } catch (err) {
      const apiError = normalizeUnknownError(err)
      if (apiError.kind === 'validation') {
        const mapped = mapApiValidationErrors(apiError)
        setFieldErrors(mapped.errors)
        setSummaryErrors(mapped.summary)
      } else {
        setSummaryErrors([
          apiError.request_id
            ? `${apiError.message} (ID Referensi: ${apiError.request_id})`
            : apiError.message,
        ])
      }
      focusValidationSummary()
    } finally {
      setSubmittingIntent(null)
    }
  }

  const handleConfirmArchive = async () => {
    if (!id) return
    setIsArchiving(true)
    setNotice(null)
    setSummaryErrors([])
    try {
      const res = await adminApi.archiveOccupation(id)
      setPublicationStatus(res.data?.publication_status ?? 'Archived')
      if (res.data) {
        setDetailSnapshot(res.data)
      }
      setArchiveDialogOpen(false)
      setNotice({
        tone: 'success',
        title: 'Profesi berhasil diarsipkan.',
        description:
          'Profesi ini tidak dihapus secara permanen dan tidak akan muncul pada katalog publik maupun kandidat matching baru.',
      })
    } catch (err) {
      const apiError = normalizeUnknownError(err)
      setArchiveDialogOpen(false)
      setSummaryErrors([apiError.message])
      focusValidationSummary()
    } finally {
      setIsArchiving(false)
    }
  }

  if (loadStatus === 'loading') {
    return <FormPageSkeleton />
  }

  if (loadStatus === 'error' && loadError) {
    if (loadError.kind === 'not_found') {
      return (
        <NotFoundState
          title="Profesi Tidak Ditemukan"
          message="Data profesi yang ingin Anda ubah tidak tersedia atau telah dipindahkan."
          backTo={ROUTES.ADMIN_OCCUPATIONS}
          backLabel="Kembali ke Daftar Profesi"
        />
      )
    }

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
        title="Gagal Memuat Detail Profesi"
        message={loadError.message}
        requestId={loadError.request_id}
        onRetry={() => setReloadTick((tick) => tick + 1)}
        secondaryAction={
          <Button asChild variant="secondary" size="sm">
            <Link to={ROUTES.ADMIN_OCCUPATIONS}>Kembali ke Daftar Profesi</Link>
          </Button>
        }
      />
    )
  }

  const pageHeading = isEditMode
    ? detailSnapshot?.name || 'Edit Master Profesi'
    : 'Tambah Profesi Baru'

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
            { label: 'Manajemen Profesi', to: ROUTES.ADMIN_OCCUPATIONS },
            { label: isEditMode ? 'Edit Profesi' : 'Tambah Profesi Baru' },
          ]}
        />

        <div className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-strong">
                A04 · Form Master Profesi
              </span>
              <StatusLabel status={publicationStatus} />
              {isEditMode && detailSnapshot?.code && (
                <span className="rounded-md border border-border bg-surface px-2 py-0.5 font-mono text-xs text-text-muted">
                  {detailSnapshot.code}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              {pageHeading}
            </h1>
            <p className="max-w-3xl text-sm text-text-muted">
              Lengkapi identitas profesi, relasi taksonomi, uraian pekerjaan,
              lingkungan kerja, serta sumber referensi yang dapat ditelusuri.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.ADMIN_OCCUPATIONS}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Kembali ke Daftar Profesi
              </Link>
            </Button>
            {isEditMode && id && (
              <Button asChild variant="secondary" size="sm">
                <Link to={buildPath.adminOccupationRequirements(id)}>
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                  Kelola Persyaratan
                </Link>
              </Button>
            )}
            {publicationStatus === 'Review' && (
              <Button asChild variant="ghost" size="sm">
                <Link to={ROUTES.ADMIN_REVIEW}>
                  Lihat Antrean Review
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            )}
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

      {taxonomyError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-lg border border-warning/35 bg-warning-bg px-4 py-3 text-sm text-warning sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-0.5">
            <p className="font-semibold">
              Daftar taksonomi belum berhasil dimuat dari server.
            </p>
            <p className="text-xs opacity-90">{taxonomyError.message}</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            isLoading={isReloadingTaxonomy}
            loadingText="Memuat..."
            onClick={() => {
              void handleRetryTaxonomy()
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Muat Ulang Taksonomi
          </Button>
        </div>
      )}

      <div ref={validationBannerRef}>
        <ValidationSummary
          title="Periksa beberapa isian profesi berikut sebelum melanjutkan:"
          errors={summaryErrors}
        />
      </div>

      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void handleSubmitIntent('Review')
        }}
        className="space-y-6"
      >
        {/* Bagian 1: Identitas Profesi */}
        <Card>
          <CardHeader>
            <CardTitle>1. Identitas Profesi</CardTitle>
            <CardDescription>
              Kode, slug URL, dan ringkasan editorial untuk mengenali profesi pada
              direktori dan kurasi.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                id="occupation-name"
                label="Nama Profesi"
                required
                helperText="Gunakan nama profesi standar dalam Bahasa Indonesia yang jelas."
                error={fieldErrors.name}
              >
                <Input
                  id="occupation-name"
                  value={form.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Contoh: Analis Data Kesehatan"
                  error={Boolean(fieldErrors.name)}
                  disabled={isBusy}
                />
              </FormField>

              <FormField
                id="occupation-code"
                label="Kode Profesi"
                required
                helperText="Kode unik master profesi (maksimal 60 karakter)."
                error={fieldErrors.code}
              >
                <Input
                  id="occupation-code"
                  value={form.code}
                  onChange={(e) => {
                    clearFieldError('code')
                    setForm((prev) => ({ ...prev, code: e.target.value }))
                  }}
                  placeholder="Contoh: OCC-DAT-01"
                  error={Boolean(fieldErrors.code)}
                  disabled={isBusy}
                />
              </FormField>
            </div>

            <FormField
              id="occupation-slug"
              label="Slug URL"
              required
              helperText="Digunakan sebagai pengenal rute publik (huruf kecil dan tanda hubung)."
              error={fieldErrors.slug}
            >
              <Input
                id="occupation-slug"
                value={form.slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                placeholder="contoh: analis-data-kesehatan"
                error={Boolean(fieldErrors.slug)}
                disabled={isBusy}
              />
            </FormField>

            <FormField
              id="occupation-summary"
              label="Ringkasan Singkat"
              helperText="Wajib diisi saat mengirim review; opsional saat menyimpan draft."
              error={fieldErrors.summary}
            >
              <Textarea
                id="occupation-summary"
                rows={3}
                value={form.summary}
                onChange={(e) => {
                  clearFieldError('summary')
                  setForm((prev) => ({ ...prev, summary: e.target.value }))
                }}
                placeholder="Ringkasan peran utama dan nilai profesi dalam 1–2 kalimat."
                error={Boolean(fieldErrors.summary)}
                disabled={isBusy}
              />
            </FormField>
          </CardContent>
        </Card>

        {/* Bagian 2: Taksonomi Induk */}
        <Card>
          <CardHeader>
            <CardTitle>2. Taksonomi Induk</CardTitle>
            <CardDescription>
              Hubungkan profesi ke kategori bidang, subkategori, dan grup profesi
              secara berjenjang. Mengubah induk akan menyesuaikan pilihan anak.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <FormField
              id="occupation-category"
              label="Kategori Bidang"
              required
              error={fieldErrors.category_id}
            >
              <Select
                id="occupation-category"
                value={form.categoryId}
                onValueChange={handleCategoryChange}
                options={categoryOptions}
                placeholder={
                  categoryOptions.length > 0
                    ? 'Pilih kategori bidang'
                    : 'Belum ada kategori tersedia'
                }
                disabled={isBusy || categoryOptions.length === 0}
                error={Boolean(fieldErrors.category_id)}
              />
            </FormField>

            <FormField
              id="occupation-subcategory"
              label="Subkategori"
              required
              helperText={
                !form.categoryId
                  ? 'Pilih kategori bidang terlebih dahulu.'
                  : subcategoryOptions.length === 0
                    ? 'Belum ada subkategori pada kategori ini.'
                    : undefined
              }
              error={fieldErrors.subcategory_id}
            >
              <Select
                id="occupation-subcategory"
                value={form.subcategoryId}
                onValueChange={handleSubcategoryChange}
                options={subcategoryOptions}
                placeholder={
                  !form.categoryId
                    ? 'Pilih kategori dahulu'
                    : subcategoryOptions.length > 0
                      ? 'Pilih subkategori'
                      : 'Tidak ada subkategori'
                }
                disabled={isBusy || !form.categoryId || subcategoryOptions.length === 0}
                error={Boolean(fieldErrors.subcategory_id)}
              />
            </FormField>

            <FormField
              id="occupation-group"
              label="Grup Profesi"
              required
              helperText={
                !form.subcategoryId
                  ? 'Pilih subkategori terlebih dahulu.'
                  : groupOptions.length === 0
                    ? 'Belum ada grup profesi pada subkategori ini.'
                    : undefined
              }
              error={fieldErrors.group_id}
            >
              <Select
                id="occupation-group"
                value={form.groupId}
                onValueChange={(value) => {
                  clearFieldError('group_id')
                  setForm((prev) => ({ ...prev, groupId: value }))
                }}
                options={groupOptions}
                placeholder={
                  !form.subcategoryId
                    ? 'Pilih subkategori dahulu'
                    : groupOptions.length > 0
                      ? 'Pilih grup profesi'
                      : 'Tidak ada grup profesi'
                }
                disabled={isBusy || !form.subcategoryId || groupOptions.length === 0}
                error={Boolean(fieldErrors.group_id)}
              />
            </FormField>
          </CardContent>
        </Card>

        {/* Bagian 3: Deskripsi, Aktivitas, Tanggung Jawab & Lingkungan Kerja */}
        <Card>
          <CardHeader>
            <CardTitle>
              3. Deskripsi, Aktivitas, Tanggung Jawab &amp; Lingkungan Kerja
            </CardTitle>
            <CardDescription>
              Penjelasan komprehensif mengenai pekerjaan sehari-hari serta konteks
              lingkungan kerja profesi.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <FormField
              id="occupation-description"
              label="Deskripsi Profesi"
              helperText="Wajib diisi saat mengirim review."
              error={fieldErrors.description}
            >
              <Textarea
                id="occupation-description"
                rows={4}
                value={form.description}
                onChange={(e) => {
                  clearFieldError('description')
                  setForm((prev) => ({ ...prev, description: e.target.value }))
                }}
                placeholder="Uraikan ruang lingkup peran, tujuan pekerjaan, dan konteks kolaborasi lintas tim."
                error={Boolean(fieldErrors.description)}
                disabled={isBusy}
              />
            </FormField>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Aktivitas */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-navy">Aktivitas Utama</p>
                    <p className="text-xs text-text-muted">
                      Minimal 1 aktivitas saat mengirim review.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => addListItem('activities')}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Tambah Aktivitas
                  </Button>
                </div>

                {fieldErrors.activities && (
                  <p role="alert" className="text-xs font-medium text-danger">
                    {fieldErrors.activities}
                  </p>
                )}

                <div className="space-y-2.5">
                  {form.activities.map((activity, index) => (
                    <div
                      key={`activity-item-${index}`}
                      className="flex items-center gap-2"
                    >
                      <Input
                        id={`occupation-activity-${index}`}
                        aria-label={`Aktivitas ${index + 1}`}
                        value={activity}
                        onChange={(e) =>
                          updateListItem('activities', index, e.target.value)
                        }
                        placeholder={`Aktivitas utama #${index + 1}`}
                        error={Boolean(fieldErrors.activities)}
                        disabled={isBusy}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus aktivitas ${index + 1}`}
                        disabled={isBusy}
                        onClick={() => removeListItem('activities', index)}
                      >
                        <Trash2 className="h-4 w-4 text-text-muted" aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tanggung Jawab */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-navy">
                      Tanggung Jawab Utama
                    </p>
                    <p className="text-xs text-text-muted">
                      Minimal 1 tanggung jawab saat mengirim review.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => addListItem('responsibilities')}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Tambah Tanggung Jawab
                  </Button>
                </div>

                {fieldErrors.responsibilities && (
                  <p role="alert" className="text-xs font-medium text-danger">
                    {fieldErrors.responsibilities}
                  </p>
                )}

                <div className="space-y-2.5">
                  {form.responsibilities.map((responsibility, index) => (
                    <div
                      key={`responsibility-item-${index}`}
                      className="flex items-center gap-2"
                    >
                      <Input
                        id={`occupation-responsibility-${index}`}
                        aria-label={`Tanggung jawab ${index + 1}`}
                        value={responsibility}
                        onChange={(e) =>
                          updateListItem('responsibilities', index, e.target.value)
                        }
                        placeholder={`Tanggung jawab utama #${index + 1}`}
                        error={Boolean(fieldErrors.responsibilities)}
                        disabled={isBusy}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus tanggung jawab ${index + 1}`}
                        disabled={isBusy}
                        onClick={() => removeListItem('responsibilities', index)}
                      >
                        <Trash2 className="h-4 w-4 text-text-muted" aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <FormField
              id="occupation-workplace-summary"
              label="Ringkasan Lingkungan Kerja"
              helperText="Jelaskan kondisi tempat kerja, pola kerja, atau kolaborasi (bukan lowongan)."
              error={fieldErrors.workplace_summary}
            >
              <Textarea
                id="occupation-workplace-summary"
                rows={3}
                value={form.workplaceSummary}
                onChange={(e) => {
                  clearFieldError('workplace_summary')
                  setForm((prev) => ({
                    ...prev,
                    workplaceSummary: e.target.value,
                  }))
                }}
                placeholder="Contoh: Bekerja secara kolaboratif di lingkungan rumah sakit, laboratorium data, atau secara hybrid bersama tim klinis."
                error={Boolean(fieldErrors.workplace_summary)}
                disabled={isBusy}
              />
            </FormField>
          </CardContent>
        </Card>

        {/* Bagian 4: Sumber Referensi */}
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <CardTitle>4. Sumber Referensi &amp; Verifikasi</CardTitle>
              <CardDescription>
                Setiap data profesi harus dapat ditelusuri sumbernya sebelum
                dikirim ke antrean review.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isBusy}
              onClick={addSourceRow}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Tambah Sumber Referensi
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {catalogOptions.length > 0 && (
              <div className="rounded-lg border border-border bg-surface-muted/50 p-3.5">
                <FormField
                  id="occupation-source-catalog"
                  label="Ambil dari Katalog Sumber Referensi"
                  optional
                  helperText="Memilih item akan menambahkan rujukan dari master sumber ke daftar di bawah."
                >
                  <Select
                    id="occupation-source-catalog"
                    value={catalogPickKey}
                    onValueChange={handleSelectCatalogSource}
                    options={catalogOptions}
                    placeholder="Pilih sumber referensi dari katalog..."
                    disabled={isBusy}
                  />
                </FormField>
              </div>
            )}

            {fieldErrors.sources && (
              <p role="alert" className="text-xs font-medium text-danger">
                {fieldErrors.sources}
              </p>
            )}

            <div className="space-y-4">
              {form.sources.map((row, index) => {
                const rowError = fieldErrors.sourceRows?.[row.rowId]
                return (
                  <div
                    key={row.rowId}
                    className="space-y-3 rounded-lg border border-border bg-bg/40 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-navy">
                        Sumber #{index + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Hapus sumber ${index + 1}`}
                        disabled={isBusy}
                        onClick={() => removeSourceRow(row.rowId)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Hapus
                      </Button>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <FormField
                        id={`source-name-${index}`}
                        label="Nama Sumber"
                        helperText="Nama dokumen, standar kompetensi, atau lembaga rujukan."
                        error={rowError?.source_name}
                      >
                        <Input
                          id={`source-name-${index}`}
                          value={row.source_name}
                          onChange={(e) =>
                            updateSourceField(row.rowId, 'source_name', e.target.value)
                          }
                          placeholder="Contoh: SKKNI Bidang Data & Analitik"
                          error={Boolean(rowError?.source_name)}
                          disabled={isBusy}
                        />
                      </FormField>

                      <FormField
                        id={`source-type-${index}`}
                        label="Jenis Sumber"
                        optional
                      >
                        <Input
                          id={`source-type-${index}`}
                          value={row.source_type}
                          onChange={(e) =>
                            updateSourceField(row.rowId, 'source_type', e.target.value)
                          }
                          placeholder="Contoh: Regulasi Pemerintah / Riset Industri"
                          disabled={isBusy}
                        />
                      </FormField>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <FormField
                        id={`source-url-${index}`}
                        label="URL Sumber"
                        optional
                        error={rowError?.source_url}
                      >
                        <Input
                          id={`source-url-${index}`}
                          type="url"
                          value={row.source_url}
                          onChange={(e) =>
                            updateSourceField(row.rowId, 'source_url', e.target.value)
                          }
                          placeholder="https://..."
                          error={Boolean(rowError?.source_url)}
                          disabled={isBusy}
                        />
                      </FormField>

                      <FormField
                        id={`source-verified-${index}`}
                        label="Tanggal Verifikasi"
                        optional
                      >
                        <Input
                          id={`source-verified-${index}`}
                          type="date"
                          value={row.verified_at}
                          onChange={(e) =>
                            updateSourceField(row.rowId, 'verified_at', e.target.value)
                          }
                          disabled={isBusy}
                        />
                      </FormField>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Action Bar */}
        <Card>
          <CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1 text-xs text-text-muted">
              <p className="font-medium text-navy">Pilihan penyimpanan profesi</p>
              <p>
                <strong>Simpan sebagai Draft</strong> menyimpan progres tanpa
                menerbitkannya. <strong>Kirim untuk Review</strong> meneruskan data
                lengkap ke antrean kurasi (A14).
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              {isEditMode && publicationStatus !== 'Archived' && (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-danger hover:bg-danger-bg hover:text-danger"
                  disabled={isBusy}
                  onClick={() => setArchiveDialogOpen(true)}
                >
                  <Archive className="h-4 w-4" aria-hidden="true" />
                  Arsipkan Profesi
                </Button>
              )}

              <Button
                asChild
                variant="ghost"
                className={isBusy ? 'pointer-events-none opacity-55' : undefined}
              >
                <Link to={ROUTES.ADMIN_OCCUPATIONS}>Batal</Link>
              </Button>

              <Button
                type="button"
                variant="secondary"
                disabled={isBusy}
                isLoading={submittingIntent === 'Draft'}
                loadingText="Menyimpan Draft..."
                onClick={() => {
                  void handleSubmitIntent('Draft')
                }}
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                Simpan sebagai Draft
              </Button>

              <Button
                type="submit"
                variant="primary"
                disabled={isBusy}
                isLoading={submittingIntent === 'Review'}
                loadingText="Mengirim Review..."
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                Kirim untuk Review
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      <ConfirmDialog
        open={archiveDialogOpen}
        onOpenChange={setArchiveDialogOpen}
        title="Arsipkan Profesi Ini?"
        description="Profesi yang diarsipkan tidak dihapus permanen, namun tidak akan tersedia pada katalog publik maupun kandidat matching baru."
        confirmLabel="Ya, Arsipkan Profesi"
        cancelLabel="Batal"
        tone="danger"
        isSubmitting={isArchiving}
        onConfirm={handleConfirmArchive}
      />
    </motion.div>
  )
}

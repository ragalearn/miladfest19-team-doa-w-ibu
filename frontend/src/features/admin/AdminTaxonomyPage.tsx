import { motion } from 'motion/react'
import {
  Archive,
  ChevronRight,
  FolderTree,
  Pencil,
  Plus,
  RefreshCw,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ApiClientError,
  adminApi,
  flattenValidationErrors,
  getFieldError,
  normalizeUnknownError,
} from '@/api'
import {
  Badge,
  Button,
  Card,
  CardContent,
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
  Tabs,
  Textarea,
  ValidationSummary,
  type DataColumn,
  type SelectOption,
  type TabItem,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import type { CareerPathStatusKey } from '@/config/status'
import type { OpaqueId, PaginationMeta, ValidationErrors } from '@/types/api'
import type {
  CategoryDto,
  OccupationGroupDto,
  PublicationStatus,
  SubcategoryDto,
} from '@/types/taxonomy'

type TaxonomyLevel = 'category' | 'subcategory' | 'group'

const DEFAULT_PER_PAGE = 20
const ALL_FILTER = 'all'

const PUBLICATION_STATUS_OPTIONS: readonly SelectOption[] = [
  { value: 'Draft', label: 'Draft' },
  { value: 'Review', label: 'Review' },
  { value: 'Published', label: 'Published' },
  { value: 'Archived', label: 'Archived' },
] as const

const STATUS_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: ALL_FILTER, label: 'Semua status' },
  ...PUBLICATION_STATUS_OPTIONS,
] as const

interface CollectionState<T> {
  requestKey: string
  status: 'success' | 'error'
  items: T[]
  meta: PaginationMeta
  error: ApiClientError | null
}

interface TaxonomyFormState {
  open: boolean
  level: TaxonomyLevel
  mode: 'create' | 'edit'
  targetId: OpaqueId | null
  parentId: string
  code: string
  name: string
  description: string
  publicationStatus: PublicationStatus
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

function normalizePublicationStatus(raw?: string | null): PublicationStatus {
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

function getSubcategoryParentId(sub: SubcategoryDto): string {
  const id = sub.category_id ?? sub.parent_id
  return id !== undefined && id !== null ? String(id) : ''
}

function validateTaxonomyForm(state: TaxonomyFormState): ValidationErrors {
  const errors: ValidationErrors = {}

  if (state.level === 'subcategory' && !state.parentId.trim()) {
    errors.category_id = ['Kategori induk wajib dipilih.']
  }

  if (state.level === 'group' && !state.parentId.trim()) {
    errors.subcategory_id = ['Subkategori induk wajib dipilih.']
  }

  const trimmedCode = state.code.trim()
  if (!trimmedCode) {
    errors.code = ['Kode wajib diisi.']
  } else if (trimmedCode.length > 60) {
    errors.code = ['Kode maksimal 60 karakter.']
  }

  const trimmedName = state.name.trim()
  if (!trimmedName) {
    errors.name = ['Nama wajib diisi.']
  } else if (trimmedName.length > 255) {
    errors.name = ['Nama maksimal 255 karakter.']
  }

  return errors
}

function normalizeMeta(
  meta: PaginationMeta | undefined,
  page: number,
  itemCount: number,
): PaginationMeta {
  return {
    current_page: meta?.current_page ?? page,
    per_page: meta?.per_page ?? DEFAULT_PER_PAGE,
    total: meta?.total ?? itemCount,
    last_page:
      meta?.last_page ??
      Math.max(1, Math.ceil((meta?.total ?? itemCount) / DEFAULT_PER_PAGE)),
  }
}

function levelLabel(level: TaxonomyLevel): string {
  switch (level) {
    case 'category':
      return 'Kategori'
    case 'subcategory':
      return 'Subkategori'
    case 'group':
      return 'Grup Profesi'
  }
}

/**
 * A02 — Admin Career Category / Taxonomy Management (/admin/taksonomi).
 * Supports hierarchy view and CRUD/archive strictly per DOC-04 §11.1:
 * - Categories: list, create, update, archive (ConfirmDialog)
 * - Subcategories: list, create, update (parent category relation validated)
 * - Occupation Groups: list, create, update (parent subcategory relation validated)
 */
export function AdminTaxonomyPage() {
  const [activeTab, setActiveTab] = useState<TaxonomyLevel>('category')

  // Filters & Pagination per hierarchy level
  const [catDraftSearch, setCatDraftSearch] = useState('')
  const [catSearch, setCatSearch] = useState('')
  const [catStatusFilter, setCatStatusFilter] = useState(ALL_FILTER)
  const [catPage, setCatPage] = useState(1)

  const [subDraftSearch, setSubDraftSearch] = useState('')
  const [subSearch, setSubSearch] = useState('')
  const [subCategoryFilter, setSubCategoryFilter] = useState(ALL_FILTER)
  const [subStatusFilter, setSubStatusFilter] = useState(ALL_FILTER)
  const [subPage, setSubPage] = useState(1)

  const [grpDraftSearch, setGrpDraftSearch] = useState('')
  const [grpSearch, setGrpSearch] = useState('')
  const [grpSubcategoryFilter, setGrpSubcategoryFilter] = useState(ALL_FILTER)
  const [grpStatusFilter, setGrpStatusFilter] = useState(ALL_FILTER)
  const [grpPage, setGrpPage] = useState(1)

  const [reloadTick, setReloadTick] = useState(0)

  // Dynamic parent reference lists for select filters & form relations
  const [parentCategories, setParentCategories] = useState<CategoryDto[]>([])
  const [parentSubcategories, setParentSubcategories] = useState<SubcategoryDto[]>(
    [],
  )

  const catRequestKey = `${catSearch}::${catStatusFilter}::${catPage}::${reloadTick}`
  const subRequestKey = `${subSearch}::${subCategoryFilter}::${subStatusFilter}::${subPage}::${reloadTick}`
  const grpRequestKey = `${grpSearch}::${grpSubcategoryFilter}::${grpStatusFilter}::${grpPage}::${reloadTick}`

  const [catState, setCatState] = useState<CollectionState<CategoryDto> | null>(
    null,
  )
  const [subState, setSubState] =
    useState<CollectionState<SubcategoryDto> | null>(null)
  const [grpState, setGrpState] =
    useState<CollectionState<OccupationGroupDto> | null>(null)

  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: 'success' | 'info' | 'warning'
    title: string
    description?: string
  } | null>(null)

  // Modal Create / Edit Form state
  const [formState, setFormState] = useState<TaxonomyFormState>({
    open: false,
    level: 'category',
    mode: 'create',
    targetId: null,
    parentId: '',
    code: '',
    name: '',
    description: '',
    publicationStatus: 'Draft',
  })
  const [formFieldErrors, setFormFieldErrors] = useState<ValidationErrors>({})
  const [formSubmitError, setFormSubmitError] = useState<{
    message: string
    requestId: string | null
  } | null>(null)
  const [isFormSubmitting, setIsFormSubmitting] = useState(false)

  // Archive Confirmation state (defined in DOC-04 ONLY for Category)
  const [archiveTarget, setArchiveTarget] = useState<CategoryDto | null>(null)
  const [isArchiving, setIsArchiving] = useState(false)
  const [archiveError, setArchiveError] = useState<{
    message: string
    requestId: string | null
  } | null>(null)

  // Fetch parent reference collections for dropdown labels & modal selectors
  useEffect(() => {
    const controller = new AbortController()
    adminApi
      .getCategories({ per_page: 100 }, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setParentCategories(Array.isArray(res.data) ? res.data : [])
        }
      })
      .catch(() => {
        // Primary level error banner handles backend availability
      })

    adminApi
      .getSubcategories({ per_page: 100 }, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setParentSubcategories(Array.isArray(res.data) ? res.data : [])
        }
      })
      .catch(() => {
        // Primary level error banner handles backend availability
      })

    return () => controller.abort()
  }, [reloadTick])

  // Fetch Categories table
  useEffect(() => {
    const controller = new AbortController()
    adminApi
      .getCategories(
        {
          search: catSearch || undefined,
          publication_status:
            catStatusFilter !== ALL_FILTER ? catStatusFilter : undefined,
          page: catPage,
          per_page: DEFAULT_PER_PAGE,
        },
        controller.signal,
      )
      .then((res) => {
        if (controller.signal.aborted) {
          return
        }
        const items = Array.isArray(res.data) ? res.data : []
        setCatState({
          requestKey: catRequestKey,
          status: 'success',
          items,
          meta: normalizeMeta(res.meta, catPage, items.length),
          error: null,
        })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        setCatState({
          requestKey: catRequestKey,
          status: 'error',
          items: [],
          meta: normalizeMeta(undefined, catPage, 0),
          error: normalizeUnknownError(err),
        })
      })

    return () => controller.abort()
  }, [catPage, catRequestKey, catSearch, catStatusFilter])

  // Fetch Subcategories table
  useEffect(() => {
    const controller = new AbortController()
    adminApi
      .getSubcategories(
        {
          search: subSearch || undefined,
          category_id:
            subCategoryFilter !== ALL_FILTER ? subCategoryFilter : undefined,
          publication_status:
            subStatusFilter !== ALL_FILTER ? subStatusFilter : undefined,
          page: subPage,
          per_page: DEFAULT_PER_PAGE,
        },
        controller.signal,
      )
      .then((res) => {
        if (controller.signal.aborted) {
          return
        }
        const items = Array.isArray(res.data) ? res.data : []
        setSubState({
          requestKey: subRequestKey,
          status: 'success',
          items,
          meta: normalizeMeta(res.meta, subPage, items.length),
          error: null,
        })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        setSubState({
          requestKey: subRequestKey,
          status: 'error',
          items: [],
          meta: normalizeMeta(undefined, subPage, 0),
          error: normalizeUnknownError(err),
        })
      })

    return () => controller.abort()
  }, [
    subCategoryFilter,
    subPage,
    subRequestKey,
    subSearch,
    subStatusFilter,
  ])

  // Fetch Occupation Groups table
  useEffect(() => {
    const controller = new AbortController()
    adminApi
      .getOccupationGroups(
        {
          search: grpSearch || undefined,
          subcategory_id:
            grpSubcategoryFilter !== ALL_FILTER
              ? grpSubcategoryFilter
              : undefined,
          publication_status:
            grpStatusFilter !== ALL_FILTER ? grpStatusFilter : undefined,
          page: grpPage,
          per_page: DEFAULT_PER_PAGE,
        },
        controller.signal,
      )
      .then((res) => {
        if (controller.signal.aborted) {
          return
        }
        const items = Array.isArray(res.data) ? res.data : []
        setGrpState({
          requestKey: grpRequestKey,
          status: 'success',
          items,
          meta: normalizeMeta(res.meta, grpPage, items.length),
          error: null,
        })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        setGrpState({
          requestKey: grpRequestKey,
          status: 'error',
          items: [],
          meta: normalizeMeta(undefined, grpPage, 0),
          error: normalizeUnknownError(err),
        })
      })

    return () => controller.abort()
  }, [
    grpPage,
    grpRequestKey,
    grpSearch,
    grpStatusFilter,
    grpSubcategoryFilter,
  ])

  const triggerReloadAll = useCallback(() => {
    setReloadTick((prev) => prev + 1)
  }, [])

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const c of parentCategories) {
      map.set(String(c.id), c.name)
    }
    if (catState?.status === 'success') {
      for (const c of catState.items) {
        map.set(String(c.id), c.name)
      }
    }
    return map
  }, [catState, parentCategories])

  const subcategoryNameMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const s of parentSubcategories) {
      map.set(String(s.id), s.name)
    }
    if (subState?.status === 'success') {
      for (const s of subState.items) {
        map.set(String(s.id), s.name)
      }
    }
    return map
  }, [parentSubcategories, subState])

  const categoryFilterOptions = useMemo<SelectOption[]>(() => {
    const dynamic = Array.from(categoryNameMap.entries()).map(([value, label]) => ({
      value,
      label,
    }))
    if (
      subCategoryFilter !== ALL_FILTER &&
      !dynamic.some((opt) => opt.value === subCategoryFilter)
    ) {
      dynamic.unshift({
        value: subCategoryFilter,
        label: `Kategori #${subCategoryFilter}`,
      })
    }
    return [{ value: ALL_FILTER, label: 'Semua kategori induk' }, ...dynamic]
  }, [categoryNameMap, subCategoryFilter])

  const subcategoryFilterOptions = useMemo<SelectOption[]>(() => {
    const dynamic = Array.from(subcategoryNameMap.entries()).map(
      ([value, label]) => ({
        value,
        label,
      }),
    )
    if (
      grpSubcategoryFilter !== ALL_FILTER &&
      !dynamic.some((opt) => opt.value === grpSubcategoryFilter)
    ) {
      dynamic.unshift({
        value: grpSubcategoryFilter,
        label: `Subkategori #${grpSubcategoryFilter}`,
      })
    }
    return [{ value: ALL_FILTER, label: 'Semua subkategori induk' }, ...dynamic]
  }, [grpSubcategoryFilter, subcategoryNameMap])

  const formParentOptions = useMemo<SelectOption[]>(() => {
    if (formState.level === 'subcategory') {
      const options = Array.from(categoryNameMap.entries()).map(
        ([value, label]) => ({ value, label }),
      )
      if (
        formState.parentId &&
        !options.some((opt) => opt.value === formState.parentId)
      ) {
        options.unshift({
          value: formState.parentId,
          label: `Kategori #${formState.parentId}`,
        })
      }
      return options
    }
    if (formState.level === 'group') {
      const options = Array.from(subcategoryNameMap.entries()).map(
        ([value, label]) => ({ value, label }),
      )
      if (
        formState.parentId &&
        !options.some((opt) => opt.value === formState.parentId)
      ) {
        options.unshift({
          value: formState.parentId,
          label: `Subkategori #${formState.parentId}`,
        })
      }
      return options
    }
    return []
  }, [
    categoryNameMap,
    formState.level,
    formState.parentId,
    subcategoryNameMap,
  ])

  const openCreateModal = useCallback(
    (level: TaxonomyLevel) => {
      const defaultParent =
        level === 'subcategory' && subCategoryFilter !== ALL_FILTER
          ? subCategoryFilter
          : level === 'group' && grpSubcategoryFilter !== ALL_FILTER
            ? grpSubcategoryFilter
            : ''

      setFormFieldErrors({})
      setFormSubmitError(null)
      setFormState({
        open: true,
        level,
        mode: 'create',
        targetId: null,
        parentId: defaultParent,
        code: '',
        name: '',
        description: '',
        publicationStatus: 'Draft',
      })
    },
    [grpSubcategoryFilter, subCategoryFilter],
  )

  const openEditCategory = useCallback((row: CategoryDto) => {
    setFormFieldErrors({})
    setFormSubmitError(null)
    setFormState({
      open: true,
      level: 'category',
      mode: 'edit',
      targetId: row.id,
      parentId: '',
      code: row.code,
      name: row.name,
      description: row.description ?? '',
      publicationStatus: normalizePublicationStatus(row.publication_status),
    })
  }, [])

  const openEditSubcategory = useCallback((row: SubcategoryDto) => {
    setFormFieldErrors({})
    setFormSubmitError(null)
    setFormState({
      open: true,
      level: 'subcategory',
      mode: 'edit',
      targetId: row.id,
      parentId: getSubcategoryParentId(row),
      code: row.code,
      name: row.name,
      description: row.description ?? '',
      publicationStatus: normalizePublicationStatus(row.publication_status),
    })
  }, [])

  const openEditGroup = useCallback((row: OccupationGroupDto) => {
    setFormFieldErrors({})
    setFormSubmitError(null)
    setFormState({
      open: true,
      level: 'group',
      mode: 'edit',
      targetId: row.id,
      parentId: String(row.subcategory_id),
      code: row.code,
      name: row.name,
      description: row.description ?? '',
      publicationStatus: normalizePublicationStatus(row.publication_status),
    })
  }, [])

  const handleFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isFormSubmitting) {
      return
    }

    const clientErrors = validateTaxonomyForm(formState)
    if (Object.keys(clientErrors).length > 0) {
      setFormFieldErrors(clientErrors)
      setFormSubmitError(null)
      return
    }

    setFormFieldErrors({})
    setFormSubmitError(null)
    setIsFormSubmitting(true)

    const trimmedCode = formState.code.trim()
    const trimmedName = formState.name.trim()
    const trimmedDesc = formState.description.trim()
    const descriptionValue = trimmedDesc.length > 0 ? trimmedDesc : null

    try {
      if (formState.level === 'category') {
        if (formState.mode === 'create') {
          await adminApi.createCategory({
            code: trimmedCode,
            name: trimmedName,
            description: descriptionValue,
            publication_status: formState.publicationStatus,
          })
        } else if (formState.targetId !== null) {
          await adminApi.updateCategory(formState.targetId, {
            code: trimmedCode,
            name: trimmedName,
            description: descriptionValue,
            publication_status: formState.publicationStatus,
          })
        }
      } else if (formState.level === 'subcategory') {
        if (formState.mode === 'create') {
          await adminApi.createSubcategory({
            category_id: formState.parentId,
            code: trimmedCode,
            name: trimmedName,
            description: descriptionValue,
            publication_status: formState.publicationStatus,
          })
        } else if (formState.targetId !== null) {
          await adminApi.updateSubcategory(formState.targetId, {
            category_id: formState.parentId,
            code: trimmedCode,
            name: trimmedName,
            description: descriptionValue,
            publication_status: formState.publicationStatus,
          })
        }
      } else {
        if (formState.mode === 'create') {
          await adminApi.createOccupationGroup({
            subcategory_id: formState.parentId,
            code: trimmedCode,
            name: trimmedName,
            description: descriptionValue,
            publication_status: formState.publicationStatus,
          })
        } else if (formState.targetId !== null) {
          await adminApi.updateOccupationGroup(formState.targetId, {
            subcategory_id: formState.parentId,
            code: trimmedCode,
            name: trimmedName,
            description: descriptionValue,
            publication_status: formState.publicationStatus,
          })
        }
      }

      const verb = formState.mode === 'create' ? 'ditambahkan' : 'diperbarui'
      setFormState((prev) => ({ ...prev, open: false }))
      setFeedbackBanner({
        tone: 'success',
        title: `${levelLabel(formState.level)} berhasil ${verb}`,
        description: `${trimmedName} (${trimmedCode}) telah disimpan.`,
      })
      triggerReloadAll()
    } catch (err: unknown) {
      const apiErr = normalizeUnknownError(err)
      if (apiErr.kind === 'validation' && Object.keys(apiErr.errors).length > 0) {
        setFormFieldErrors(apiErr.errors)
        setFormSubmitError(null)
      } else if (apiErr.kind === 'not_found') {
        setFormSubmitError({
          message: `${levelLabel(formState.level)} tidak ditemukan di server. Muat ulang data sebelum mencoba lagi.`,
          requestId: apiErr.request_id,
        })
      } else {
        setFormSubmitError({
          message: apiErr.message,
          requestId: apiErr.request_id,
        })
      }
    } finally {
      setIsFormSubmitting(false)
    }
  }

  const handleConfirmArchive = async () => {
    if (!archiveTarget || isArchiving) {
      return
    }

    setIsArchiving(true)
    setArchiveError(null)

    try {
      await adminApi.archiveCategory(archiveTarget.id)
      const archivedName = archiveTarget.name
      setArchiveTarget(null)
      setFeedbackBanner({
        tone: 'success',
        title: 'Kategori berhasil diarsipkan',
        description: `Kategori "${archivedName}" telah dipindahkan ke status Archived.`,
      })
      triggerReloadAll()
    } catch (err: unknown) {
      const apiErr = normalizeUnknownError(err)
      setArchiveTarget(null)
      setArchiveError({
        message: apiErr.message,
        requestId: apiErr.request_id,
      })
    } finally {
      setIsArchiving(false)
    }
  }

  // Table Columns per Level
  const categoryColumns = useMemo<readonly DataColumn<CategoryDto>[]>(
    () => [
      {
        key: 'code',
        header: 'Kode',
        mobileLabel: 'Kode',
        cell: (row) => (
          <span className="font-mono text-xs font-semibold text-navy">
            {row.code}
          </span>
        ),
      },
      {
        key: 'name',
        header: 'Kategori',
        mobileLabel: 'Kategori',
        cell: (row) => (
          <div className="space-y-0.5">
            <p className="font-medium text-navy">{row.name}</p>
            <p className="text-xs text-text-muted">
              {row.description && row.description.trim().length > 0
                ? row.description
                : 'Deskripsi belum tersedia.'}
            </p>
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        mobileLabel: 'Status',
        cell: (row) => (
          <StatusLabel status={normalizeStatusKey(row.publication_status)} />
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
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSubCategoryFilter(String(row.id))
                  setSubPage(1)
                  setActiveTab('subcategory')
                }}
              >
                <span>Lihat Subkategori</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Edit kategori ${row.name}`}
                onClick={() => openEditCategory(row)}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit</span>
              </Button>
              {!isArchived && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Arsip kategori ${row.name}`}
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
    [openEditCategory],
  )

  const subcategoryColumns = useMemo<readonly DataColumn<SubcategoryDto>[]>(
    () => [
      {
        key: 'code',
        header: 'Kode',
        mobileLabel: 'Kode',
        cell: (row) => (
          <span className="font-mono text-xs font-semibold text-navy">
            {row.code}
          </span>
        ),
      },
      {
        key: 'name',
        header: 'Subkategori',
        mobileLabel: 'Subkategori',
        cell: (row) => (
          <div className="space-y-0.5">
            <p className="font-medium text-navy">{row.name}</p>
            {row.description && row.description.trim().length > 0 && (
              <p className="text-xs text-text-muted">{row.description}</p>
            )}
          </div>
        ),
      },
      {
        key: 'parent',
        header: 'Kategori Induk',
        mobileLabel: 'Kategori Induk',
        cell: (row) => {
          const parentId = getSubcategoryParentId(row)
          const parentName =
            categoryNameMap.get(parentId) ??
            (parentId ? `Kategori #${parentId}` : 'Belum ditentukan')
          return <Badge tone="neutral">{parentName}</Badge>
        },
      },
      {
        key: 'status',
        header: 'Status',
        mobileLabel: 'Status',
        cell: (row) => (
          <StatusLabel status={normalizeStatusKey(row.publication_status)} />
        ),
      },
      {
        key: 'actions',
        header: 'Aksi',
        mobileLabel: 'Aksi',
        cell: (row) => (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setGrpSubcategoryFilter(String(row.id))
                setGrpPage(1)
                setActiveTab('group')
              }}
            >
              <span>Lihat Grup</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Edit subkategori ${row.name}`}
              onClick={() => openEditSubcategory(row)}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit</span>
            </Button>
          </div>
        ),
      },
    ],
    [categoryNameMap, openEditSubcategory],
  )

  const groupColumns = useMemo<readonly DataColumn<OccupationGroupDto>[]>(
    () => [
      {
        key: 'code',
        header: 'Kode',
        mobileLabel: 'Kode',
        cell: (row) => (
          <span className="font-mono text-xs font-semibold text-navy">
            {row.code}
          </span>
        ),
      },
      {
        key: 'name',
        header: 'Grup Profesi',
        mobileLabel: 'Grup Profesi',
        cell: (row) => (
          <div className="space-y-0.5">
            <p className="font-medium text-navy">{row.name}</p>
            <p className="text-xs text-text-muted">
              {row.description && row.description.trim().length > 0
                ? row.description
                : 'Deskripsi belum tersedia.'}
            </p>
          </div>
        ),
      },
      {
        key: 'parent',
        header: 'Subkategori Induk',
        mobileLabel: 'Subkategori Induk',
        cell: (row) => {
          const subId = String(row.subcategory_id)
          const subName =
            subcategoryNameMap.get(subId) ??
            (subId ? `Subkategori #${subId}` : 'Belum ditentukan')
          return <Badge tone="neutral">{subName}</Badge>
        },
      },
      {
        key: 'status',
        header: 'Status',
        mobileLabel: 'Status',
        cell: (row) => (
          <StatusLabel status={normalizeStatusKey(row.publication_status)} />
        ),
      },
      {
        key: 'actions',
        header: 'Aksi',
        mobileLabel: 'Aksi',
        cell: (row) => (
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.ADMIN_OCCUPATIONS}>Kelola Profesi →</Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Edit grup ${row.name}`}
              onClick={() => openEditGroup(row)}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit</span>
            </Button>
          </div>
        ),
      },
    ],
    [openEditGroup, subcategoryNameMap],
  )

  const isCatLoading = catState === null || catState.requestKey !== catRequestKey
  const isSubLoading = subState === null || subState.requestKey !== subRequestKey
  const isGrpLoading = grpState === null || grpState.requestKey !== grpRequestKey

  const catError = !isCatLoading && catState.status === 'error' ? catState.error : null
  const subError = !isSubLoading && subState.status === 'error' ? subState.error : null
  const grpError = !isGrpLoading && grpState.status === 'error' ? grpState.error : null

  if (
    catError?.kind === 'forbidden' ||
    subError?.kind === 'forbidden' ||
    grpError?.kind === 'forbidden'
  ) {
    return (
      <div className="py-6">
        <ForbiddenState
          backTo={ROUTES.ADMIN_HOME}
          backLabel="Kembali ke Ringkasan Admin"
        />
      </div>
    )
  }

  const formSummaryErrors = flattenValidationErrors(formFieldErrors)
  const formParentFieldKey =
    formState.level === 'subcategory' ? 'category_id' : 'subcategory_id'
  const formParentError = getFieldError(formFieldErrors, formParentFieldKey)
  const formCodeError = getFieldError(formFieldErrors, 'code')
  const formNameError = getFieldError(formFieldErrors, 'name')

  const tabItems: TabItem[] = [
    {
      value: 'category',
      label: 'Kategori',
      badge: catState?.status === 'success' ? catState.meta.total : undefined,
      content: (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="grid flex-1 gap-3 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-7">
                <SearchInput
                  id="a02-cat-search"
                  label="Cari kategori"
                  placeholder="Cari kode atau nama kategori..."
                  value={catDraftSearch}
                  onChange={(val) => {
                    setCatDraftSearch(val)
                    if (val === '' && catSearch !== '') {
                      setCatSearch('')
                      setCatPage(1)
                    }
                  }}
                  onSubmit={() => {
                    setCatSearch(catDraftSearch.trim())
                    setCatPage(1)
                  }}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-5">
                <label
                  htmlFor="a02-cat-status"
                  className="block text-sm font-medium text-navy"
                >
                  Status publikasi
                </label>
                <Select
                  id="a02-cat-status"
                  ariaLabel="Filter status kategori"
                  value={catStatusFilter}
                  onValueChange={(val) => {
                    setCatStatusFilter(val)
                    setCatPage(1)
                  }}
                  options={STATUS_FILTER_OPTIONS}
                />
              </div>
            </div>

            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => openCreateModal('category')}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Tambah Kategori</span>
            </Button>
          </div>

          {isCatLoading && (
            <LoadingState variant="table" title="Memuat daftar kategori..." />
          )}

          {!isCatLoading && catError && (
            <ErrorState
              title="Daftar kategori belum dapat dimuat"
              message={catError.message}
              requestId={catError.request_id}
              onRetry={triggerReloadAll}
            />
          )}

          {!isCatLoading && !catError && catState?.items.length === 0 && (
            <EmptyState
              title={
                catSearch || catStatusFilter !== ALL_FILTER
                  ? 'Tidak ada kategori yang sesuai filter'
                  : 'Belum ada kategori taksonomi'
              }
              description={
                catSearch || catStatusFilter !== ALL_FILTER
                  ? 'Ubah kata kunci pencarian atau pilih "Semua status" untuk melihat seluruh kategori.'
                  : 'Tambahkan kategori bidang karier pertama untuk mulai menyusun struktur taksonomi.'
              }
              actionLabel={
                catSearch || catStatusFilter !== ALL_FILTER
                  ? 'Reset Filter Kategori'
                  : 'Tambah Kategori'
              }
              onAction={
                catSearch || catStatusFilter !== ALL_FILTER
                  ? () => {
                      setCatDraftSearch('')
                      setCatSearch('')
                      setCatStatusFilter(ALL_FILTER)
                      setCatPage(1)
                    }
                  : () => openCreateModal('category')
              }
            />
          )}

          {!isCatLoading && !catError && (catState?.items.length ?? 0) > 0 && (
            <div className="space-y-4">
              <ResponsiveDataTable
                data={catState!.items}
                columns={categoryColumns}
                getRowKey={(row) => String(row.id)}
                caption="Daftar kategori bidang karier"
              />
              <Pagination
                currentPage={catState!.meta.current_page}
                lastPage={catState!.meta.last_page}
                total={catState!.meta.total}
                perPage={catState!.meta.per_page}
                itemLabel="kategori"
                onPageChange={setCatPage}
              />
            </div>
          )}
        </div>
      ),
    },
    {
      value: 'subcategory',
      label: 'Subkategori',
      badge: subState?.status === 'success' ? subState.meta.total : undefined,
      content: (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="grid flex-1 gap-3 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-5">
                <SearchInput
                  id="a02-sub-search"
                  label="Cari subkategori"
                  placeholder="Cari kode atau nama subkategori..."
                  value={subDraftSearch}
                  onChange={(val) => {
                    setSubDraftSearch(val)
                    if (val === '' && subSearch !== '') {
                      setSubSearch('')
                      setSubPage(1)
                    }
                  }}
                  onSubmit={() => {
                    setSubSearch(subDraftSearch.trim())
                    setSubPage(1)
                  }}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-4">
                <label
                  htmlFor="a02-sub-parent"
                  className="block text-sm font-medium text-navy"
                >
                  Kategori induk
                </label>
                <Select
                  id="a02-sub-parent"
                  ariaLabel="Filter kategori induk"
                  value={subCategoryFilter}
                  onValueChange={(val) => {
                    setSubCategoryFilter(val)
                    setSubPage(1)
                  }}
                  options={categoryFilterOptions}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-3">
                <label
                  htmlFor="a02-sub-status"
                  className="block text-sm font-medium text-navy"
                >
                  Status
                </label>
                <Select
                  id="a02-sub-status"
                  ariaLabel="Filter status subkategori"
                  value={subStatusFilter}
                  onValueChange={(val) => {
                    setSubStatusFilter(val)
                    setSubPage(1)
                  }}
                  options={STATUS_FILTER_OPTIONS}
                />
              </div>
            </div>

            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => openCreateModal('subcategory')}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Tambah Subkategori</span>
            </Button>
          </div>

          {subCategoryFilter !== ALL_FILTER && (
            <NoticeBanner
              tone="info"
              title={`Menampilkan subkategori pada kategori: ${
                categoryNameMap.get(subCategoryFilter) ?? `#${subCategoryFilter}`
              }`}
              description="Pilih 'Lihat Grup' pada salah satu subkategori untuk melihat grup profesinya, atau ubah filter untuk melihat seluruh subkategori."
            />
          )}

          {isSubLoading && (
            <LoadingState variant="table" title="Memuat daftar subkategori..." />
          )}

          {!isSubLoading && subError && (
            <ErrorState
              title="Daftar subkategori belum dapat dimuat"
              message={subError.message}
              requestId={subError.request_id}
              onRetry={triggerReloadAll}
            />
          )}

          {!isSubLoading && !subError && subState?.items.length === 0 && (
            <EmptyState
              title="Belum ada subkategori yang ditemukan"
              description={
                subSearch ||
                subCategoryFilter !== ALL_FILTER ||
                subStatusFilter !== ALL_FILTER
                  ? 'Tidak ada subkategori yang cocok dengan filter saat ini.'
                  : 'Tambahkan subkategori yang merujuk ke kategori induk yang valid.'
              }
              actionLabel={
                subSearch ||
                subCategoryFilter !== ALL_FILTER ||
                subStatusFilter !== ALL_FILTER
                  ? 'Tampilkan Semua Subkategori'
                  : 'Tambah Subkategori'
              }
              onAction={
                subSearch ||
                subCategoryFilter !== ALL_FILTER ||
                subStatusFilter !== ALL_FILTER
                  ? () => {
                      setSubDraftSearch('')
                      setSubSearch('')
                      setSubCategoryFilter(ALL_FILTER)
                      setSubStatusFilter(ALL_FILTER)
                      setSubPage(1)
                    }
                  : () => openCreateModal('subcategory')
              }
            />
          )}

          {!isSubLoading && !subError && (subState?.items.length ?? 0) > 0 && (
            <div className="space-y-4">
              <ResponsiveDataTable
                data={subState!.items}
                columns={subcategoryColumns}
                getRowKey={(row) => String(row.id)}
                caption="Daftar subkategori bidang karier"
              />
              <Pagination
                currentPage={subState!.meta.current_page}
                lastPage={subState!.meta.last_page}
                total={subState!.meta.total}
                perPage={subState!.meta.per_page}
                itemLabel="subkategori"
                onPageChange={setSubPage}
              />
            </div>
          )}
        </div>
      ),
    },
    {
      value: 'group',
      label: 'Grup Profesi',
      badge: grpState?.status === 'success' ? grpState.meta.total : undefined,
      content: (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="grid flex-1 gap-3 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-5">
                <SearchInput
                  id="a02-grp-search"
                  label="Cari grup profesi"
                  placeholder="Cari kode atau nama grup profesi..."
                  value={grpDraftSearch}
                  onChange={(val) => {
                    setGrpDraftSearch(val)
                    if (val === '' && grpSearch !== '') {
                      setGrpSearch('')
                      setGrpPage(1)
                    }
                  }}
                  onSubmit={() => {
                    setGrpSearch(grpDraftSearch.trim())
                    setGrpPage(1)
                  }}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-4">
                <label
                  htmlFor="a02-grp-parent"
                  className="block text-sm font-medium text-navy"
                >
                  Subkategori induk
                </label>
                <Select
                  id="a02-grp-parent"
                  ariaLabel="Filter subkategori induk"
                  value={grpSubcategoryFilter}
                  onValueChange={(val) => {
                    setGrpSubcategoryFilter(val)
                    setGrpPage(1)
                  }}
                  options={subcategoryFilterOptions}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-3">
                <label
                  htmlFor="a02-grp-status"
                  className="block text-sm font-medium text-navy"
                >
                  Status
                </label>
                <Select
                  id="a02-grp-status"
                  ariaLabel="Filter status grup profesi"
                  value={grpStatusFilter}
                  onValueChange={(val) => {
                    setGrpStatusFilter(val)
                    setGrpPage(1)
                  }}
                  options={STATUS_FILTER_OPTIONS}
                />
              </div>
            </div>

            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => openCreateModal('group')}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Tambah Grup Profesi</span>
            </Button>
          </div>

          {grpSubcategoryFilter !== ALL_FILTER && (
            <NoticeBanner
              tone="info"
              title={`Menampilkan grup profesi pada subkategori: ${
                subcategoryNameMap.get(grpSubcategoryFilter) ??
                `#${grpSubcategoryFilter}`
              }`}
              description="Setiap grup profesi dapat digunakan saat mengelola master profesi di modul Profesi (A03)."
            />
          )}

          {isGrpLoading && (
            <LoadingState variant="table" title="Memuat daftar grup profesi..." />
          )}

          {!isGrpLoading && grpError && (
            <ErrorState
              title="Daftar grup profesi belum dapat dimuat"
              message={grpError.message}
              requestId={grpError.request_id}
              onRetry={triggerReloadAll}
            />
          )}

          {!isGrpLoading && !grpError && grpState?.items.length === 0 && (
            <EmptyState
              title="Belum ada grup profesi yang ditemukan"
              description={
                grpSearch ||
                grpSubcategoryFilter !== ALL_FILTER ||
                grpStatusFilter !== ALL_FILTER
                  ? 'Tidak ada grup profesi yang cocok dengan filter saat ini.'
                  : 'Tambahkan grup profesi yang merujuk ke subkategori induk yang valid.'
              }
              actionLabel={
                grpSearch ||
                grpSubcategoryFilter !== ALL_FILTER ||
                grpStatusFilter !== ALL_FILTER
                  ? 'Tampilkan Semua Grup'
                  : 'Tambah Grup Profesi'
              }
              onAction={
                grpSearch ||
                grpSubcategoryFilter !== ALL_FILTER ||
                grpStatusFilter !== ALL_FILTER
                  ? () => {
                      setGrpDraftSearch('')
                      setGrpSearch('')
                      setGrpSubcategoryFilter(ALL_FILTER)
                      setGrpStatusFilter(ALL_FILTER)
                      setGrpPage(1)
                    }
                  : () => openCreateModal('group')
              }
            />
          )}

          {!isGrpLoading && !grpError && (grpState?.items.length ?? 0) > 0 && (
            <div className="space-y-4">
              <ResponsiveDataTable
                data={grpState!.items}
                columns={groupColumns}
                getRowKey={(row) => String(row.id)}
                caption="Daftar grup profesi"
              />
              <Pagination
                currentPage={grpState!.meta.current_page}
                lastPage={grpState!.meta.last_page}
                total={grpState!.meta.total}
                perPage={grpState!.meta.per_page}
                itemLabel="grup profesi"
                onPageChange={setGrpPage}
              />
            </div>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6 pb-4">
      {/* Header */}
      <motion.section
        aria-labelledby="a02-heading"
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
            <span className="text-navy">Taksonomi</span>
          </div>
          <h1
            id="a02-heading"
            className="text-2xl font-bold leading-tight text-navy"
          >
            Manajemen Taksonomi Karier
          </h1>
          <p className="text-sm leading-relaxed text-text-muted">
            Kelola struktur hierarki Kategori, Subkategori, dan Grup Profesi,
            kode taksonomi, status publikasi, serta relasi induk–anak.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={triggerReloadAll}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Muat Ulang</span>
          </Button>
          <Button asChild variant="secondary" size="md">
            <Link to={ROUTES.ADMIN_OCCUPATIONS}>Kelola Profesi (A03)</Link>
          </Button>
        </div>
      </motion.section>

      {/* Conceptual Hierarchy Guide Bar */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-navy">
              <FolderTree className="h-4 w-4 text-teal-strong" aria-hidden="true" />
              Hierarki Taksonomi:
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('category')}
              className="cursor-pointer rounded-md border border-border bg-surface-muted px-2.5 py-1 font-medium text-navy hover:border-teal-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
            >
              1. Kategori
            </button>
            <ChevronRight className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setActiveTab('subcategory')}
              className="cursor-pointer rounded-md border border-border bg-surface-muted px-2.5 py-1 font-medium text-navy hover:border-teal-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
            >
              2. Subkategori
            </button>
            <ChevronRight className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setActiveTab('group')}
              className="cursor-pointer rounded-md border border-border bg-surface-muted px-2.5 py-1 font-medium text-navy hover:border-teal-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
            >
              3. Grup Profesi
            </button>
            <ChevronRight className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
            <Link
              to={ROUTES.ADMIN_OCCUPATIONS}
              className="rounded-md border border-border bg-surface px-2.5 py-1 font-medium text-teal-strong hover:border-teal-strong hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
            >
              4. Profesi (A03)
            </Link>
          </div>
        </CardContent>
      </Card>

      {feedbackBanner && (
        <NoticeBanner
          tone={feedbackBanner.tone}
          title={feedbackBanner.title}
          description={feedbackBanner.description}
        />
      )}

      {archiveError && (
        <ErrorState
          title="Gagal mengarsipkan kategori"
          message={archiveError.message}
          requestId={archiveError.requestId}
          onRetry={() => setArchiveError(null)}
          retryLabel="Tutup Pesan"
        />
      )}

      {/* Level Tabs */}
      <Tabs
        items={tabItems}
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as TaxonomyLevel)}
        ariaLabel="Tingkat hierarki taksonomi"
      />

      {/* Create / Edit Modal Dialog */}
      <Dialog
        open={formState.open}
        onOpenChange={(nextOpen) => {
          if (!isFormSubmitting) {
            setFormState((prev) => ({ ...prev, open: nextOpen }))
          }
        }}
        title={`${formState.mode === 'create' ? 'Tambah' : 'Edit'} ${levelLabel(
          formState.level,
        )}`}
        description="Lengkapi kode, nama, relasi induk, dan status publikasi sesuai aturan kurasi CareerPath."
      >
        <form
          onSubmit={(event) => {
            void handleFormSubmit(event)
          }}
          noValidate
          className="space-y-4"
        >
          <ValidationSummary errors={formSummaryErrors} />

          {formSubmitError && (
            <ErrorState
              title="Gagal menyimpan data"
              message={formSubmitError.message}
              requestId={formSubmitError.requestId}
            />
          )}

          {formState.level !== 'category' && (
            <FormField
              id="a02-form-parent"
              label={
                formState.level === 'subcategory'
                  ? 'Kategori induk'
                  : 'Subkategori induk'
              }
              required
              error={formParentError}
            >
              <Select
                id="a02-form-parent"
                ariaLabel={
                  formState.level === 'subcategory'
                    ? 'Pilih kategori induk'
                    : 'Pilih subkategori induk'
                }
                value={formState.parentId}
                onValueChange={(val) => {
                  setFormState((prev) => ({ ...prev, parentId: val }))
                  if (formFieldErrors[formParentFieldKey]) {
                    setFormFieldErrors((prev) => {
                      const next = { ...prev }
                      delete next[formParentFieldKey]
                      return next
                    })
                  }
                }}
                options={formParentOptions}
                disabled={isFormSubmitting || formParentOptions.length === 0}
                error={Boolean(formParentError)}
                placeholder={
                  formParentOptions.length === 0
                    ? 'Data induk belum tersedia'
                    : formState.level === 'subcategory'
                      ? 'Pilih kategori induk'
                      : 'Pilih subkategori induk'
                }
              />
            </FormField>
          )}

          <FormField
            id="a02-form-code"
            label="Kode"
            required
            helperText="Kode unik internal maksimal 60 karakter."
            error={formCodeError}
          >
            <Input
              id="a02-form-code"
              name="code"
              maxLength={60}
              placeholder="Contoh: CAT-TECH"
              value={formState.code}
              error={Boolean(formCodeError)}
              disabled={isFormSubmitting}
              onChange={(event) => {
                setFormState((prev) => ({ ...prev, code: event.target.value }))
                if (formFieldErrors.code) {
                  setFormFieldErrors((prev) => {
                    const next = { ...prev }
                    delete next.code
                    return next
                  })
                }
              }}
            />
          </FormField>

          <FormField id="a02-form-name" label="Nama" required error={formNameError}>
            <Input
              id="a02-form-name"
              name="name"
              maxLength={255}
              placeholder={`Masukkan nama ${levelLabel(formState.level).toLowerCase()}`}
              value={formState.name}
              error={Boolean(formNameError)}
              disabled={isFormSubmitting}
              onChange={(event) => {
                setFormState((prev) => ({ ...prev, name: event.target.value }))
                if (formFieldErrors.name) {
                  setFormFieldErrors((prev) => {
                    const next = { ...prev }
                    delete next.name
                    return next
                  })
                }
              }}
            />
          </FormField>

          <FormField
            id="a02-form-description"
            label="Deskripsi"
            optional
            error={getFieldError(formFieldErrors, 'description')}
          >
            <Textarea
              id="a02-form-description"
              name="description"
              rows={3}
              placeholder="Ringkasan singkat cakupan bidang atau kelompok profesi."
              value={formState.description}
              disabled={isFormSubmitting}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  description: event.target.value,
                }))
              }
            />
          </FormField>

          <FormField
            id="a02-form-status"
            label="Status publikasi"
            required
            error={getFieldError(formFieldErrors, 'publication_status')}
          >
            <Select
              id="a02-form-status"
              ariaLabel="Status publikasi"
              value={formState.publicationStatus}
              onValueChange={(val) =>
                setFormState((prev) => ({
                  ...prev,
                  publicationStatus: val as PublicationStatus,
                }))
              }
              options={PUBLICATION_STATUS_OPTIONS}
              disabled={isFormSubmitting}
            />
          </FormField>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-4">
            <Button
              type="button"
              variant="secondary"
              disabled={isFormSubmitting}
              onClick={() => setFormState((prev) => ({ ...prev, open: false }))}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isFormSubmitting}
              loadingText="Menyimpan..."
              disabled={isFormSubmitting}
            >
              {formState.mode === 'create' ? 'Simpan' : 'Perbarui'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Archive Category ConfirmDialog (DOC-04 defines archive strictly for Category) */}
      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isArchiving) {
            setArchiveTarget(null)
          }
        }}
        title={`Arsipkan Kategori "${archiveTarget?.name ?? ''}"?`}
        description="Kategori yang diarsipkan tidak lagi tampil pada katalog publik dan matching baru. Dampak terhadap subkategori atau grup anak ditangani oleh kebijakan server."
        confirmLabel="Ya, Arsipkan"
        cancelLabel="Batal"
        tone="danger"
        isSubmitting={isArchiving}
        onConfirm={handleConfirmArchive}
      />
    </div>
  )
}

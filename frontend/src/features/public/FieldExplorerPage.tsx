import { motion } from 'motion/react'
import { ArrowLeft, Check } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiClientError, normalizeUnknownError, publicApi } from '@/api'
import {
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  NotFoundState,
  Skeleton,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import { cn } from '@/lib/cn'
import type { OpaqueId } from '@/types/api'
import type {
  CategoryDto,
  OccupationGroupDto,
  SubcategoryDto,
} from '@/types/taxonomy'

interface CategoryLoadState {
  paramKey: string
  status: 'success' | 'not_found' | 'error'
  category: CategoryDto | null
  error: ApiClientError | null
}

interface SubcategoriesLoadState {
  requestKey: string
  status: 'success' | 'error'
  items: SubcategoryDto[]
  error: ApiClientError | null
}

interface GroupsLoadState {
  requestKey: string
  status: 'success' | 'error'
  items: OccupationGroupDto[]
  error: ApiClientError | null
}

function matchesCategoryParam(category: CategoryDto, rawParam: string): boolean {
  const normalized = rawParam.trim().toLowerCase()
  if (!normalized) {
    return false
  }
  if (String(category.id).toLowerCase() === normalized) {
    return true
  }
  if (category.slug && category.slug.toLowerCase() === normalized) {
    return true
  }
  return category.code.toLowerCase() === normalized
}

function buildDirectoryUrl(params: {
  categoryId?: OpaqueId
  subcategoryId?: OpaqueId | null
  groupId?: OpaqueId | null
}): string {
  const search = new URLSearchParams()
  if (params.categoryId !== undefined && params.categoryId !== null) {
    search.set('category_id', String(params.categoryId))
  }
  if (params.subcategoryId !== undefined && params.subcategoryId !== null) {
    search.set('subcategory_id', String(params.subcategoryId))
  }
  if (params.groupId !== undefined && params.groupId !== null) {
    search.set('group_id', String(params.groupId))
  }
  const qs = search.toString()
  return qs ? `${ROUTES.PROFESSIONS}?${qs}` : ROUTES.PROFESSIONS
}

function SubcategorySkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat daftar subbidang"
      className="space-y-3"
    >
      <p className="text-xs font-medium text-text-muted">Memuat subbidang...</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={`sub-skeleton-${idx}`}
            className="space-y-2.5 rounded-xl border border-border bg-surface p-4"
          >
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

function GroupSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat kelompok profesi"
      className="space-y-3"
    >
      <p className="text-xs font-medium text-text-muted">
        Memuat kelompok profesi...
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={`grp-skeleton-${idx}`}
            className="space-y-2 rounded-xl border border-border bg-surface p-4"
          >
            <Skeleton className="h-5 w-3/5" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * P03 — Career Field Explorer (/jelajahi/:kategori).
 * Resolves active Published category via GET /api/public/categories,
 * loads subcategories via GET /api/public/categories/{categoryId}/children,
 * and loads occupation groups via GET /api/public/subcategories/{subcategoryId}/groups.
 * Parent selection change always resets child group selection.
 */
export function FieldExplorerPage() {
  const { kategori = '' } = useParams<{ kategori: string }>()
  const decodedKategori = useMemo(() => {
    try {
      return decodeURIComponent(kategori)
    } catch {
      return kategori
    }
  }, [kategori])

  const [categoryReloadTick, setCategoryReloadTick] = useState(0)
  const categoryKey = `${decodedKategori}::${categoryReloadTick}`
  const [categoryState, setCategoryState] = useState<CategoryLoadState | null>(
    null,
  )

  const [subcategoriesReloadTick, setSubcategoriesReloadTick] = useState(0)
  const [subcategoriesState, setSubcategoriesState] =
    useState<SubcategoriesLoadState | null>(null)

  const [selectedSubcategoryId, setSelectedSubcategoryId] =
    useState<OpaqueId | null>(null)
  const [selectedGroupId, setSelectedGroupId] = useState<OpaqueId | null>(null)

  const [groupsReloadTick, setGroupsReloadTick] = useState(0)
  const [groupsState, setGroupsState] = useState<GroupsLoadState | null>(null)

  const isCategoryLoading =
    categoryState === null || categoryState.paramKey !== categoryKey
  const activeCategory = isCategoryLoading ? null : categoryState.category

  useEffect(() => {
    const controller = new AbortController()

    publicApi
      .getCategories(undefined, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) {
          return
        }
        const categories = Array.isArray(response.data) ? response.data : []
        const matched =
          categories.find((item) =>
            matchesCategoryParam(item, decodedKategori),
          ) ?? null

        setSelectedSubcategoryId(null)
        setSelectedGroupId(null)
        setCategoryState({
          paramKey: categoryKey,
          status: matched ? 'success' : 'not_found',
          category: matched,
          error: null,
        })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        setCategoryState({
          paramKey: categoryKey,
          status: 'error',
          category: null,
          error: normalizeUnknownError(err),
        })
      })

    return () => controller.abort()
  }, [categoryKey, decodedKategori])

  const activeCategoryId = activeCategory?.id ?? null
  const subcategoriesKey =
    activeCategoryId !== null
      ? `${String(activeCategoryId)}::${subcategoriesReloadTick}`
      : ''

  useEffect(() => {
    if (activeCategoryId === null) {
      return
    }
    const controller = new AbortController()

    publicApi
      .getSubcategories(activeCategoryId, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) {
          return
        }
        const items = Array.isArray(response.data) ? response.data : []
        setSubcategoriesState({
          requestKey: subcategoriesKey,
          status: 'success',
          items,
          error: null,
        })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        setSubcategoriesState({
          requestKey: subcategoriesKey,
          status: 'error',
          items: [],
          error: normalizeUnknownError(err),
        })
      })

    return () => controller.abort()
  }, [activeCategoryId, subcategoriesKey])

  const groupsKey =
    selectedSubcategoryId !== null
      ? `${String(selectedSubcategoryId)}::${groupsReloadTick}`
      : ''

  useEffect(() => {
    if (selectedSubcategoryId === null) {
      return
    }
    const controller = new AbortController()

    publicApi
      .getOccupationGroups(selectedSubcategoryId, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) {
          return
        }
        const items = Array.isArray(response.data) ? response.data : []
        setGroupsState({
          requestKey: groupsKey,
          status: 'success',
          items,
          error: null,
        })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        setGroupsState({
          requestKey: groupsKey,
          status: 'error',
          items: [],
          error: normalizeUnknownError(err),
        })
      })

    return () => controller.abort()
  }, [groupsKey, selectedSubcategoryId])

  const handleSelectSubcategory = useCallback(
    (subcategoryId: OpaqueId) => {
      // DOC-02 P03 rule: changing parent resets stale child selection
      setSelectedSubcategoryId((prev) => {
        if (String(prev) === String(subcategoryId)) {
          return prev
        }
        return subcategoryId
      })
      setSelectedGroupId(null)
    },
    [],
  )

  const handleSelectGroup = useCallback((groupId: OpaqueId) => {
    setSelectedGroupId((prev) =>
      String(prev) === String(groupId) ? null : groupId,
    )
  }, [])

  if (isCategoryLoading) {
    return (
      <div className="space-y-8 pb-4">
        <Breadcrumb
          items={[
            { label: 'Jelajahi Karier', to: ROUTES.EXPLORE },
            { label: 'Memuat bidang...' },
          ]}
        />
        <div
          role="status"
          aria-live="polite"
          className="space-y-4 rounded-xl border border-border bg-surface p-6 sm:p-8"
        >
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-full max-w-xl" />
          <Skeleton className="h-4 w-2/3 max-w-md" />
        </div>
        <SubcategorySkeleton />
      </div>
    )
  }

  if (categoryState.status === 'error') {
    return (
      <div className="space-y-6 pb-4">
        <Breadcrumb
          items={[
            { label: 'Jelajahi Karier', to: ROUTES.EXPLORE },
            { label: 'Detail Bidang' },
          ]}
        />
        <ErrorState
          title="Detail bidang karier belum dapat dimuat"
          message={
            categoryState.error?.message ??
            'Terjadi kendala saat mengambil data bidang dari server.'
          }
          requestId={categoryState.error?.request_id}
          onRetry={() => setCategoryReloadTick((prev) => prev + 1)}
          secondaryAction={
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.EXPLORE}>← Semua bidang</Link>
            </Button>
          }
        />
      </div>
    )
  }

  if (categoryState.status === 'not_found' || !activeCategory) {
    return (
      <div className="space-y-6 pb-4">
        <Breadcrumb
          items={[
            { label: 'Jelajahi Karier', to: ROUTES.EXPLORE },
            { label: 'Bidang Tidak Ditemukan' },
          ]}
        />
        <NotFoundState
          title="Bidang karier tidak ditemukan"
          message={`Bidang "${decodedKategori}" tidak tersedia atau belum dipublikasikan.`}
          backTo={ROUTES.EXPLORE}
          backLabel="← Semua bidang"
        />
      </div>
    )
  }

  const isSubcategoriesLoading =
    subcategoriesState === null ||
    subcategoriesState.requestKey !== subcategoriesKey
  const subcategoriesStatus: 'loading' | 'success' | 'error' =
    isSubcategoriesLoading ? 'loading' : subcategoriesState.status
  const subcategories = isSubcategoriesLoading ? [] : subcategoriesState.items
  const subcategoriesError = isSubcategoriesLoading
    ? null
    : subcategoriesState.error

  const selectedSubcategory =
    subcategories.find(
      (item) => String(item.id) === String(selectedSubcategoryId),
    ) ?? null

  const isGroupsLoading =
    selectedSubcategory !== null &&
    (groupsState === null || groupsState.requestKey !== groupsKey)
  const groupsStatus: 'idle' | 'loading' | 'success' | 'error' =
    selectedSubcategory === null
      ? 'idle'
      : isGroupsLoading
        ? 'loading'
        : (groupsState?.status ?? 'loading')
  const groups = isGroupsLoading ? [] : (groupsState?.items ?? [])
  const groupsError = isGroupsLoading ? null : (groupsState?.error ?? null)

  const selectedGroup =
    groups.find((item) => String(item.id) === String(selectedGroupId)) ?? null

  const professionsLink = buildDirectoryUrl({
    categoryId: activeCategory.id,
    subcategoryId: selectedSubcategory?.id ?? null,
    groupId: selectedGroup?.id ?? null,
  })

  return (
    <div className="space-y-8 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumb
          items={[
            { label: 'Jelajahi Karier', to: ROUTES.EXPLORE },
            { label: activeCategory.name },
          ]}
        />

        <Link
          to={ROUTES.EXPLORE}
          className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-teal-strong transition-colors hover:text-teal-hover hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Semua bidang</span>
        </Link>
      </div>

      {/* Active Category Header */}
      <motion.section
        aria-labelledby="p03-category-heading"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="rounded-xl border border-border bg-surface p-6 sm:p-8"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <h1
              id="p03-category-heading"
              className="text-2xl font-bold leading-tight text-navy sm:text-[32px]"
            >
              {activeCategory.name}
            </h1>
            <p className="text-sm leading-relaxed text-text-muted sm:text-base">
              {activeCategory.description &&
              activeCategory.description.trim().length > 0
                ? activeCategory.description
                : 'Deskripsi bidang belum tersedia. Pilih subbidang untuk melihat grup profesinya.'}
            </p>
          </div>

          <div className="shrink-0">
            <Button asChild variant="primary">
              <Link to={professionsLink}>Lihat Daftar Profesi</Link>
            </Button>
          </div>
        </div>
      </motion.section>

      {/* Subcategories Section (SUBBIDANG) */}
      <section aria-labelledby="p03-subbidang-label" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="p03-subbidang-label"
            className="text-xs font-semibold uppercase tracking-wider text-text-muted"
          >
            SUBBIDANG
          </h2>
          <p className="text-sm text-text-muted">
            Pilih salah satu subbidang untuk melihat kelompok profesi terkait.
          </p>
        </div>

        {subcategoriesStatus === 'loading' && <SubcategorySkeleton />}

        {subcategoriesStatus === 'error' && (
          <ErrorState
            title="Subbidang belum dapat dimuat"
            message={
              subcategoriesError?.status === 404
                ? 'Layanan subbidang untuk bidang ini belum tersedia dari API saat ini. Kamu masih dapat melihat daftar profesi pada bidang ini.'
                : (subcategoriesError?.message ??
                  'Terjadi gangguan saat memuat subbidang. Silakan coba lagi.')
            }
            requestId={subcategoriesError?.request_id}
            onRetry={() => setSubcategoriesReloadTick((prev) => prev + 1)}
            secondaryAction={
              <Button asChild variant="secondary" size="sm">
                <Link to={professionsLink}>Lihat Daftar Profesi</Link>
              </Button>
            }
          />
        )}

        {subcategoriesStatus === 'success' && subcategories.length === 0 && (
          <EmptyState
            title="Belum ada subbidang tersedia"
            description="Subbidang berstatus Published untuk bidang ini belum tersedia. Kamu dapat melanjutkan ke daftar profesi."
            actionLabel="Lihat Daftar Profesi"
            actionTo={professionsLink}
          />
        )}

        {subcategoriesStatus === 'success' && subcategories.length > 0 && (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {subcategories.map((sub) => {
              const isSelected =
                selectedSubcategory !== null &&
                String(selectedSubcategory.id) === String(sub.id)

              return (
                <button
                  key={String(sub.id)}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectSubcategory(sub.id)}
                  className={cn(
                    'flex w-full cursor-pointer flex-col justify-between rounded-xl border p-5 text-left transition-colors duration-150',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong',
                    isSelected
                      ? 'border-teal-strong bg-teal-bg/45 ring-1 ring-teal-strong/30'
                      : 'border-border bg-surface hover:border-teal/60 hover:bg-surface-muted/40',
                  )}
                >
                  <div className="flex w-full items-start justify-between gap-2">
                    <span className="text-base font-semibold text-navy">
                      {sub.name}
                    </span>
                    {isSelected && (
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-teal-strong"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                    {sub.description && sub.description.trim().length > 0
                      ? sub.description
                      : 'Pilih untuk melihat kelompok profesi.'}
                  </p>
                </button>
              )
            })}
          </div>
        )}
      </section>

      {/* Occupation Groups Section (appears after parent subcategory is chosen) */}
      {selectedSubcategory && (
        <motion.section
          aria-labelledby="p03-groups-heading"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="space-y-4 rounded-xl border border-border bg-surface p-6"
        >
          <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                KELOMPOK PROFESI
              </p>
              <h2
                id="p03-groups-heading"
                className="text-xl font-semibold text-navy"
              >
                Kelompok Profesi di {selectedSubcategory.name}
              </h2>
            </div>

            <Button asChild variant="secondary" size="sm">
              <Link to={professionsLink}>Lihat Daftar Profesi</Link>
            </Button>
          </div>

          {groupsStatus === 'loading' && <GroupSkeleton />}

          {groupsStatus === 'error' && (
            <ErrorState
              title="Kelompok profesi belum dapat dimuat"
              message={
                groupsError?.status === 404
                  ? 'Layanan kelompok profesi untuk subbidang ini belum tersedia dari API saat ini.'
                  : (groupsError?.message ??
                    'Terjadi gangguan saat memuat kelompok profesi. Silakan coba lagi.')
              }
              requestId={groupsError?.request_id}
              onRetry={() => setGroupsReloadTick((prev) => prev + 1)}
            />
          )}

          {groupsStatus === 'success' && groups.length === 0 && (
            <EmptyState
              title="Belum ada kelompok profesi tersedia"
              description={`Kelompok profesi pada subbidang ${selectedSubcategory.name} belum tersedia saat ini.`}
              actionLabel="Lihat Daftar Profesi"
              actionTo={professionsLink}
            />
          )}

          {groupsStatus === 'success' && groups.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {groups.map((group) => {
                const isGroupSelected =
                  selectedGroup !== null &&
                  String(selectedGroup.id) === String(group.id)
                const groupDirectoryUrl = buildDirectoryUrl({
                  categoryId: activeCategory.id,
                  subcategoryId: selectedSubcategory.id,
                  groupId: group.id,
                })

                return (
                  <Card
                    key={String(group.id)}
                    interactive
                    selected={isGroupSelected}
                    className="flex flex-col justify-between"
                  >
                    <CardHeader className="space-y-1.5 pb-3">
                      <CardTitle className="text-base font-semibold text-navy">
                        {group.name}
                      </CardTitle>
                      {group.description && group.description.trim().length > 0 && (
                        <p className="text-xs leading-relaxed text-text-muted">
                          {group.description}
                        </p>
                      )}
                    </CardHeader>
                    <CardContent className="flex items-center justify-between gap-3 border-t border-border/70 pt-3">
                      <button
                        type="button"
                        aria-pressed={isGroupSelected}
                        onClick={() => handleSelectGroup(group.id)}
                        className="cursor-pointer rounded-sm text-xs font-medium text-navy hover:text-teal-strong hover:underline"
                      >
                        {isGroupSelected ? 'Terpilih' : 'Pilih kelompok'}
                      </button>

                      <Link
                        to={groupDirectoryUrl}
                        className="text-xs font-medium text-teal-strong hover:text-teal-hover hover:underline"
                      >
                        Lihat profesi →
                      </Link>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </motion.section>
      )}
    </div>
  )
}

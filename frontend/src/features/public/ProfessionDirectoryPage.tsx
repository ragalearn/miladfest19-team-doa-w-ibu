import { motion } from 'motion/react'
import { Briefcase, Building2, RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ApiClientError, normalizeUnknownError, publicApi } from '@/api'
import {
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  Pagination,
  SearchInput,
  Select,
  Skeleton,
  type SelectOption,
} from '@/components/ui'
import { ROUTES, buildPath } from '@/config/routes'
import type { PaginationMeta } from '@/types/api'
import type { OccupationSummaryDto } from '@/types/occupation'
import type { CategoryDto } from '@/types/taxonomy'

const DEFAULT_PER_PAGE = 20
const ALL_CATEGORIES_VALUE = 'all'

interface OccupationsFetchState {
  requestKey: string
  status: 'success' | 'error'
  items: OccupationSummaryDto[]
  meta: PaginationMeta
  error: ApiClientError | null
}

function parsePositivePage(rawPage: string | null): number {
  if (!rawPage) {
    return 1
  }
  const parsed = Number(rawPage)
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1
}

function ProfessionListSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat daftar profesi"
      className="space-y-3"
    >
      <p className="text-xs font-medium text-text-muted">Memuat daftar profesi...</p>
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={`prof-skeleton-${index}`}
          className="space-y-3 rounded-xl border border-border bg-surface p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Skeleton className="h-5 w-56" />
            <Skeleton className="h-5 w-32" />
          </div>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-4 w-28" />
        </div>
      ))}
    </div>
  )
}

/**
 * P04 — Profession Directory Results (/profesi).
 * Queries GET /api/public/occupations and hydrates category filters via GET /api/public/categories.
 * Enforces frozen API-OD-03 defaults (per_page = 20, backend A-Z ordering) and zero hardcoded catalog data.
 */
export function ProfessionDirectoryPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const activeSearch = (searchParams.get('search') ?? '').trim()
  const activeCategoryId = (searchParams.get('category_id') ?? '').trim()
  const activeSubcategoryId = (searchParams.get('subcategory_id') ?? '').trim()
  const activeGroupId = (searchParams.get('group_id') ?? '').trim()
  const activePage = parsePositivePage(searchParams.get('page'))

  const [draftSearch, setDraftSearch] = useState(() => ({
    syncedFor: activeSearch,
    value: activeSearch,
  }))
  const searchInput =
    draftSearch.syncedFor === activeSearch ? draftSearch.value : activeSearch

  const [categories, setCategories] = useState<CategoryDto[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [reloadTick, setReloadTick] = useState(0)

  const requestKey = [
    activeSearch,
    activeCategoryId,
    activeSubcategoryId,
    activeGroupId,
    String(activePage),
    String(reloadTick),
  ].join('::')

  const [fetchState, setFetchState] = useState<OccupationsFetchState | null>(null)

  const isLoading = fetchState === null || fetchState.requestKey !== requestKey
  const loadStatus: 'loading' | 'success' | 'error' = isLoading
    ? 'loading'
    : fetchState.status
  const occupations = useMemo(
    () => (isLoading ? [] : fetchState.items),
    [fetchState, isLoading],
  )
  const meta: PaginationMeta = useMemo(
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

  // Hydrate Published category filter options dynamically from backend
  useEffect(() => {
    const controller = new AbortController()
    publicApi
      .getCategories(undefined, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) {
          return
        }
        setCategories(Array.isArray(response.data) ? response.data : [])
        setCategoriesLoading(false)
      })
      .catch(() => {
        if (controller.signal.aborted) {
          return
        }
        setCategoriesLoading(false)
      })

    return () => controller.abort()
  }, [])

  // Fetch paginated Published occupations from API Contract endpoint
  useEffect(() => {
    const controller = new AbortController()

    publicApi
      .getOccupations(
        {
          search: activeSearch || undefined,
          category_id: activeCategoryId || undefined,
          subcategory_id: activeSubcategoryId || undefined,
          group_id: activeGroupId || undefined,
          page: activePage,
          per_page: DEFAULT_PER_PAGE,
        },
        controller.signal,
      )
      .then((response) => {
        if (controller.signal.aborted) {
          return
        }
        const items = Array.isArray(response.data) ? response.data : []
        const rawMeta = response.meta
        const normalizedMeta: PaginationMeta = {
          current_page: rawMeta?.current_page ?? activePage,
          per_page: rawMeta?.per_page ?? DEFAULT_PER_PAGE,
          total: rawMeta?.total ?? items.length,
          last_page:
            rawMeta?.last_page ??
            Math.max(1, Math.ceil((rawMeta?.total ?? items.length) / DEFAULT_PER_PAGE)),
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
  }, [
    activeSearch,
    activeCategoryId,
    activeSubcategoryId,
    activeGroupId,
    activePage,
    requestKey,
  ])

  const updateQueryParams = useCallback(
    (updates: {
      search?: string
      category_id?: string
      subcategory_id?: string
      group_id?: string
      page?: number
    }) => {
      const next = new URLSearchParams(searchParams)

      if ('search' in updates) {
        if (updates.search && updates.search.trim().length > 0) {
          next.set('search', updates.search.trim())
        } else {
          next.delete('search')
        }
      }

      if ('category_id' in updates) {
        if (updates.category_id && updates.category_id.trim().length > 0) {
          next.set('category_id', updates.category_id.trim())
        } else {
          next.delete('category_id')
        }
      }

      if ('subcategory_id' in updates) {
        if (updates.subcategory_id && updates.subcategory_id.trim().length > 0) {
          next.set('subcategory_id', updates.subcategory_id.trim())
        } else {
          next.delete('subcategory_id')
        }
      }

      if ('group_id' in updates) {
        if (updates.group_id && updates.group_id.trim().length > 0) {
          next.set('group_id', updates.group_id.trim())
        } else {
          next.delete('group_id')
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

  const handleCategoryChange = useCallback(
    (value: string) => {
      updateQueryParams({
        category_id: value === ALL_CATEGORIES_VALUE ? '' : value,
        subcategory_id: '',
        group_id: '',
        page: 1,
      })
    },
    [updateQueryParams],
  )

  const handleResetFilters = useCallback(() => {
    setDraftSearch({ syncedFor: '', value: '' })
    setSearchParams({})
  }, [setSearchParams])

  const handlePageChange = useCallback(
    (nextPage: number) => {
      updateQueryParams({ page: nextPage })
    },
    [updateQueryParams],
  )

  const handleRetry = useCallback(() => {
    setReloadTick((prev) => prev + 1)
  }, [])

  const categoryOptions: SelectOption[] = useMemo(() => {
    const base: SelectOption[] = [
      { value: ALL_CATEGORIES_VALUE, label: 'Semua bidang' },
    ]
    const dynamicOptions = categories.map((cat) => ({
      value: String(cat.id),
      label: cat.name,
    }))

    // Preserve active query category_id in Select even if categories endpoint hasn't matched it yet
    if (
      activeCategoryId &&
      !dynamicOptions.some((opt) => opt.value === activeCategoryId)
    ) {
      dynamicOptions.unshift({
        value: activeCategoryId,
        label: `Bidang #${activeCategoryId}`,
      })
    }

    return [...base, ...dynamicOptions]
  }, [categories, activeCategoryId])

  const selectedCategoryName = useMemo(() => {
    if (!activeCategoryId) {
      return null
    }
    return (
      categories.find((cat) => String(cat.id) === activeCategoryId)?.name ??
      `Bidang #${activeCategoryId}`
    )
  }, [categories, activeCategoryId])

  const hasActiveFilter = Boolean(
    activeSearch || activeCategoryId || activeSubcategoryId || activeGroupId,
  )

  const summaryRangeText = useMemo(() => {
    if (loadStatus !== 'success' || meta.total === 0) {
      return null
    }
    const perPage = meta.per_page || DEFAULT_PER_PAGE
    const current = Math.max(1, meta.current_page || 1)
    const start = (current - 1) * perPage + 1
    const end = Math.min(start + occupations.length - 1, meta.total)
    return `Menampilkan ${start}–${end} dari ${meta.total} profesi`
  }, [loadStatus, meta, occupations.length])

  return (
    <div className="space-y-8 pb-4">
      <Breadcrumb
        items={[
          { label: 'Beranda', to: ROUTES.HOME },
          { label: 'Daftar Profesi' },
        ]}
      />

      {/* Page Header + Search & Category Filter */}
      <motion.section
        aria-labelledby="p04-heading"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="rounded-xl border border-border bg-surface p-6 sm:p-8"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <h1
              id="p04-heading"
              className="text-2xl font-bold leading-tight text-navy sm:text-[32px]"
            >
              Daftar Profesi
            </h1>
            <p className="text-sm leading-relaxed text-text-muted sm:text-base">
              Cari profesi berdasarkan nama atau saring menurut bidang pekerjaan untuk
              membaca penjelasan lengkapnya.
            </p>
          </div>

          <div className="shrink-0">
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.EXPLORE}>Jelajahi per Bidang</Link>
            </Button>
          </div>
        </div>

        <div className="mt-6 grid gap-4 border-t border-border pt-5 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-6">
            <SearchInput
              id="p04-occupation-search"
              value={searchInput}
              onChange={(nextValue) => {
                setDraftSearch({ syncedFor: activeSearch, value: nextValue })
                if (nextValue === '' && activeSearch !== '') {
                  updateQueryParams({ search: '', page: 1 })
                }
              }}
              onSubmit={handleSearchSubmit}
              label="Cari profesi"
              placeholder="Cari nama atau kata kunci profesi..."
              buttonLabel="Cari"
            />
          </div>

          <div className="space-y-1.5 lg:col-span-4">
            <label
              htmlFor="p04-category-filter"
              className="block text-sm font-medium text-navy"
            >
              Bidang pekerjaan
            </label>
            <Select
              id="p04-category-filter"
              ariaLabel="Filter bidang pekerjaan"
              value={activeCategoryId || ALL_CATEGORIES_VALUE}
              onValueChange={handleCategoryChange}
              options={categoryOptions}
              disabled={categoriesLoading && categories.length === 0}
              placeholder="Semua bidang"
            />
          </div>

          <div className="space-y-1.5 lg:col-span-2">
            <span className="block text-sm font-medium text-navy">Urutan</span>
            <div
              aria-label="Urutan daftar profesi: A sampai Z"
              className="flex h-10 items-center justify-between rounded-lg border border-border bg-surface-muted px-3.5 text-sm font-medium text-navy"
            >
              <span>A–Z</span>
              <span className="text-xs font-normal text-text-muted">Abjad</span>
            </div>
          </div>
        </div>

        {hasActiveFilter && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3.5 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-text-muted">
              <span>Filter aktif:</span>
              {activeSearch && (
                <Badge tone="blue">Kata kunci: &ldquo;{activeSearch}&rdquo;</Badge>
              )}
              {selectedCategoryName && (
                <Badge tone="neutral">Bidang: {selectedCategoryName}</Badge>
              )}
              {activeSubcategoryId && (
                <Badge tone="neutral">Subbidang #{activeSubcategoryId}</Badge>
              )}
              {activeGroupId && (
                <Badge tone="neutral">Kelompok #{activeGroupId}</Badge>
              )}
            </div>

            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm font-medium text-teal-strong hover:text-teal-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Atur ulang filter</span>
            </button>
          </div>
        )}
      </motion.section>

      {/* Directory Content Area */}
      <section aria-labelledby="p04-results-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="p04-results-heading" className="text-xl font-semibold text-navy">
            {activeSearch
              ? `Hasil pencarian untuk "${activeSearch}"`
              : selectedCategoryName
                ? `Profesi pada bidang ${selectedCategoryName}`
                : 'Semua Profesi Published'}
          </h2>

          {summaryRangeText && (
            <p className="text-sm text-text-muted">{summaryRangeText}</p>
          )}
        </div>

        {loadStatus === 'loading' && <ProfessionListSkeleton />}

        {loadStatus === 'error' && (
          <ErrorState
            title="Daftar profesi belum dapat dimuat"
            message={
              error?.message ??
              'Terjadi gangguan saat mengambil data daftar profesi. Silakan coba lagi.'
            }
            requestId={error?.request_id}
            onRetry={handleRetry}
            secondaryAction={
              <Button asChild variant="secondary" size="sm">
                <Link to={ROUTES.EXPLORE}>Jelajahi per Bidang</Link>
              </Button>
            }
          />
        )}

        {loadStatus === 'success' && occupations.length === 0 && (
          <EmptyState
            title={
              hasActiveFilter
                ? 'Tidak ada profesi yang sesuai dengan filter'
                : 'Belum ada profesi Published tersedia'
            }
            description={
              hasActiveFilter
                ? 'Coba ubah kata kunci pencarian atau pilih "Semua bidang" untuk melihat seluruh profesi yang tersedia.'
                : 'Katalog profesi berstatus Published belum tersedia saat ini.'
            }
            actionLabel={
              hasActiveFilter ? 'Tampilkan Semua Profesi' : 'Jelajahi per Bidang'
            }
            onAction={hasActiveFilter ? handleResetFilters : undefined}
            actionTo={hasActiveFilter ? undefined : ROUTES.EXPLORE}
          />
        )}

        {loadStatus === 'success' && occupations.length > 0 && (
          <div className="space-y-6">
            <ul className="space-y-3">
              {occupations.map((occupation) => {
                const detailPath = buildPath.professionDetail(occupation.slug)
                const categoryName = occupation.category?.name ?? 'Bidang belum tersedia'

                return (
                  <li key={String(occupation.id)}>
                    <Card interactive>
                      <CardHeader className="gap-2 pb-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <CardTitle className="text-lg font-semibold text-navy">
                            <Link
                              to={detailPath}
                              className="rounded-sm transition-colors hover:text-teal-strong hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
                            >
                              {occupation.name}
                            </Link>
                          </CardTitle>

                          <Badge tone="neutral">{categoryName}</Badge>
                        </div>

                        <p className="text-sm leading-relaxed text-text-muted">
                          {occupation.short_description &&
                          occupation.short_description.trim().length > 0
                            ? occupation.short_description
                            : 'Ringkasan profesi belum tersedia.'}
                        </p>
                      </CardHeader>

                      <CardContent className="space-y-3 border-t border-border/70 pt-3.5">
                        {(occupation.activity_summary || occupation.workplace_summary) && (
                          <div className="grid gap-2 text-xs text-text-muted sm:grid-cols-2">
                            {occupation.activity_summary && (
                              <p className="flex items-start gap-2">
                                <Briefcase
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-strong"
                                  aria-hidden="true"
                                />
                                <span>{occupation.activity_summary}</span>
                              </p>
                            )}
                            {occupation.workplace_summary && (
                              <p className="flex items-start gap-2">
                                <Building2
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue"
                                  aria-hidden="true"
                                />
                                <span>{occupation.workplace_summary}</span>
                              </p>
                            )}
                          </div>
                        )}

                        <div>
                          <Link
                            to={detailPath}
                            className="inline-flex items-center rounded-sm text-sm font-medium text-teal-strong transition-colors hover:text-teal-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
                          >
                            Lihat detail →
                          </Link>
                        </div>
                      </CardContent>
                    </Card>
                  </li>
                )
              })}
            </ul>

            <Pagination
              currentPage={meta.current_page}
              lastPage={meta.last_page}
              total={meta.total}
              perPage={meta.per_page}
              itemLabel="profesi"
              onPageChange={handlePageChange}
            />
          </div>
        )}
      </section>
    </div>
  )
}

import { motion } from 'motion/react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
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
  SearchInput,
  Skeleton,
} from '@/components/ui'
import { ROUTES, buildPath } from '@/config/routes'
import type { CategoryDto } from '@/types/taxonomy'

interface CategoryFetchState {
  requestKey: string
  status: 'success' | 'error'
  categories: CategoryDto[]
  error: ApiClientError | null
}

function CategoryGridSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat daftar bidang pekerjaan"
      className="space-y-3"
    >
      <p className="text-xs font-medium text-text-muted">
        Memuat daftar bidang pekerjaan...
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={`cat-skeleton-${index}`}
            className="space-y-3 rounded-xl border border-border bg-surface p-5"
          >
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-28 pt-2" />
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * P02 — Explore Career Fields (/jelajahi).
 * Fetches only Published categories dynamically from GET /api/public/categories.
 * Zero hardcoded category master data; supports search, loading, empty, and error states.
 */
export function ExploreFieldsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeQuery = (searchParams.get('search') ?? '').trim()

  const [draftSearch, setDraftSearch] = useState(() => ({
    syncedFor: activeQuery,
    value: activeQuery,
  }))
  const searchInput =
    draftSearch.syncedFor === activeQuery ? draftSearch.value : activeQuery

  const [reloadTick, setReloadTick] = useState(0)
  const requestKey = `${activeQuery}::${reloadTick}`

  const [fetchState, setFetchState] = useState<CategoryFetchState | null>(null)

  const isLoading = fetchState === null || fetchState.requestKey !== requestKey
  const loadStatus: 'loading' | 'success' | 'error' = isLoading
    ? 'loading'
    : fetchState.status
  const categories = isLoading ? [] : fetchState.categories
  const error = isLoading ? null : fetchState.error

  useEffect(() => {
    const controller = new AbortController()

    publicApi
      .getCategories(activeQuery || undefined, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) {
          return
        }
        const items = Array.isArray(response.data) ? response.data : []
        setFetchState({
          requestKey,
          status: 'success',
          categories: items,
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
          categories: [],
          error: normalizeUnknownError(err),
        })
      })

    return () => controller.abort()
  }, [activeQuery, requestKey])

  const handleSearchSubmit = useCallback(() => {
    const trimmed = searchInput.trim()
    setDraftSearch({ syncedFor: trimmed, value: trimmed })
    if (trimmed) {
      setSearchParams({ search: trimmed })
    } else {
      setSearchParams({})
    }
  }, [searchInput, setSearchParams])

  const handleResetSearch = useCallback(() => {
    setDraftSearch({ syncedFor: '', value: '' })
    setSearchParams({})
  }, [setSearchParams])

  const handleRetry = useCallback(() => {
    setReloadTick((prev) => prev + 1)
  }, [])

  return (
    <div className="space-y-8 pb-4">
      <Breadcrumb
        items={[
          { label: 'Beranda', to: ROUTES.HOME },
          { label: 'Jelajahi Karier' },
        ]}
      />

      {/* Page Header */}
      <motion.section
        aria-labelledby="p02-heading"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="rounded-xl border border-border bg-surface p-6 sm:p-8"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <h1
              id="p02-heading"
              className="text-2xl font-bold leading-tight text-navy sm:text-[32px]"
            >
              Jelajahi Bidang Karier
            </h1>
            <p className="text-sm leading-relaxed text-text-muted sm:text-base">
              Pilih bidang pekerjaan yang ingin kamu kenali lebih dekat untuk
              melihat subbidang dan kelompok profesi yang tersedia.
            </p>
          </div>

          <div className="shrink-0">
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.PROFESSIONS}>Buka Daftar Profesi</Link>
            </Button>
          </div>
        </div>

        <div className="mt-6 border-t border-border pt-5">
          <SearchInput
            id="p02-category-search"
            value={searchInput}
            onChange={(nextValue) => {
              setDraftSearch({ syncedFor: activeQuery, value: nextValue })
              if (nextValue === '' && activeQuery !== '') {
                setSearchParams({})
              }
            }}
            onSubmit={handleSearchSubmit}
            label="Cari bidang pekerjaan"
            placeholder="Cari nama atau kata kunci bidang, misalnya Teknologi atau Kesehatan..."
            buttonLabel="Cari Bidang"
          />
        </div>
      </motion.section>

      {/* Content Area: Loading / Error / Empty / Category Grid */}
      <section aria-labelledby="p02-list-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="p02-list-heading" className="text-xl font-semibold text-navy">
            {activeQuery
              ? `Hasil pencarian bidang untuk "${activeQuery}"`
              : 'Daftar Bidang Pekerjaan'}
          </h2>
          {loadStatus === 'success' && categories.length > 0 && (
            <p className="text-sm text-text-muted">
              Menampilkan {categories.length} bidang
            </p>
          )}
        </div>

        {loadStatus === 'loading' && <CategoryGridSkeleton />}

        {loadStatus === 'error' && (
          <ErrorState
            title="Daftar bidang pekerjaan belum dapat dimuat"
            message={
              error?.message ??
              'Terjadi kendala saat menghubungi server. Silakan coba lagi.'
            }
            requestId={error?.request_id}
            onRetry={handleRetry}
            secondaryAction={
              <Button asChild variant="secondary" size="sm">
                <Link to={ROUTES.PROFESSIONS}>Lihat Daftar Profesi</Link>
              </Button>
            }
          />
        )}

        {loadStatus === 'success' && categories.length === 0 && (
          <EmptyState
            title={
              activeQuery
                ? `Bidang "${activeQuery}" tidak ditemukan`
                : 'Belum ada bidang pekerjaan tersedia'
            }
            description={
              activeQuery
                ? 'Coba ubah kata kunci pencarian atau tampilkan semua bidang pekerjaan yang tersedia.'
                : 'Data bidang pekerjaan berstatus Published belum tersedia saat ini.'
            }
            actionLabel={
              activeQuery ? 'Tampilkan Semua Bidang' : 'Buka Daftar Profesi'
            }
            onAction={activeQuery ? handleResetSearch : undefined}
            actionTo={activeQuery ? undefined : ROUTES.PROFESSIONS}
          />
        )}

        {loadStatus === 'success' && categories.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => {
              const categoryParam = category.slug ?? String(category.id)
              const targetPath = buildPath.exploreCategory(categoryParam)

              return (
                <Card
                  key={String(category.id)}
                  interactive
                  className="flex flex-col justify-between"
                >
                  <CardHeader className="space-y-2 pb-4">
                    <CardTitle className="text-lg font-semibold text-navy">
                      {category.name}
                    </CardTitle>
                    <p className="text-sm leading-relaxed text-text-muted">
                      {category.description && category.description.trim().length > 0
                        ? category.description
                        : 'Deskripsi bidang belum tersedia.'}
                    </p>
                  </CardHeader>

                  <CardContent className="border-t border-border/70 pt-3.5">
                    <Link
                      to={targetPath}
                      className="inline-flex items-center rounded-sm text-sm font-medium text-teal-strong transition-colors hover:text-teal-hover hover:underline"
                    >
                      Lihat subbidang →
                    </Link>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

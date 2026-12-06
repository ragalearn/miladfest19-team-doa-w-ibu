import { Bookmark, BookmarkCheck, ExternalLink, Info } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ApiClientError, normalizeUnknownError, userApi } from '@/api'
import { useToast } from '@/app/useToast'
import {
  Breadcrumb,
  Button,
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
  NotFoundState,
  Pagination,
} from '@/components/ui'
import { buildPath, ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import type {
  ExplorationSessionResponse,
  OccupationSummaryDto,
  OpaqueId,
  PublicationStatus,
} from '@/types'
import { loadExplorationDraft } from './explorationDraftStorage'

interface ExplorationLocationState {
  sessionResponse?: ExplorationSessionResponse
}

const ITEMS_PER_PAGE = 20

function isVisibleOccupation(status?: PublicationStatus): boolean {
  return status === undefined || status === 'Published'
}

function formatFilterSummary(filterSummary: Record<string, unknown> | undefined): string {
  if (!filterSummary || Object.keys(filterSummary).length === 0) {
    return 'Eksplorasi umum semua bidang profesi'
  }

  const parts: string[] = []
  const activities = filterSummary.activity_preferences
  if (Array.isArray(activities)) {
    const clean = activities.filter(
      (item): item is string => typeof item === 'string' && item.trim().length > 0,
    )
    if (clean.length > 0) {
      parts.push(clean.join(', '))
    }
  }

  const taxonomyParts: string[] = []
  for (const key of ['category_name', 'subcategory_name', 'group_name', 'category', 'subcategory', 'group']) {
    const val = filterSummary[key]
    if (typeof val === 'string' && val.trim().length > 0) {
      taxonomyParts.push(val.trim())
    }
  }
  if (taxonomyParts.length > 0) {
    parts.push(taxonomyParts.join(' / '))
  } else if (filterSummary.explore_all === true) {
    parts.push('Semua bidang')
  } else if (filterSummary.undecided === true) {
    parts.push('Eksplorasi terbuka (Belum tahu)')
  }

  if (parts.length === 0) {
    return 'Berdasarkan pilihan eksplorasi tersimpan'
  }
  return `Berdasarkan: ${parts.join(' · ')}`
}

export function ExplorationResultsPage() {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()

  const locationState = (location.state as ExplorationLocationState | null) ?? null
  const querySessionId = searchParams.get('sessionId')
  const draftSessionId = useMemo(() => loadExplorationDraft().last_session_id, [])

  const effectiveSessionId: OpaqueId | null =
    querySessionId ??
    locationState?.sessionResponse?.session_id ??
    draftSessionId ??
    null

  const [session, setSession] = useState<ExplorationSessionResponse | null>(() => {
    const stateSession = locationState?.sessionResponse
    if (
      stateSession &&
      (!querySessionId || String(stateSession.session_id) === String(querySessionId))
    ) {
      return stateSession
    }
    return null
  })

  const [reloadNonce, setReloadNonce] = useState(0)
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    if (!effectiveSessionId) {
      return false
    }
    const stateSession = locationState?.sessionResponse
    return !(
      stateSession &&
      (!querySessionId || String(stateSession.session_id) === String(querySessionId))
    )
  })
  const [loadError, setLoadError] = useState<ApiClientError | null>(null)
  const [savedOccupationIds, setSavedOccupationIds] = useState<Set<string>>(
    () => new Set(),
  )
  const [savingId, setSavingId] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => {
    const controller = new AbortController()

    // DOC-04 §7.2 / Table 21: U05 reads exploration results from the active exploration
    // session snapshot (GET /api/career-exploration/results/{sessionId}), never general /public/occupations.
    if (
      effectiveSessionId !== null &&
      (!session || !Array.isArray(session.results))
    ) {
      void (async () => {
        try {
          const res = await userApi.getExplorationResults(
            effectiveSessionId,
            controller.signal,
          )
          if (!controller.signal.aborted) {
            setSession(res.data)
            setCurrentPage(1)
          }
        } catch (error) {
          if (!controller.signal.aborted) {
            setLoadError(normalizeUnknownError(error))
          }
        } finally {
          if (!controller.signal.aborted) {
            setIsLoading(false)
          }
        }
      })()
    }

    // Best-effort sync of already-saved careers so the "Tersimpan" state is accurate.
    void (async () => {
      try {
        const savedRes = await userApi.getSavedCareers(1, 50, controller.signal)
        if (controller.signal.aborted) {
          return
        }
        const ids = new Set(
          (savedRes.data ?? []).map((entry) => String(entry.occupation.id)),
        )
        setSavedOccupationIds(ids)
      } catch {
        // Non-blocking: saving still works cleanly via POST /api/me/saved-careers
      }
    })()

    return () => controller.abort()
  }, [effectiveSessionId, reloadNonce, session])

  const handleRetryResults = () => {
    if (effectiveSessionId === null) {
      return
    }
    setIsLoading(true)
    setLoadError(null)
    setReloadNonce((n) => n + 1)
  }

  const publishedResults: OccupationSummaryDto[] = useMemo(() => {
    const raw = session?.results ?? []
    return raw.filter((item) => isVisibleOccupation(item.publication_status))
  }, [session?.results])

  const totalPages = Math.max(1, Math.ceil(publishedResults.length / ITEMS_PER_PAGE))
  const paginatedResults = useMemo(() => {
    const safePage = Math.min(currentPage, totalPages)
    const start = (safePage - 1) * ITEMS_PER_PAGE
    return publishedResults.slice(start, start + ITEMS_PER_PAGE)
  }, [currentPage, publishedResults, totalPages])

  const handleSaveOccupation = async (occupation: OccupationSummaryDto) => {
    const key = String(occupation.id)
    const wasAlreadySaved = savedOccupationIds.has(key)
    setSavingId(key)
    try {
      // DOC-04 §9.2 / Table 27: POST /api/me/saved-careers duplicate may return 200 OK or 409 Conflict
      // depending on final BE-01 policy; frontend remains compatible with both outcomes.
      await userApi.saveCareer(occupation.id)
      setSavedOccupationIds((prev) => new Set(prev).add(key))
      showToast({
        variant: wasAlreadySaved ? 'info' : 'success',
        title: wasAlreadySaved ? 'Sudah tersimpan' : 'Profesi disimpan',
        description: wasAlreadySaved
          ? `${occupation.name} sudah ada di daftar Profesi Tersimpan kamu.`
          : `${occupation.name} ditambahkan ke daftar Profesi Tersimpan.`,
      })
    } catch (error) {
      const normalized = normalizeUnknownError(error)
      if (normalized.status === 409) {
        setSavedOccupationIds((prev) => new Set(prev).add(key))
        showToast({
          variant: 'info',
          title: 'Sudah tersimpan',
          description: `${occupation.name} sudah ada di daftar Profesi Tersimpan kamu.`,
        })
      } else {
        showToast({
          variant: 'error',
          title: 'Gagal menyimpan profesi',
          description: normalized.message,
        })
      }
    } finally {
      setSavingId(null)
    }
  }

  if (effectiveSessionId === null && !session) {
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Kamu Mau Jadi Apa?', to: ROUTES.APP_EXPLORATION_PREFERENCES },
            { label: 'Hasil' },
          ]}
        />
        <EmptyState
          title="Belum ada sesi eksplorasi aktif"
          description="Pilih preferensi aktivitas atau bidang karier terlebih dahulu untuk melihat daftar profesi."
          actionLabel="Mulai Eksplorasi"
          actionTo={ROUTES.APP_EXPLORATION_PREFERENCES}
        />
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Kamu Mau Jadi Apa?', to: ROUTES.APP_EXPLORATION_PREFERENCES },
            { label: 'Hasil' },
          ]}
        />
        <LoadingState
          title="Memuat hasil eksplorasi profesi..."
          description="Mengambil daftar profesi berstatus Published tanpa skor kecocokan personal."
        />
      </div>
    )
  }

  if (loadError) {
    if (loadError.kind === 'forbidden') {
      return (
        <div className="py-4">
          <ForbiddenState
            title="Sesi Eksplorasi Tidak Dapat Diakses"
            message={loadError.message}
            backTo={ROUTES.APP_EXPLORATION_FILTER}
            backLabel="Kembali ke Filter Bidang"
          />
        </div>
      )
    }
    if (loadError.kind === 'not_found') {
      return (
        <div className="py-4">
          <NotFoundState
            title="Sesi Eksplorasi Tidak Ditemukan"
            message={loadError.message}
            backTo={ROUTES.APP_EXPLORATION_FILTER}
            backLabel="Buat Eksplorasi Baru"
          />
        </div>
      )
    }
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Kamu Mau Jadi Apa?', to: ROUTES.APP_EXPLORATION_PREFERENCES },
            { label: 'Hasil' },
          ]}
        />
        <ErrorState
          title="Hasil eksplorasi gagal dimuat"
          message={loadError.message}
          requestId={loadError.request_id}
          onRetry={handleRetryResults}
          secondaryAction={
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.APP_EXPLORATION_FILTER}>Ubah Filter Bidang</Link>
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: 'easeOut' }}
      className="space-y-6"
    >
      <Breadcrumb
        items={[
          { label: 'Kamu Mau Jadi Apa?', to: ROUTES.APP_EXPLORATION_PREFERENCES },
          { label: 'Hasil' },
        ]}
      />

      <header className="space-y-2">
        <h1 className="break-words text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          Profesi yang bisa kamu jelajahi
        </h1>
        <p className="text-sm text-text-muted">
          {formatFilterSummary(session?.filter_summary)}
        </p>
        <p className="flex items-start gap-2 text-sm font-medium text-teal-strong">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Daftar ini tidak memberi skor kecocokan. Gunakan sebagai bahan
            menjelajah.
          </span>
        </p>
      </header>

      {publishedResults.length === 0 ? (
        <EmptyState
          title="Belum ada profesi yang sesuai dengan filter ini"
          description="Coba longgarkan kategori bidang atau pilih opsi Jelajahi Semua Bidang."
          actionLabel="Ubah Filter Bidang"
          actionTo={ROUTES.APP_EXPLORATION_FILTER}
        />
      ) : (
        <>
          <ul
            aria-label="Daftar hasil eksplorasi profesi"
            className="divide-y divide-border rounded-xl border border-border bg-surface"
          >
            {paginatedResults.map((item) => {
              const key = String(item.id)
              const isSaved = savedOccupationIds.has(key)
              const isSaving = savingId === key
              const secondaryParts = [
                item.activity_summary,
                item.workplace_summary,
              ].filter((part): part is string => Boolean(part && part.trim().length > 0))

              return (
                <li
                  key={key}
                  className="flex flex-col gap-4 px-5 py-4 transition-colors hover:bg-surface-muted/40 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 space-y-1.5">
                    <h2 className="text-base font-semibold text-navy sm:text-lg">
                      {item.name}
                    </h2>
                    {item.short_description && (
                      <p className="text-sm leading-relaxed text-text">
                        {item.short_description}
                      </p>
                    )}
                    {secondaryParts.length > 0 && (
                      <p className="text-xs leading-relaxed text-teal-strong sm:text-sm">
                        {secondaryParts.join(' · ')}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
                    <Button asChild variant="link" size="sm">
                      <Link to={buildPath.professionDetail(item.slug)}>
                        <span>Lihat detail</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>

                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      isLoading={isSaving}
                      loadingText="Menyimpan..."
                      disabled={isSaved || isSaving}
                      onClick={() => {
                        void handleSaveOccupation(item)
                      }}
                    >
                      {isSaved ? (
                        <>
                          <BookmarkCheck className="h-4 w-4 text-teal-strong" aria-hidden="true" />
                          <span>Tersimpan</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-4 w-4" aria-hidden="true" />
                          <span>Simpan</span>
                        </>
                      )}
                    </Button>

                    <Button asChild variant="secondary" size="sm">
                      <Link to={buildPath.readiness(item.id)}>Cek kesiapan</Link>
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>

          <Pagination
            currentPage={currentPage}
            lastPage={totalPages}
            total={publishedResults.length}
            perPage={ITEMS_PER_PAGE}
            itemLabel="profesi"
            onPageChange={setCurrentPage}
          />
        </>
      )}

      <div className="pt-1">
        <Button asChild variant="secondary" size="sm">
          <Link to={ROUTES.APP_EXPLORATION_FILTER}>Kembali ke Filter Bidang</Link>
        </Button>
      </div>
    </motion.div>
  )
}

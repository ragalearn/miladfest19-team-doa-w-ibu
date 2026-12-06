import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  RefreshCw,
} from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ApiClientError, normalizeUnknownError, userApi } from '@/api'
import { useToast } from '@/app/useToast'
import {
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
  NotFoundState,
  NoticeBanner,
  StatusLabel,
} from '@/components/ui'
import { buildPath, ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import { formatDateWib } from '@/lib/formatDate'
import type { MatchingRunResponse } from '@/types'
import { loadCachedMatchingRun } from './matchingDraftStorage'

interface MatchingResultLocationState {
  runResponse?: MatchingRunResponse
}

const INITIAL_VISIBLE_RESULTS = 3

export function CareerMatchingResultsPage() {
  const { runId } = useParams<{ runId: string }>()
  const location = useLocation()
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()

  const locationRun =
    (location.state as MatchingResultLocationState | null)?.runResponse ?? null

  const initialRun =
    locationRun && (!runId || String(locationRun.run_id) === String(runId))
      ? locationRun
      : runId
        ? loadCachedMatchingRun(runId)
        : null

  const [reloadNonce, setReloadNonce] = useState(0)
  const [runData, setRunData] = useState<MatchingRunResponse | null>(initialRun)
  const [isLoading, setIsLoading] = useState<boolean>(
    () => Boolean(runId) && !initialRun,
  )
  const [loadError, setLoadError] = useState<ApiClientError | null>(null)
  const [showAllResults, setShowAllResults] = useState(false)
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set())
  const [savingId, setSavingId] = useState<string | null>(null)

  useEffect(() => {
    if (!runId) {
      return
    }
    const controller = new AbortController()

    if (!runData || String(runData.run_id) !== String(runId)) {
      void (async () => {
        try {
          const res = await userApi.getMatchingRun(runId, controller.signal)
          if (!controller.signal.aborted) {
            setRunData(res.data)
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

    // Best-effort sync of saved careers status
    void (async () => {
      try {
        const savedRes = await userApi.getSavedCareers(1, 50, controller.signal)
        if (controller.signal.aborted) {
          return
        }
        setSavedIds(
          new Set((savedRes.data ?? []).map((entry) => String(entry.occupation.id))),
        )
      } catch {
        // Non-blocking
      }
    })()

    return () => controller.abort()
  }, [reloadNonce, runData, runId])

  const handleRetry = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadNonce((n) => n + 1)
  }

  const handleSaveOccupation = async (occupationId: string | number, name: string) => {
    const key = String(occupationId)
    const alreadySaved = savedIds.has(key)
    setSavingId(key)
    try {
      // DOC-04 Table 27: compatible with both 200 idempotent & 201 created
      await userApi.saveCareer(occupationId)
      setSavedIds((prev) => new Set(prev).add(key))
      showToast({
        variant: alreadySaved ? 'info' : 'success',
        title: alreadySaved ? 'Sudah tersimpan' : 'Profesi disimpan',
        description: alreadySaved
          ? `${name} sudah ada di Profesi Tersimpan kamu.`
          : `${name} ditambahkan ke Profesi Tersimpan.`,
      })
    } catch (error) {
      const normalized = normalizeUnknownError(error)
      if (normalized.status === 409) {
        setSavedIds((prev) => new Set(prev).add(key))
        showToast({
          variant: 'info',
          title: 'Sudah tersimpan',
          description: `${name} sudah ada di Profesi Tersimpan kamu.`,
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

  if (!runId) {
    return (
      <NotFoundState
        title="ID Hasil Matching Tidak Ditemukan"
        message="Jalankan analisis matching terlebih dahulu untuk melihat hasil kecocokan profesi."
        backTo={ROUTES.APP_MATCHING}
        backLabel="Isi Form Matching"
      />
    )
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Kamu Bisa Jadi Apa?', to: ROUTES.APP_MATCHING },
            { label: 'Hasil' },
          ]}
        />
        <LoadingState
          title="Memuat hasil matching profesi..."
          description="Mengambil hasil analisis dan versi algoritma dari backend."
        />
      </div>
    )
  }

  if (loadError) {
    if (loadError.kind === 'forbidden') {
      return (
        <div className="py-4">
          <ForbiddenState
            title="Hasil Matching Tidak Dapat Diakses"
            message={loadError.message}
            backTo={ROUTES.APP_HOME}
            backLabel="Kembali ke Ringkasan"
          />
        </div>
      )
    }
    if (loadError.kind === 'not_found') {
      return (
        <div className="py-4">
          <NotFoundState
            title="Hasil Matching Tidak Ditemukan"
            message={loadError.message}
            backTo={ROUTES.APP_MATCHING}
            backLabel="Mulai Matching Baru"
          />
        </div>
      )
    }
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Kamu Bisa Jadi Apa?', to: ROUTES.APP_MATCHING },
            { label: 'Hasil' },
          ]}
        />
        <ErrorState
          title="Hasil matching gagal dimuat"
          message={loadError.message}
          requestId={loadError.request_id}
          onRetry={handleRetry}
        />
      </div>
    )
  }

  if (!runData) {
    return (
      <EmptyState
        title="Hasil matching belum tersedia"
        description="Belum ada hasil analisis untuk run ini."
        actionLabel="Mulai Matching"
        actionTo={ROUTES.APP_MATCHING}
      />
    )
  }

  const allResults = runData.results ?? []
  const visibleResults = showAllResults
    ? allResults
    : allResults.slice(0, INITIAL_VISIBLE_RESULTS)
  const hiddenCount = Math.max(0, allResults.length - visibleResults.length)

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: 'easeOut' }}
      className="space-y-6"
    >
      <Breadcrumb
        items={[
          { label: 'Kamu Bisa Jadi Apa?', to: ROUTES.APP_MATCHING },
          { label: 'Hasil' },
        ]}
      />

      <header className="space-y-3">
        <h1 className="break-words text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          Profesi yang relevan dengan profilmu
        </h1>
        <p className="text-sm text-text-muted sm:text-base">
          Hasil menunjukkan relevansi dengan profilmu, bukan peluang diterima
          kerja. Syarat wajib dinilai terpisah dari skor.
        </p>

        <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-teal-strong sm:text-sm">
            {runData.created_at && (
              <>
                <span>Dianalisis {formatDateWib(runData.created_at)}</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="break-all">
              Versi algoritma: {runData.algorithm_version}
            </span>
          </div>

          <Button asChild variant="secondary" size="sm" className="w-fit shrink-0">
            <Link to={ROUTES.APP_MATCHING}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Perbarui analisis</span>
            </Link>
          </Button>
        </div>
      </header>

      {runData.completeness && !runData.completeness.is_sufficient && (
        <NoticeBanner
          tone="warning"
          title="Catatan kelengkapan data dari backend"
          description={
            runData.completeness.warnings.length > 0
              ? runData.completeness.warnings.join(' ')
              : 'Lengkapi data profilmu agar hasil dan alasan semakin akurat.'
          }
        />
      )}

      {allResults.length === 0 ? (
        <EmptyState
          title="Belum ada kandidat profesi relevan ditemukan"
          description="Coba perbarui profil pendidikan, skill, atau minat lalu jalankan matching ulang."
          actionLabel="Perbarui Analisis"
          actionTo={ROUTES.APP_MATCHING}
        />
      ) : (
        <div className="space-y-5">
          {visibleResults.map((item, idx) => {
            const key = String(item.occupation.id)
            const isSaved = savedIds.has(key)
            const isSaving = savingId === key
            const occQuery = `?runId=${encodeURIComponent(String(runData.run_id))}&name=${encodeURIComponent(item.occupation.name)}${item.occupation.slug ? `&slug=${encodeURIComponent(item.occupation.slug)}` : ''}`

            return (
              <Card key={key}>
                <CardHeader className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <h2 className="text-lg font-bold text-navy sm:text-xl">
                      {idx + 1}. {item.occupation.name}
                    </h2>
                  </div>

                  {/* API-OD-05: Display backend relevance_label; only append score when backend provides numeric value */}
                  <Badge tone="teal" className="w-fit shrink-0">
                    <span>{item.relevance_label}</span>
                    {item.relevance_score !== null &&
                      item.relevance_score !== undefined && (
                        <span>({item.relevance_score})</span>
                      )}
                  </Badge>
                </CardHeader>

                <CardContent className="space-y-5 pt-4">
                  {/* Two-column reasons & gaps */}
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-navy">
                        Alasan kecocokan
                      </h3>
                      {item.reasons.length === 0 ? (
                        <p className="text-sm text-text-muted">
                          Belum ada rincian alasan dari backend.
                        </p>
                      ) : (
                        <ul className="list-disc space-y-1 pl-4 text-sm text-text">
                          {item.reasons.map((reason, rIdx) => (
                            <li key={`reason-${rIdx}`}>{reason}</li>
                          ))}
                        </ul>
                      )}

                      {item.supporting_skills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {item.supporting_skills.map((skillLabel) => (
                            <Badge key={skillLabel} tone="neutral">
                              {skillLabel}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-navy">
                        Yang perlu ditingkatkan
                      </h3>
                      {item.gaps.length === 0 ? (
                        <p className="text-sm text-text-muted">
                          Tidak ada catatan kesenjangan utama.
                        </p>
                      ) : (
                        <ul className="list-disc space-y-1 pl-4 text-sm text-text">
                          {item.gaps.map((gapText, gIdx) => (
                            <li key={`gap-${gIdx}`}>{gapText}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  {/* Mandatory Requirements separated strictly from relevance */}
                  <div className="space-y-2 rounded-lg border border-border bg-surface-muted/50 p-3.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-navy">
                      Syarat wajib (dinilai terpisah dari relevansi)
                    </h3>
                    {item.requirement_status.length === 0 ? (
                      <p className="text-xs text-text-muted">
                        Belum ada syarat wajib khusus tercatat.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {item.requirement_status.map((req, qIdx) => (
                          <div
                            key={`req-${qIdx}`}
                            className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface px-2.5 py-1.5"
                          >
                            <span className="text-xs font-medium text-text">
                              {req.requirement_label}
                            </span>
                            <StatusLabel status={req.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 5 Card Actions matching PDF hal. 140 */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <Button asChild variant="secondary" size="sm">
                      <Link
                        to={`${buildPath.skillGap(item.occupation.id)}?sourceRunId=${encodeURIComponent(String(runData.run_id))}`}
                      >
                        Lihat Skill Gap
                      </Link>
                    </Button>

                    <Button asChild variant="secondary" size="sm">
                      <Link to={`${buildPath.workplace(item.occupation.id)}${occQuery}`}>
                        Tempat kerja
                      </Link>
                    </Button>

                    <Button asChild variant="secondary" size="sm">
                      <Link to={`${buildPath.education(item.occupation.id)}${occQuery}`}>
                        Jalur pendidikan
                      </Link>
                    </Button>

                    {item.occupation.slug ? (
                      <Button asChild variant="link" size="sm">
                        <Link to={buildPath.professionDetail(item.occupation.slug)}>
                          <span>Lihat detail profesi</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </Button>
                    ) : (
                      <Button asChild variant="link" size="sm">
                        <Link to={ROUTES.PROFESSIONS}>
                          <span>Daftar profesi</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      isLoading={isSaving}
                      loadingText="Menyimpan..."
                      disabled={isSaved || isSaving}
                      onClick={() => {
                        void handleSaveOccupation(
                          item.occupation.id,
                          item.occupation.name,
                        )
                      }}
                    >
                      {isSaved ? (
                        <>
                          <BookmarkCheck
                            className="h-4 w-4 text-teal-strong"
                            aria-hidden="true"
                          />
                          <span>Tersimpan</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-4 w-4" aria-hidden="true" />
                          <span>Simpan</span>
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}

          {hiddenCount > 0 && (
            <div className="pt-1">
              <Button
                type="button"
                variant="link"
                onClick={() => setShowAllResults(true)}
              >
                Lihat {hiddenCount} hasil lainnya →
              </Button>
            </div>
          )}
        </div>
      )}
    </motion.div>
  )
}

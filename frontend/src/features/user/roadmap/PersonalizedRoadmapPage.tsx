import { Check, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiClientError, normalizeUnknownError, userApi } from '@/api'
import { useToast } from '@/app/useToast'
import {
  Breadcrumb,
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
  NotFoundState,
  StatusLabel,
} from '@/components/ui'
import { buildPath, ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import { cn } from '@/lib/cn'
import type { OpaqueId, RoadmapStageStatus, UserRoadmapDto } from '@/types'

const STAGE_STATUS_OPTIONS: readonly RoadmapStageStatus[] = [
  'Belum Dimulai',
  'Sedang Berjalan',
  'Selesai',
]

function isSafeHttpUrl(url: string | null | undefined): url is string {
  if (!url) {
    return false
  }
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function PersonalizedRoadmapPage() {
  const { id: roadmapId } = useParams<{ id: string }>()
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()

  const [reloadNonce, setReloadNonce] = useState(0)
  const [roadmap, setRoadmap] = useState<UserRoadmapDto | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(roadmapId))
  const [loadError, setLoadError] = useState<ApiClientError | null>(null)
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set())
  const [updatingStageId, setUpdatingStageId] = useState<string | null>(null)

  useEffect(() => {
    if (!roadmapId) {
      return
    }
    const controller = new AbortController()
    void (async () => {
      try {
        const res = await userApi.getRoadmapDetail(roadmapId, controller.signal)
        if (!controller.signal.aborted) {
          setRoadmap(res.data)
          if (res.data.stages.length > 0) {
            setExpandedIds(new Set([String(res.data.stages[0].id)]))
          }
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

    return () => controller.abort()
  }, [roadmapId, reloadNonce])

  const handleRetry = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadNonce((n) => n + 1)
  }

  const toggleExpanded = (stageId: OpaqueId) => {
    const key = String(stageId)
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(key)) {
        next.delete(key)
      } else {
        next.add(key)
      }
      return next
    })
  }

  const handleStageStatusChange = async (
    stageId: OpaqueId,
    nextStatus: RoadmapStageStatus,
  ) => {
    if (!roadmap) {
      return
    }
    const stageKey = String(stageId)
    const previousRoadmap = roadmap
    const targetStage = roadmap.stages.find((s) => String(s.id) === stageKey)
    if (!targetStage || targetStage.status === nextStatus) {
      return
    }

    // Optimistic stage status update (keeps backend progress_summary until refreshed)
    setUpdatingStageId(stageKey)
    setRoadmap({
      ...roadmap,
      stages: roadmap.stages.map((s) =>
        String(s.id) === stageKey ? { ...s, status: nextStatus } : s,
      ),
    })

    try {
      await userApi.updateRoadmapStageStatus(roadmap.id, stageId, nextStatus)
      // Refresh authoritative backend detail (including backend progress_summary) best-effort
      try {
        const refreshed = await userApi.getRoadmapDetail(roadmap.id)
        setRoadmap(refreshed.data)
      } catch {
        // Keep updated stage status if refresh fails transiently
      }
      showToast({
        variant: 'success',
        title: 'Status tahap diperbarui',
        description: `${targetStage.title} ditandai "${nextStatus}".`,
      })
    } catch (error) {
      setRoadmap(previousRoadmap)
      const normalized = normalizeUnknownError(error)
      showToast({
        variant: 'error',
        title: 'Gagal memperbarui status tahap',
        description: normalized.message,
      })
    } finally {
      setUpdatingStageId(null)
    }
  }

  if (!roadmapId) {
    return (
      <NotFoundState
        title="Roadmap tidak ditemukan"
        message="Pilih atau buat roadmap dari halaman detail profesi atau pengembangan skill."
        backTo={ROUTES.APP_HOME}
        backLabel="Kembali ke Ringkasan"
      />
    )
  }

  if (isLoading) {
    return (
      <LoadingState
        title="Memuat roadmap pengembangan..."
        description="Mengambil tahapan roadmap dan progresmu saat ini."
      />
    )
  }

  if (loadError) {
    if (loadError.status === 403) {
      return (
        <ForbiddenState
          title="Akses roadmap ditolak"
          message={loadError.message}
          backTo={ROUTES.APP_HOME}
          backLabel="Kembali ke Ringkasan"
        />
      )
    }
    if (loadError.status === 404) {
      return (
        <NotFoundState
          title="Roadmap Tidak Ditemukan"
          message={loadError.message}
          backTo={ROUTES.APP_HOME}
          backLabel="Kembali ke Ringkasan"
        />
      )
    }
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Ringkasan', to: ROUTES.APP_HOME },
            { label: 'Roadmap' },
          ]}
        />
        <ErrorState
          title="Roadmap belum dapat dimuat"
          message={loadError.message}
          requestId={loadError.request_id}
          onRetry={handleRetry}
        />
      </div>
    )
  }

  if (!roadmap) {
    return (
      <EmptyState
        title="Roadmap belum tersedia"
        description="Belum ada data roadmap untuk ditampilkan."
        actionLabel="Kembali ke Ringkasan"
        actionTo={ROUTES.APP_HOME}
      />
    )
  }

  const orderedStages = [...roadmap.stages].sort((a, b) => a.sequence - b.sequence)

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: 'easeOut' }}
      className="space-y-6"
    >
      <Breadcrumb
        items={[
          { label: 'Ringkasan', to: ROUTES.APP_HOME },
          { label: 'Roadmap' },
        ]}
      />

      <header className="space-y-1.5">
        <h1 className="break-words text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          Roadmap: {roadmap.occupation.name || roadmap.title}
        </h1>
        <p className="text-sm text-text-muted sm:text-base">
          {roadmap.progress_summary || 'Ringkasan progres belum tersedia.'} Isi roadmap
          berasal dari template dan tidak bisa diubah; kamu hanya mengubah status
          tahap.
        </p>
      </header>

      {orderedStages.length === 0 ? (
        <EmptyState
          title="Belum ada tahapan pada roadmap ini"
          description="Template roadmap dari backend belum memiliki tahapan."
          actionLabel="Lihat Skill Gap"
          actionTo={buildPath.skillGap(roadmap.occupation.id)}
        />
      ) : (
        <div className="space-y-4">
          {orderedStages.map((stage) => {
            const stageKey = String(stage.id)
            const isExpanded = expandedIds.has(stageKey)
            const isCompleted = stage.status === 'Selesai'
            const isUpdating = updatingStageId === stageKey

            return (
              <Card
                key={stageKey}
                className={cn(
                  'transition-colors',
                  isExpanded
                    ? 'border-teal-strong bg-surface'
                    : 'border-border bg-surface',
                )}
              >
                <div className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                        isCompleted
                          ? 'bg-teal-strong text-white'
                          : 'border border-border-strong bg-surface-muted text-navy',
                      )}
                    >
                      {isCompleted ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        stage.sequence
                      )}
                    </span>

                    <div className="min-w-0 space-y-1">
                      <h2 className="break-words text-base font-semibold text-navy">
                        Tahap {stage.sequence}: {stage.title}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusLabel status={stage.status} />
                        {stage.estimated_duration_note && (
                          <span className="text-xs text-text-muted">
                            {stage.estimated_duration_note}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between lg:justify-end">
                    <div
                      role="group"
                      aria-label={`Ubah status ${stage.title}`}
                      className="grid grid-cols-3 rounded-lg border border-border bg-surface-muted p-0.5"
                    >
                      {STAGE_STATUS_OPTIONS.map((option) => {
                        const active = stage.status === option
                        return (
                          <button
                            key={option}
                            type="button"
                            disabled={isUpdating}
                            aria-pressed={active}
                            onClick={() => {
                              void handleStageStatusChange(stage.id, option)
                            }}
                            className={cn(
                              'min-h-[36px] rounded-md px-2 py-1 text-center text-xs font-medium leading-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong disabled:opacity-60 sm:px-2.5',
                              active && option === 'Selesai' && 'bg-teal-strong text-white shadow-xs',
                              active && option === 'Sedang Berjalan' && 'bg-teal-soft text-teal-strong',
                              active && option === 'Belum Dimulai' && 'bg-surface text-navy shadow-xs',
                              !active && 'text-text-muted hover:text-navy',
                            )}
                          >
                            {option}
                          </button>
                        )
                      })}
                    </div>

                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={`stage-panel-${stageKey}`}
                      onClick={() => toggleExpanded(stage.id)}
                      className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-navy hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
                    >
                      <span>{isExpanded ? 'Tutup detail' : 'Lihat detail'}</span>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <CardContent
                    id={`stage-panel-${stageKey}`}
                    className="grid gap-4 border-t border-border/70 pt-4 md:grid-cols-2"
                  >
                    <div className="min-w-0 space-y-3">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                          Tujuan
                        </p>
                        <p className="break-words text-sm leading-relaxed text-text">
                          {stage.objective?.trim() || 'Tujuan tahap belum tersedia.'}
                        </p>
                      </div>

                      <div className="space-y-1">
                        <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                          Skill terkait
                        </p>
                        {stage.related_skills.length === 0 ? (
                          <p className="text-sm text-text-muted">
                            Belum ada skill terkait tercatat.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {stage.related_skills.map((skill) => (
                              <span
                                key={String(skill.id)}
                                className="rounded-md border border-border bg-surface-muted px-2 py-0.5 text-xs font-medium text-navy"
                              >
                                {skill.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {stage.education_note && (
                        <div className="space-y-1">
                          <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                            Catatan pendidikan
                          </p>
                          <p className="break-words text-sm text-text">
                            {stage.education_note}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 space-y-3">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                          Aktivitas
                        </p>
                        {stage.practice_activities.length === 0 ? (
                          <p className="text-sm text-text-muted">
                            Aktivitas belum tersedia.
                          </p>
                        ) : (
                          <ul className="list-disc space-y-1 pl-4 text-sm text-text">
                            {stage.practice_activities.map((activity, idx) => (
                              <li key={`${stageKey}-act-${idx}`} className="break-words">
                                {activity}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="space-y-1">
                        <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                          Sumber belajar
                        </p>
                        {stage.resources.length === 0 ? (
                          <p className="text-sm text-text-muted">
                            Sumber belajar belum tersedia.
                          </p>
                        ) : (
                          <ul className="space-y-1.5">
                            {stage.resources.map((res) => (
                              <li key={String(res.id)} className="min-w-0 text-sm">
                                {isSafeHttpUrl(res.url) ? (
                                  <a
                                    href={res.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex max-w-full flex-wrap items-center gap-1.5 break-words font-medium text-teal-strong hover:underline"
                                  >
                                    <span className="break-words">{res.title}</span>
                                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  </a>
                                ) : (
                                  <span className="break-words font-medium text-navy">
                                    {res.title}
                                  </span>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>
            )
          })}
        </div>
      )}

      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
        <Button asChild variant="secondary" className="w-full sm:w-auto">
          <Link to={buildPath.skillGap(roadmap.occupation.id)}>
            Lihat Skill Gap
          </Link>
        </Button>

        <Button asChild variant="secondary" className="w-full sm:w-auto">
          <Link to={buildPath.readiness(roadmap.occupation.id)}>
            Kembali ke hasil
          </Link>
        </Button>
      </div>
    </motion.div>
  )
}

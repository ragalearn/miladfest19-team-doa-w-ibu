import { ArrowRight, ExternalLink, Info } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ApiClientError, normalizeUnknownError, publicApi, userApi } from '@/api'
import { useToast } from '@/app/useToast'
import {
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  EmptyState,
  ErrorState,
  LoadingState,
  NotFoundState,
  NoticeBanner,
  StatusLabel,
} from '@/components/ui'
import { buildPath, ROUTES } from '@/config/routes'
import { formatSkillLevelLabel } from '@/config/skillLevels'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import type {
  OpaqueId,
  SkillDevelopmentGuideDto,
  SkillGapItemDto,
  SkillGapStatus,
} from '@/types'

type GuideStatusGroup = 'Perlu Ditingkatkan' | 'Belum Dimiliki' | 'Belum Ada Informasi'

interface GuideWithOptionalBackendGap extends SkillDevelopmentGuideDto {
  current_level?: number | null
  status?: SkillGapStatus
}

interface SkillDevelopmentLocationState {
  skillGapItems?: SkillGapItemDto[]
  occupationName?: string
}

const GAP_GROUP_ORDER: readonly GuideStatusGroup[] = [
  'Perlu Ditingkatkan',
  'Belum Dimiliki',
  'Belum Ada Informasi',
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

export function SkillDevelopmentPage() {
  const { occupationId } = useParams<{ occupationId: string }>()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()

  const locationState = location.state as SkillDevelopmentLocationState | null
  const occupationNameParam =
    locationState?.occupationName ?? searchParams.get('name') ?? undefined
  const sourceAnalysisId = searchParams.get('analysisId') ?? searchParams.get('runId') ?? undefined

  const [reloadNonce, setReloadNonce] = useState(0)
  const [guides, setGuides] = useState<GuideWithOptionalBackendGap[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(occupationId))
  const [loadError, setLoadError] = useState<ApiClientError | null>(null)
  const [selectedSkillIds, setSelectedSkillIds] = useState<Set<string>>(() => new Set())
  const [isCreatingRoadmap, setIsCreatingRoadmap] = useState(false)

  useEffect(() => {
    if (!occupationId) {
      return
    }
    const controller = new AbortController()
    void (async () => {
      try {
        const res = await publicApi.getSkillDevelopmentGuides(
          occupationId,
          controller.signal,
        )
        if (!controller.signal.aborted) {
          setGuides(res.data as GuideWithOptionalBackendGap[])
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
  }, [occupationId, reloadNonce])

  const handleRetry = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadNonce((n) => n + 1)
  }

  // Only consume authoritative backend gap statuses (passed from U11 state or returned by backend).
  // Frontend NEVER computes status from current_level vs target_level.
  const personalGapMap = useMemo(() => {
    const map = new Map<string, SkillGapItemDto>()
    for (const item of locationState?.skillGapItems ?? []) {
      map.set(String(item.skill.id), item)
    }
    return map
  }, [locationState?.skillGapItems])

  const hasAuthoritativePersonalGap = useMemo(() => {
    if (personalGapMap.size > 0) {
      return true
    }
    return guides.some((g) => g.status !== undefined)
  }, [guides, personalGapMap])

  const groupedGuides = useMemo(() => {
    const groups: Record<GuideStatusGroup, Array<{ guide: GuideWithOptionalBackendGap; gap?: SkillGapItemDto }>> = {
      'Perlu Ditingkatkan': [],
      'Belum Dimiliki': [],
      'Belum Ada Informasi': [],
    }
    const otherGuides: Array<{ guide: GuideWithOptionalBackendGap; gap?: SkillGapItemDto }> = []

    for (const guide of guides) {
      const gap = personalGapMap.get(String(guide.skill_id))
      const authoritativeStatus = gap?.status ?? guide.status
      if (
        authoritativeStatus === 'Perlu Ditingkatkan' ||
        authoritativeStatus === 'Belum Dimiliki' ||
        authoritativeStatus === 'Belum Ada Informasi'
      ) {
        groups[authoritativeStatus].push({ guide, gap })
      } else {
        otherGuides.push({ guide, gap })
      }
    }

    return { groups, otherGuides }
  }, [guides, personalGapMap])

  const toggleSkillSelection = (skillId: OpaqueId) => {
    const key = String(skillId)
    setSelectedSkillIds((prev) => {
      const next = new Set(prev)
      if (next.has(key)) {
        next.delete(key)
      } else {
        next.add(key)
      }
      return next
    })
  }

  const handleProceedToRoadmap = async () => {
    if (!occupationId) {
      return
    }
    setIsCreatingRoadmap(true)
    try {
      // DOC-04 §9.1: selected_priorities on POST /api/me/roadmaps is OPEN (waiting BE-02 approval).
      // Use shared FE-01 userApi.createRoadmap signature with occupationId & optional sourceAnalysisId.
      const created = await userApi.createRoadmap(occupationId, sourceAnalysisId)
      showToast({
        variant: 'success',
        title: 'Roadmap profesi berhasil dibuat',
        description: 'Membuka roadmap pengembangan karier untuk profesi target.',
      })
      navigate(buildPath.roadmap(created.data.id))
    } catch (error) {
      const normalized = normalizeUnknownError(error)
      showToast({
        variant: 'error',
        title: 'Gagal membuka roadmap',
        description: normalized.message,
      })
    } finally {
      setIsCreatingRoadmap(false)
    }
  }

  if (!occupationId) {
    return (
      <NotFoundState
        title="Profesi belum dipilih"
        message="Pilih profesi target terlebih dahulu dari hasil kesiapan atau skill gap."
        backTo={ROUTES.APP_HOME}
        backLabel="Kembali ke Ringkasan"
      />
    )
  }

  if (isLoading) {
    return (
      <LoadingState
        title="Memuat panduan pengembangan skill..."
        description="Menyiapkan latihan, praktik, dan sumber belajar informatif."
      />
    )
  }

  if (loadError) {
    if (loadError.status === 404) {
      return (
        <div className="space-y-6">
          <Breadcrumb
            items={[
              { label: 'Kamu Bisa Jadi Apa?', to: ROUTES.APP_MATCHING },
              { label: 'Pengembangan skill' },
            ]}
          />
          <NotFoundState
            title="Panduan Pengembangan Tidak Ditemukan"
            message={loadError.message}
            backTo={buildPath.skillGap(occupationId)}
            backLabel="Kembali ke Skill Gap"
          />
        </div>
      )
    }
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Kamu Bisa Jadi Apa?', to: ROUTES.APP_MATCHING },
            { label: 'Pengembangan skill' },
          ]}
        />
        <ErrorState
          title="Panduan pengembangan skill gagal dimuat"
          message={loadError.message}
          requestId={loadError.request_id}
          onRetry={handleRetry}
        />
      </div>
    )
  }

  const renderGuideCard = (
    guide: GuideWithOptionalBackendGap,
    gap?: SkillGapItemDto,
    groupStatus?: SkillGapStatus,
  ) => {
    const key = String(guide.skill_id)
    const isChecked = selectedSkillIds.has(key)
    const personalCurrentLevel = gap?.current_level ?? guide.current_level
    const effectiveTargetLevel = gap?.target_level ?? guide.target_level
    const effectiveStatus = groupStatus ?? gap?.status ?? guide.status
    const hasPersonalLevel = personalCurrentLevel !== undefined

    return (
      <Card key={String(guide.id)} className="border-border bg-surface">
        <CardHeader className="flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="break-words text-lg text-navy">
                {guide.skill_name}
              </CardTitle>
              {guide.priority && (
                <Badge tone="neutral">Prioritas: {guide.priority}</Badge>
              )}
              {effectiveStatus &&
                effectiveStatus !== 'Data target belum tersedia' && (
                  <StatusLabel status={effectiveStatus} />
                )}
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-teal-strong">
              {hasPersonalLevel ? (
                <span>
                  Levelmu:{' '}
                  {personalCurrentLevel === null
                    ? 'Belum Ada Informasi (Unknown)'
                    : formatSkillLevelLabel(personalCurrentLevel)}{' '}
                  →{' '}
                </span>
              ) : null}
              <span>
                Target:{' '}
                {effectiveTargetLevel !== null && effectiveTargetLevel !== undefined
                  ? formatSkillLevelLabel(effectiveTargetLevel)
                  : 'Target belum tersedia'}
              </span>
            </div>
          </div>

          <label className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2.5 self-start rounded-lg px-2 py-1 text-sm font-medium text-navy hover:bg-surface-muted sm:self-center">
            <Checkbox
              checked={isChecked}
              onCheckedChange={() => toggleSkillSelection(guide.skill_id)}
              aria-label={`Masukkan ${guide.skill_name} ke roadmap`}
            />
            <span>Masukkan ke roadmap</span>
          </label>
        </CardHeader>

        <CardContent className="grid gap-5 pt-4 md:grid-cols-2">
          <div className="min-w-0 space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                Alasan
              </p>
              <p className="break-words text-sm leading-relaxed text-text">
                {guide.rationale?.trim() || 'Alasan pengembangan belum tersedia.'}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                Tujuan belajar
              </p>
              <p className="break-words text-sm leading-relaxed text-text">
                {guide.learning_objective?.trim() || 'Tujuan belajar belum tersedia.'}
              </p>
            </div>
          </div>

          <div className="min-w-0 space-y-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                Latihan dan proyek
              </p>
              {guide.suggested_activity || guide.practice_task ? (
                <ul className="list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-text">
                  {guide.suggested_activity && (
                    <li className="break-words">{guide.suggested_activity}</li>
                  )}
                  {guide.practice_task && (
                    <li className="break-words">{guide.practice_task}</li>
                  )}
                </ul>
              ) : (
                <p className="text-sm text-text-muted">
                  Latihan dan proyek praktik belum tersedia.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                Sumber belajar
              </p>
              {guide.resources.length === 0 ? (
                <p className="text-sm text-text-muted">
                  Sumber belajar belum tersedia.
                </p>
              ) : (
                <ul className="space-y-2">
                  {guide.resources.map((res) => (
                    <li key={String(res.id)} className="min-w-0 text-sm">
                      {isSafeHttpUrl(res.url) ? (
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex max-w-full flex-wrap items-center gap-1.5 break-words font-medium text-teal-strong hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
                        >
                          <span className="break-words">{res.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="break-words font-medium text-navy">
                          {res.title}
                        </span>
                      )}
                      {(res.source_name || res.provider || res.resource_type) && (
                        <p className="break-words text-xs text-text-muted">
                          {[res.resource_type, res.source_name ?? res.provider]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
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
          { label: 'Kamu Bisa Jadi Apa?', to: ROUTES.APP_MATCHING },
          {
            label: 'Skill gap',
            to: buildPath.skillGap(occupationId),
          },
          { label: 'Pengembangan skill' },
        ]}
      />

      <header className="space-y-1.5">
        <h1 className="break-words text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          Pengembangan skill{occupationNameParam ? `: ${occupationNameParam}` : ''}
        </h1>
        <p className="text-sm text-text-muted sm:text-base">
          Fokus pada skill, latihan, dan proyek. Sumber belajar hanya referensi
          informatif.
        </p>
      </header>

      {!hasAuthoritativePersonalGap && guides.length > 0 && (
        <NoticeBanner
          tone="info"
          title="Status personal belum termuat otomatis pada tautan langsung"
          description="Endpoint panduan pengembangan tidak mengembalikan level skill pribadimu secara otomatis. Buka Skill Gap Analysis untuk melihat perbandingan level pribadimu, atau lengkapi profil skill di Profil Saya."
        />
      )}

      {guides.length === 0 ? (
        <EmptyState
          title="Panduan pengembangan skill belum tersedia"
          description="Belum ada panduan latihan atau sumber belajar terkurasi dari backend untuk profesi ini."
          actionLabel="Kembali ke Skill Gap"
          actionTo={buildPath.skillGap(occupationId)}
        />
      ) : hasAuthoritativePersonalGap ? (
        <div className="space-y-8">
          {GAP_GROUP_ORDER.map((groupName) => {
            const entries = groupedGuides.groups[groupName]
            if (entries.length === 0) {
              return null
            }
            return (
              <section key={groupName} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-navy">{groupName}</h2>
                  <StatusLabel status={groupName} />
                </div>

                {groupName === 'Belum Ada Informasi' ? (
                  <Card className="border-warning/30 bg-warning-bg/35">
                    <CardContent className="space-y-4 pt-5">
                      <div className="flex items-start gap-2.5 text-sm text-navy">
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
                        <div className="space-y-2">
                          <p>
                            Skill berikut belum memiliki informasi level pada profilmu
                            (Unknown/null), bukan berarti kamu belum memilikinya.
                          </p>
                          <Link
                            to={ROUTES.APP_PROFILE}
                            className="inline-flex items-center gap-1 font-medium text-teal-strong hover:underline"
                          >
                            <span>Lengkapi di Profil Saya</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {entries.map(({ guide, gap }) =>
                          renderGuideCard(guide, gap, groupName),
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {entries.map(({ guide, gap }) =>
                      renderGuideCard(guide, gap, groupName),
                    )}
                  </div>
                )}
              </section>
            )
          })}

          {groupedGuides.otherGuides.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-lg font-semibold text-navy">
                Panduan skill lainnya
              </h2>
              <div className="space-y-4">
                {groupedGuides.otherGuides.map(({ guide, gap }) =>
                  renderGuideCard(guide, gap),
                )}
              </div>
            </section>
          )}
        </div>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-navy">
              Panduan pengembangan skill profesi
            </h2>
            <Link
              to={ROUTES.APP_PROFILE}
              className="inline-flex items-center gap-1 text-sm font-medium text-teal-strong hover:underline"
            >
              <span>Lengkapi di Profil Saya</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="space-y-4">
            {guides.map((guide) => renderGuideCard(guide))}
          </div>
        </section>
      )}

      {selectedSkillIds.size > 0 && (
        <p className="text-xs leading-relaxed text-text-muted">
          {selectedSkillIds.size} skill ditandai secara lokal. Dukungan parameter
          pilihan prioritas (selected_priorities) pada pembuatan roadmap masih
          menunggu konfirmasi akhir kontrak backend (OPEN).
        </p>
      )}

      <p className="text-xs leading-relaxed text-text-muted">
        Tidak ada rekomendasi sertifikat generik, harga, atau fitur pembelian di
        halaman ini.
      </p>

      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
        <Button
          type="button"
          variant="primary"
          className="w-full sm:w-auto"
          isLoading={isCreatingRoadmap}
          loadingText="Membuka roadmap..."
          disabled={isCreatingRoadmap}
          onClick={() => {
            void handleProceedToRoadmap()
          }}
        >
          <span>Lanjut ke Roadmap</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>

        <Button asChild variant="secondary" className="w-full sm:w-auto">
          <Link to={buildPath.skillGap(occupationId)}>Kembali ke skill gap</Link>
        </Button>
      </div>
    </motion.div>
  )
}

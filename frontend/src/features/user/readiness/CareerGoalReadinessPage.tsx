import { Bookmark, BookmarkCheck, ExternalLink, HelpCircle, Map } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ApiClientError, normalizeUnknownError, userApi } from '@/api'
import { useToast } from '@/app/useToast'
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
  ForbiddenState,
  LoadingState,
  NotFoundState,
  NoticeBanner,
  StatusLabel,
} from '@/components/ui'
import { buildPath, ROUTES } from '@/config/routes'
import { formatSkillLevelLabel } from '@/config/skillLevels'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import type { ReadinessAnalysisResponse, SkillGapItemDto } from '@/types'

function renderSkillGapBadge(item: SkillGapItemDto) {
  if (item.status === 'Data target belum tersedia') {
    return (
      <Badge tone="neutral">
        <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Data target belum tersedia</span>
      </Badge>
    )
  }
  return <StatusLabel status={item.status} />
}

export function CareerGoalReadinessPage() {
  const { occupationId } = useParams<{ occupationId: string }>()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()

  const sourceRunId = searchParams.get('sourceRunId') ?? undefined
  const snapshotId = searchParams.get('snapshotId') ?? undefined

  const [reloadNonce, setReloadNonce] = useState(0)
  const [analysis, setAnalysis] = useState<ReadinessAnalysisResponse | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(
    () => Boolean(occupationId) && !snapshotId,
  )
  const [loadError, setLoadError] = useState<ApiClientError | null>(null)
  const [isSaved, setIsSaved] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [existingRoadmapId, setExistingRoadmapId] = useState<string | null>(null)
  const [isOpeningRoadmap, setIsOpeningRoadmap] = useState(false)

  useEffect(() => {
    if (!occupationId || snapshotId) {
      return
    }
    const controller = new AbortController()

    void (async () => {
      try {
        const res = await userApi.createReadinessAnalysis(
          occupationId,
          sourceRunId,
        )
        if (!controller.signal.aborted) {
          setAnalysis(res.data)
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

    // Best-effort check whether this occupation is already saved or has an active roadmap.
    void (async () => {
      const [savedResult, roadmapsResult] = await Promise.allSettled([
        userApi.getSavedCareers(1, 50, controller.signal),
        userApi.getRoadmaps(controller.signal),
      ])
      if (controller.signal.aborted) {
        return
      }
      if (savedResult.status === 'fulfilled') {
        const matchedSaved = (savedResult.value.data ?? []).some(
          (entry) => String(entry.occupation.id) === String(occupationId),
        )
        if (matchedSaved) {
          setIsSaved(true)
        }
      }
      if (roadmapsResult.status === 'fulfilled') {
        const matchedRoadmap = (roadmapsResult.value.data ?? []).find(
          (entry) => String(entry.occupation.id) === String(occupationId),
        )
        if (matchedRoadmap) {
          setExistingRoadmapId(String(matchedRoadmap.id))
        }
      }
    })()

    return () => controller.abort()
  }, [occupationId, reloadNonce, snapshotId, sourceRunId])

  const handleOpenOrCreateRoadmap = async () => {
    if (!analysis) {
      return
    }
    if (existingRoadmapId) {
      navigate(buildPath.roadmap(existingRoadmapId))
      return
    }
    setIsOpeningRoadmap(true)
    try {
      const created = await userApi.createRoadmap(
        analysis.occupation.id,
        analysis.readiness_id,
      )
      navigate(buildPath.roadmap(created.data.id))
    } catch (error) {
      const normalized = normalizeUnknownError(error)
      showToast({
        variant: 'error',
        title: 'Gagal membuka roadmap',
        description: normalized.message,
      })
    } finally {
      setIsOpeningRoadmap(false)
    }
  }

  const handleRetryAnalysis = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadNonce((n) => n + 1)
  }

  const handleSaveProfession = async () => {
    if (!analysis) {
      return
    }
    setIsSaving(true)
    try {
      await userApi.saveCareer(analysis.occupation.id)
      setIsSaved(true)
      showToast({
        variant: 'success',
        title: 'Profesi disimpan',
        description: `${analysis.occupation.name} berhasil ditambahkan ke Profesi Tersimpan.`,
      })
    } catch (error) {
      const normalized = normalizeUnknownError(error)
      // DOC-04 §9.2 / Table 27: Duplicate POST /api/me/saved-careers may return 409 or 200 per BE-01.
      if (normalized.status === 409) {
        setIsSaved(true)
        showToast({
          variant: 'info',
          title: 'Sudah tersimpan',
          description: `${analysis.occupation.name} sudah ada di Profesi Tersimpan kamu.`,
        })
      } else {
        showToast({
          variant: 'error',
          title: 'Gagal menyimpan profesi',
          description: normalized.message,
        })
      }
    } finally {
      setIsSaving(false)
    }
  }

  if (!occupationId) {
    return (
      <NotFoundState
        title="Profesi Target Tidak Ditentukan"
        message="Pilih profesi dari hasil eksplorasi atau daftar profesi untuk melihat ringkasan kesiapan."
        backTo={ROUTES.APP_EXPLORATION_PREFERENCES}
        backLabel="Ke Eksplorasi Karier"
      />
    )
  }

  // API-OD-11: GET /api/me/analysis-history/{snapshotId} is still PROPOSED in DOC-04 §9.3.
  // Do not fabricate historical readiness payload fields before backend approval.
  if (snapshotId) {
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Riwayat Analisis', to: ROUTES.APP_HISTORY },
            { label: 'Kesiapan (Snapshot)' },
          ]}
        />
        <NoticeBanner
          tone="warning"
          title="Snapshot historis menunggu persetujuan kontrak API-OD-11"
          description={`Detail snapshot riwayat (${snapshotId}) belum dibuka sebelum endpoint detail snapshot (PROPOSED) disetujui oleh Project Lead & BE-02. Kamu dapat menjalankan analisis kesiapan terbaru atau kembali ke Riwayat Analisis.`}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              const nextParams = new URLSearchParams(searchParams)
              nextParams.delete('snapshotId')
              setIsLoading(true)
              setLoadError(null)
              setSearchParams(nextParams)
            }}
          >
            Evaluasi Kesiapan Terbaru
          </Button>
          <Button asChild variant="secondary">
            <Link to={ROUTES.APP_HISTORY}>Kembali ke Riwayat Analisis</Link>
          </Button>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Kamu Mau Jadi Apa?', to: ROUTES.APP_EXPLORATION_PREFERENCES },
            { label: 'Kesiapan' },
          ]}
        />
        <LoadingState
          title="Menyusun ringkasan kesiapan..."
          description="Membandingkan profil Anda dengan persyaratan profesi target di backend."
        />
      </div>
    )
  }

  if (loadError) {
    if (loadError.kind === 'forbidden') {
      return (
        <div className="py-4">
          <ForbiddenState
            title="Akses Kesiapan Ditolak"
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
            title="Profesi Target Tidak Ditemukan"
            message={loadError.message}
            backTo={ROUTES.APP_EXPLORATION_PREFERENCES}
            backLabel="Kembali ke Eksplorasi"
          />
        </div>
      )
    }
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Kamu Mau Jadi Apa?', to: ROUTES.APP_EXPLORATION_PREFERENCES },
            { label: 'Kesiapan' },
          ]}
        />
        <ErrorState
          title="Analisis kesiapan belum dapat dimuat"
          message={loadError.message}
          requestId={loadError.request_id}
          onRetry={handleRetryAnalysis}
          secondaryAction={
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.APP_EXPLORATION_RESULTS}>Kembali ke Hasil</Link>
            </Button>
          }
        />
      </div>
    )
  }

  if (!analysis) {
    return (
      <EmptyState
        title="Data kesiapan belum tersedia"
        description="Belum ada hasil evaluasi kesiapan yang dikembalikan untuk profesi ini."
        actionLabel="Kembali ke Eksplorasi"
        actionTo={ROUTES.APP_EXPLORATION_PREFERENCES}
      />
    )
  }

  const hasSupportingData =
    analysis.supporting_education.length > 0 ||
    analysis.supporting_skills.length > 0 ||
    analysis.supporting_experience.length > 0

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: 'easeOut' }}
      className="space-y-7"
    >
      <Breadcrumb
        items={[
          { label: 'Kamu Mau Jadi Apa?', to: ROUTES.APP_EXPLORATION_PREFERENCES },
          { label: 'Kesiapan' },
        ]}
      />

      <header className="space-y-1.5">
        <h1 className="break-words text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          Kesiapan untuk: {analysis.occupation.name}
        </h1>
        <p className="text-sm text-text-muted">
          Ringkasan ini informatif, berdasarkan data profilmu saat ini. Bukan
          jaminan hasil.
        </p>
      </header>

      {/* Readiness Narrative Callout */}
      <section
        aria-labelledby="u06-summary-heading"
        className="rounded-xl border border-teal/25 bg-teal-bg p-5"
      >
        <h2
          id="u06-summary-heading"
          className="text-sm font-semibold text-navy sm:text-base"
        >
          Ringkasan kesiapan
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-text">
          {analysis.summary}
        </p>
      </section>

      {/* Mandatory Requirements Section (strictly separated from relevance/score) */}
      <section aria-labelledby="u06-requirements-heading" className="space-y-3">
        <h2
          id="u06-requirements-heading"
          className="break-words text-lg font-semibold text-navy"
        >
          Persyaratan wajib (dinilai terpisah dari skor)
        </h2>

        <Card>
          {analysis.requirement_status.length === 0 ? (
            <CardContent className="text-sm text-text-muted">
              Belum ada persyaratan wajib tercatat untuk profesi ini.
            </CardContent>
          ) : (
            <ul className="divide-y divide-border">
              {analysis.requirement_status.map((req, index) => (
                <li
                  key={`${index}-${req.requirement_label}`}
                  className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium text-text">
                      {req.requirement_label}
                    </p>
                    {req.note && (
                      <p className="text-xs text-text-muted">{req.note}</p>
                    )}
                  </div>
                  <div className="shrink-0">
                    <StatusLabel status={req.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      {/* Supporting vs Needs Improvement Two-Column Comparison */}
      <section
        aria-label="Perbandingan kesiapan profil"
        className="grid gap-5 md:grid-cols-2"
      >
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Yang sudah mendukung</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-4 text-sm text-text">
            {!hasSupportingData ? (
              <p className="text-text-muted">
                Belum ada faktor pendukung yang tercatat dari profil saat ini.
              </p>
            ) : (
              <div className="space-y-3">
                {analysis.supporting_education.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                      Pendidikan
                    </p>
                    <ul className="list-disc space-y-1 pl-4">
                      {analysis.supporting_education.map((item, idx) => (
                        <li key={`edu-${idx}`}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {analysis.supporting_skills.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                      Skill
                    </p>
                    <ul className="list-disc space-y-1 pl-4">
                      {analysis.supporting_skills.map((item, idx) => (
                        <li key={`skill-${idx}`}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {analysis.supporting_experience.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                      Pengalaman
                    </p>
                    <ul className="list-disc space-y-1 pl-4">
                      {analysis.supporting_experience.map((item, idx) => (
                        <li key={`exp-${idx}`}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Yang perlu ditingkatkan</CardTitle>
          </CardHeader>
          <CardContent className="pt-4 text-sm text-text">
            {analysis.gaps.length === 0 ? (
              <p className="text-text-muted">
                Belum ada area peningkatan yang perlu ditindaklanjuti saat ini.
              </p>
            ) : (
              <ul className="space-y-3">
                {analysis.gaps.map((gap) => (
                  <li
                    key={String(gap.skill.id)}
                    className="flex flex-col gap-1.5 border-b border-border pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-navy">
                        {gap.skill.name}
                      </span>
                      {renderSkillGapBadge(gap)}
                    </div>
                    <p className="text-xs text-text-muted">
                      Saat ini: {formatSkillLevelLabel(gap.current_level)} →
                      Target:{' '}
                      {gap.target_level !== null
                        ? formatSkillLevelLabel(gap.target_level)
                        : 'Target belum tersedia'}
                    </p>
                    {gap.first_action && (
                      <p className="text-xs text-text">{gap.first_action}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Unknown Confirmations Section */}
      <section aria-labelledby="u06-unknown-heading" className="space-y-1.5">
        <h2 id="u06-unknown-heading" className="text-base font-semibold text-navy">
          Perlu dikonfirmasi
        </h2>
        {analysis.unknown_confirmations.length > 0 ? (
          <p className="text-sm leading-relaxed text-text-muted">
            Belum ada informasi untuk:{' '}
            <span className="font-medium text-text">
              {analysis.unknown_confirmations.join(', ')}
            </span>
            . Belum diisi bukan berarti kamu tidak memilikinya.{' '}
            <Link
              to={ROUTES.APP_PROFILE}
              className="font-medium text-teal-strong hover:underline"
            >
              Lengkapi di Profil Saya
            </Link>
            .
          </p>
        ) : (
          <p className="text-sm text-text-muted">
            Tidak ada skill berstatus Belum Ada Informasi pada ringkasan ini.
          </p>
        )}
      </section>

      {/* Bottom Action Bar (aligned with DOC-02 U06: U11, U15, U12, U13, U14, P05) */}
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button asChild variant="primary">
          <Link to={buildPath.skillGap(analysis.occupation.id)}>
            Lihat Skill Gap
          </Link>
        </Button>

        <Button
          type="button"
          variant="secondary"
          isLoading={isSaving}
          loadingText="Menyimpan..."
          disabled={isSaved || isSaving}
          onClick={() => {
            void handleSaveProfession()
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
              <span>Simpan profesi</span>
            </>
          )}
        </Button>

        <Button
          type="button"
          variant="secondary"
          isLoading={isOpeningRoadmap}
          loadingText="Membuka roadmap..."
          disabled={isOpeningRoadmap}
          onClick={() => {
            void handleOpenOrCreateRoadmap()
          }}
        >
          <Map className="h-4 w-4" aria-hidden="true" />
          <span>{existingRoadmapId ? 'Lihat Roadmap' : 'Buat Roadmap'}</span>
        </Button>

        <Button asChild variant="link" size="sm">
          <Link to={buildPath.education(analysis.occupation.id)}>
            Lihat Jalur Pendidikan
          </Link>
        </Button>

        <Button asChild variant="link" size="sm">
          <Link to={buildPath.skillDevelopment(analysis.occupation.id)}>
            Lihat Pengembangan Skill
          </Link>
        </Button>

        {analysis.occupation.slug ? (
          <Button asChild variant="link" size="sm">
            <Link to={buildPath.professionDetail(analysis.occupation.slug)}>
              <span>Lihat Detail Profesi</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        ) : (
          <Button asChild variant="link" size="sm">
            <Link to={ROUTES.PROFESSIONS}>
              <span>Daftar Profesi</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        )}
      </div>
    </motion.div>
  )
}

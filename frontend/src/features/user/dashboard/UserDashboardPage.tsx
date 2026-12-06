import { ArrowRight, Compass, Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiClientError, normalizeUnknownError, userApi } from '@/api'
import { useAuth } from '@/app/useAuth'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  LoadingState,
  NoticeBanner,
} from '@/components/ui'
import { buildPath, ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import { formatDateWib } from '@/lib/formatDate'
import type {
  AnalysisSnapshotDto,
  SavedCareerDto,
  UserProfileDto,
  UserRoadmapDto,
} from '@/types'

function countFilledProfileSections(profile: UserProfileDto | null): number | null {
  if (!profile) {
    return null
  }
  const hasBasicInfo = Boolean(profile.display_name?.trim())
  const hasEducation =
    Boolean(profile.education_status?.trim()) ||
    Boolean(profile.field_of_study?.trim()) ||
    (profile.educations?.length ?? 0) > 0
  // Null (Belum Ada Informasi) must never be treated as complete or 0.
  const hasSkills =
    profile.skills?.some(
      (skill) => skill.level !== null && skill.level !== undefined,
    ) ?? false
  const hasExperiences = (profile.experiences?.length ?? 0) > 0
  const hasInterestsOrPreferences =
    (profile.interests?.length ?? 0) > 0 ||
    (profile.work_preferences?.length ?? 0) > 0

  return [
    hasBasicInfo,
    hasEducation,
    hasSkills,
    hasExperiences,
    hasInterestsOrPreferences,
  ].filter(Boolean).length
}

export function UserDashboardPage() {
  const { user } = useAuth()
  const prefersReducedMotion = useReducedMotionPreference()

  const [profile, setProfile] = useState<UserProfileDto | null>(null)
  const [roadmaps, setRoadmaps] = useState<UserRoadmapDto[]>([])
  const [savedCareers, setSavedCareers] = useState<SavedCareerDto[]>([])
  const [savedTotal, setSavedTotal] = useState(0)
  const [historyItems, setHistoryItems] = useState<AnalysisSnapshotDto[]>([])
  const [historyTotal, setHistoryTotal] = useState(0)

  const [reloadNonce, setReloadNonce] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [fatalError, setFatalError] = useState<ApiClientError | null>(null)
  const [hasPartialError, setHasPartialError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      // Note(API-OD-11): No aggregate /api/me/dashboard endpoint is approved in DOC-04 yet;
      // FE-02 composes existing drafted user endpoints cleanly via parallel settled calls.
      const results = await Promise.allSettled([
        userApi.getProfile(controller.signal),
        userApi.getRoadmaps(controller.signal),
        userApi.getSavedCareers(1, 5, controller.signal),
        userApi.getAnalysisHistory({ page: 1, per_page: 5 }, controller.signal),
      ])

      if (controller.signal.aborted) {
        return
      }

      const [profileRes, roadmapsRes, savedRes, historyRes] = results
      let failedCount = 0
      let firstFatalError: ApiClientError | null = null

      if (profileRes.status === 'fulfilled') {
        setProfile(profileRes.value.data)
      } else {
        const err = normalizeUnknownError(profileRes.reason)
        if (err.status !== 404) {
          failedCount += 1
          firstFatalError ??= err
        }
      }

      if (roadmapsRes.status === 'fulfilled') {
        setRoadmaps(roadmapsRes.value.data ?? [])
      } else {
        const err = normalizeUnknownError(roadmapsRes.reason)
        if (err.status !== 404) {
          failedCount += 1
          firstFatalError ??= err
        }
      }

      if (savedRes.status === 'fulfilled') {
        const items = savedRes.value.data ?? []
        setSavedCareers(items)
        setSavedTotal(savedRes.value.meta?.total ?? items.length)
      } else {
        const err = normalizeUnknownError(savedRes.reason)
        if (err.status !== 404) {
          failedCount += 1
          firstFatalError ??= err
        }
      }

      if (historyRes.status === 'fulfilled') {
        const items = historyRes.value.data ?? []
        setHistoryItems(items)
        setHistoryTotal(historyRes.value.meta?.total ?? items.length)
      } else {
        const err = normalizeUnknownError(historyRes.reason)
        if (err.status !== 404) {
          failedCount += 1
          firstFatalError ??= err
        }
      }

      if (failedCount === results.length && firstFatalError) {
        setFatalError(firstFatalError)
      } else if (failedCount > 0) {
        setHasPartialError(true)
      }

      setIsLoading(false)
    })()

    return () => controller.abort()
  }, [reloadNonce])

  const handleRetry = () => {
    setIsLoading(true)
    setFatalError(null)
    setHasPartialError(false)
    setReloadNonce((n) => n + 1)
  }

  const displayName = useMemo(() => {
    const fromProfile = profile?.display_name?.trim()
    const fromAuth = user?.display_name?.trim()
    return fromProfile || fromAuth || 'Pengguna'
  }, [profile?.display_name, user?.display_name])

  const filledSectionsCount = useMemo(
    () => countFilledProfileSections(profile),
    [profile],
  )

  const latestRoadmap = roadmaps[0] ?? null
  const latestSaved = savedCareers[0] ?? null
  const latestHistory = historyItems[0] ?? null

  if (isLoading) {
    return (
      <div className="space-y-6">
        <LoadingState
          title="Memuat ringkasan dashboard..."
          description="Menyiapkan data profil, pintasan roadmap, profesi tersimpan, dan riwayat analisis."
        />
      </div>
    )
  }

  if (fatalError) {
    return (
      <ErrorState
        title="Ringkasan dashboard belum dapat dimuat"
        message={fatalError.message}
        requestId={fatalError.request_id}
        onRetry={handleRetry}
      />
    )
  }

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: 'easeOut' }}
      className="space-y-8"
    >
      {/* Greeting Header */}
      <header className="space-y-1.5">
        <h1 className="break-words text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          Halo, {displayName}
        </h1>
        <p className="text-sm text-text-muted sm:text-base">
          Mau mulai dari mana? Pilih salah satu; kamu bisa berpindah kapan saja.
        </p>
      </header>

      {hasPartialError && (
        <NoticeBanner
          tone="warning"
          title="Sebagian ringkasan tidak dapat dimuat saat ini"
          description="Kamu tetap dapat memulai eksplorasi atau pencocokan karier seperti biasa."
        />
      )}

      {/* Two Main Doors Grid (DS-OD-04: visual hierarchy matches PDF hal. 133 while contextual hierarchy remains OPEN) */}
      <section aria-label="Dua jalur utama CareerPath" className="grid gap-5 md:grid-cols-2">
        <Card interactive className="flex flex-col justify-between">
          <CardHeader className="space-y-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-bg text-teal-strong">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle className="text-xl">Kamu Mau Jadi Apa?</CardTitle>
            <CardDescription className="text-sm leading-relaxed">
              Jelajahi bidang dan profesi lewat aktivitas yang kamu sukai. Tidak
              ada skor, cocok jika kamu masih mencari arah.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            <Button asChild variant="primary" className="w-full sm:w-auto">
              <Link to={ROUTES.APP_EXPLORATION_PREFERENCES}>
                <span>Mulai Menjelajah</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card interactive className="flex flex-col justify-between">
          <CardHeader className="space-y-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-bg text-blue-strong">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle className="text-xl">Kamu Bisa Jadi Apa?</CardTitle>
            <CardDescription className="text-sm leading-relaxed">
              Cocokkan pendidikan, skill, pengalaman, dan minatmu dengan profesi,
              lengkap dengan alasannya.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            <Button asChild variant="secondary" className="w-full sm:w-auto">
              <Link to={ROUTES.APP_MATCHING}>
                <span>Mulai Matching</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </section>

      {/* Profile Completeness Card (DOC-04 Table 35: GET /api/me + API-OD-11 aggregate optional/proposed; never invent completeness when profile is null) */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            {filledSectionsCount !== null ? (
              <>
                <h2 className="text-base font-semibold text-navy">
                  Profil kamu terisi {filledSectionsCount} dari 5 bagian
                </h2>
                <p className="text-sm text-text-muted">
                  Semakin lengkap, semakin jelas alasan di hasil matching. Data
                  kosong (Belum Ada Informasi) tidak dianggap lengkap maupun nol.
                </p>
              </>
            ) : (
              <>
                <h2 className="text-base font-semibold text-navy">
                  Kelengkapan profil belum tersedia
                </h2>
                <p className="text-sm text-text-muted">
                  Data profil belum terisi atau ringkasan dashboard belum
                  tersedia. Data kosong tidak dianggap lengkap maupun nol.
                </p>
              </>
            )}
          </div>
          <Link
            to={ROUTES.APP_PROFILE}
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-teal-strong hover:underline"
          >
            <span>Lengkapi profil</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </CardContent>
      </Card>

      {/* Pintasan Section */}
      <section aria-labelledby="u02-pintasan-heading" className="space-y-3">
        <h2 id="u02-pintasan-heading" className="text-lg font-semibold text-navy">
          Pintasan
        </h2>

        <div className="grid divide-y divide-border rounded-xl border border-border bg-surface lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          {/* Roadmap saya */}
          <div className="flex flex-col justify-between gap-2 p-5">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-navy">Roadmap saya</h3>
              {latestRoadmap ? (
                <p className="text-sm text-text-muted">
                  {latestRoadmap.occupation.name}: {latestRoadmap.progress_summary}
                </p>
              ) : (
                <p className="text-sm text-text-muted">Belum ada roadmap.</p>
              )}
            </div>
            <div>
              {latestRoadmap ? (
                <Link
                  to={buildPath.roadmap(latestRoadmap.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-strong hover:underline"
                >
                  <span>Buka roadmap</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  to={ROUTES.APP_EXPLORATION_PREFERENCES}
                  className="inline-flex items-center gap-1 text-xs font-medium text-teal-strong hover:underline"
                >
                  <span>Jelajahi profesi untuk mulai</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>

          {/* Profesi tersimpan */}
          <div className="flex flex-col justify-between gap-2 p-5">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-navy">Profesi tersimpan</h3>
              {savedTotal > 0 ? (
                <p className="text-sm text-text-muted">
                  {savedTotal} profesi tersimpan
                  {latestSaved ? ` (terbaru: ${latestSaved.occupation.name})` : ''}.
                </p>
              ) : (
                <p className="text-sm text-text-muted">
                  Belum ada profesi tersimpan.
                </p>
              )}
            </div>
            <div>
              <Link
                to={ROUTES.APP_SAVED}
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-strong hover:underline"
              >
                <span>Lihat daftar tersimpan</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Riwayat analisis */}
          <div className="flex flex-col justify-between gap-2 p-5">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-navy">Riwayat analisis</h3>
              {historyTotal > 0 ? (
                <p className="text-sm text-text-muted">
                  {historyTotal} catatan tersimpan
                  {latestHistory
                    ? ` (terbaru: ${formatDateWib(latestHistory.created_at)})`
                    : ''}
                  .
                </p>
              ) : (
                <p className="text-sm text-text-muted">Belum ada analisis.</p>
              )}
            </div>
            <div>
              <Link
                to={ROUTES.APP_HISTORY}
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-strong hover:underline"
              >
                <span>Buka riwayat analisis</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </motion.div>
  )
}

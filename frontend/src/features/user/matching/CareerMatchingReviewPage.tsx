import { ArrowLeft, Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ApiClientError,
  flattenValidationErrors,
  normalizeUnknownError,
  userApi,
} from '@/api'
import { useToast } from '@/app/useToast'
import {
  Breadcrumb,
  Button,
  Card,
  CardContent,
  ErrorState,
  LoadingState,
  NoticeBanner,
  ValidationSummary,
} from '@/components/ui'
import { buildPath, ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import type { MatchingInputSnapshot } from '@/types'
import {
  cacheMatchingRun,
  loadMatchingDraft,
  saveMatchingDraft,
} from './matchingDraftStorage'

function hasAnySnapshotData(snapshot: MatchingInputSnapshot): boolean {
  return (
    snapshot.education.length > 0 ||
    snapshot.skills.length > 0 ||
    snapshot.experiences.length > 0 ||
    snapshot.interests.length > 0 ||
    snapshot.work_preferences.length > 0 ||
    Boolean(snapshot.location?.trim())
  )
}

export function CareerMatchingReviewPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()

  const initialDraft = useMemo(() => loadMatchingDraft(), [])
  const shouldHydrateFromApi =
    !initialDraft.has_edited && !hasAnySnapshotData(initialDraft.snapshot)

  const [snapshot, setSnapshot] = useState<MatchingInputSnapshot>(
    () => initialDraft.snapshot,
  )
  const [isHydrating, setIsHydrating] = useState<boolean>(shouldHydrateFromApi)
  const [hydrateError, setHydrateError] = useState<ApiClientError | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<ApiClientError | null>(null)
  const [validationMessages, setValidationMessages] = useState<string[]>([])

  useEffect(() => {
    if (!shouldHydrateFromApi) {
      return
    }
    const controller = new AbortController()
    void (async () => {
      const [profileRes, skillsRes, expRes] = await Promise.allSettled([
        userApi.getProfile(controller.signal),
        userApi.getSkills(controller.signal),
        userApi.getExperiences(controller.signal),
      ])
      if (controller.signal.aborted) {
        return
      }
      if (profileRes.status === 'fulfilled' && profileRes.value?.data) {
        const p = profileRes.value.data
        const nextSnapshot: MatchingInputSnapshot = {
          education:
            p.educations && p.educations.length > 0
              ? p.educations
              : p.education_status || p.field_of_study
                ? [
                    {
                      level: p.education_status ?? '',
                      field: p.field_of_study ?? '',
                      institution: null,
                    },
                  ]
                : [],
          skills:
            skillsRes.status === 'fulfilled' && skillsRes.value?.data
              ? skillsRes.value.data
              : (p.skills ?? []),
          experiences:
            expRes.status === 'fulfilled' && expRes.value?.data
              ? expRes.value.data
              : (p.experiences ?? []),
          interests: p.interests ?? [],
          work_preferences: p.work_preferences ?? [],
          location: p.location ?? null,
        }
        setSnapshot(nextSnapshot)
        saveMatchingDraft({ snapshot: nextSnapshot })
      } else if (profileRes.status === 'rejected') {
        const normalized = normalizeUnknownError(profileRes.reason)
        if (normalized.status !== 404) {
          setHydrateError(normalized)
        }
      }
      setIsHydrating(false)
    })()

    return () => controller.abort()
  }, [shouldHydrateFromApi])

  const reviewRows = useMemo(() => {
    const educationSummary =
      snapshot.education.length === 0
        ? 'Belum Ada Informasi'
        : snapshot.education
            .map((e) =>
              e.institution
                ? `${e.level} ${e.field} (${e.institution})`
                : `${e.level} ${e.field}`,
            )
            .join(', ')

    const filledSkillsCount = snapshot.skills.filter(
      (s) => s.level !== null && s.level !== undefined && s.level > 0,
    ).length
    const zeroSkillsCount = snapshot.skills.filter((s) => s.level === 0).length
    const unknownSkillsCount = snapshot.skills.filter(
      (s) => s.level === null || s.level === undefined,
    ).length

    const skillSummary =
      snapshot.skills.length === 0
        ? 'Belum ada skill diisi (Belum Ada Informasi)'
        : `${filledSkillsCount} terisi · ${zeroSkillsCount} belum dimiliki · ${unknownSkillsCount} Belum Ada Informasi`

    const experienceSummary =
      snapshot.experiences.length === 0
        ? 'Belum diisi'
        : snapshot.experiences
            .map((exp) =>
              exp.organization ? `${exp.title} (${exp.organization})` : exp.title,
            )
            .join(', ')

    const interestSummary =
      snapshot.interests.length === 0
        ? 'Belum diisi'
        : snapshot.interests.join(', ')

    const preferenceSummary =
      snapshot.work_preferences.length === 0
        ? 'Belum diisi'
        : snapshot.work_preferences.join(', ')

    const locationSummary = snapshot.location?.trim() || 'Belum diisi'

    return [
      { label: 'Pendidikan', value: educationSummary, step: 1 },
      { label: 'Skill', value: skillSummary, step: 2 },
      { label: 'Pengalaman', value: experienceSummary, step: 3 },
      { label: 'Minat', value: interestSummary, step: 4 },
      { label: 'Preferensi kerja', value: preferenceSummary, step: 5 },
      { label: 'Wilayah (opsional)', value: locationSummary, step: 6 },
    ] as const
  }, [snapshot])

  const handleStartMatching = async () => {
    setIsSubmitting(true)
    setSubmitError(null)
    setValidationMessages([])

    try {
      // API-OD-06: Backend is authoritative for minimum completeness & scoring.
      // Send clean MatchingInputSnapshot only (never send user_id or compute eligibility on FE).
      const res = await userApi.createMatchingRun(snapshot)
      const runData = res.data
      cacheMatchingRun(runData)
      showToast({
        variant: 'success',
        title: 'Analisis matching selesai',
        description: `Menampilkan hasil relevan (versi algoritma: ${runData.algorithm_version}).`,
      })
      navigate(buildPath.matchingResults(runData.run_id), {
        state: { runResponse: runData },
      })
    } catch (error) {
      const normalized = normalizeUnknownError(error)
      setSubmitError(normalized)
      const flattened = flattenValidationErrors(normalized.errors)
      if (normalized.kind === 'validation') {
        setValidationMessages(
          flattened.length > 0 ? flattened : [normalized.message],
        )
      }
      showToast({
        variant: 'error',
        title: 'Matching belum dapat dijalankan',
        description: normalized.message,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isHydrating) {
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Kamu Bisa Jadi Apa?', to: ROUTES.APP_MATCHING },
            { label: 'Tinjau data' },
          ]}
        />
        <LoadingState
          title="Menyiapkan ringkasan tinjauan..."
          description="Memuat data profil matching sebelum dianalisis."
        />
      </div>
    )
  }

  if (hydrateError) {
    return (
      <ErrorState
        title="Data tinjauan matching gagal dimuat"
        message={hydrateError.message}
        requestId={hydrateError.request_id}
        secondaryAction={
          <Button asChild variant="secondary" size="sm">
            <Link to={ROUTES.APP_MATCHING}>Kembali ke Form Matching</Link>
          </Button>
        }
      />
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
          { label: 'Tinjau data' },
        ]}
      />

      <header className="space-y-2">
        <h1 className="break-words text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          Tinjau data sebelum dianalisis
        </h1>
        <p className="text-sm text-text-muted sm:text-base">
          Pastikan ringkasan ini sesuai. Kamu bisa mengubah bagian mana pun.
        </p>
      </header>

      <NoticeBanner
        tone="warning"
        title='Data yang kosong ditandai "Belum Ada Informasi", bukan nol'
        description="Data yang kosong belum tentu berarti kamu tidak punya skill itu. Kelengkapan minimum ditentukan dan divalidasi langsung oleh backend."
      />

      <ValidationSummary
        title="Data minimum untuk matching belum terpenuhi:"
        errors={validationMessages}
      />

      {submitError && submitError.kind !== 'validation' && (
        <ErrorState
          title="Gagal menjalankan analisis matching"
          message={submitError.message}
          requestId={submitError.request_id}
          onRetry={() => {
            void handleStartMatching()
          }}
        />
      )}

      <Card>
        <CardContent className="p-0">
          <ul
            aria-label="Ringkasan data input matching"
            className="divide-y divide-border"
          >
            {reviewRows.map((row) => (
              <li
                key={row.label}
                className="flex flex-col gap-2 px-5 py-4 md:grid md:grid-cols-[12rem_1fr_auto] md:items-center md:gap-4"
              >
                <span className="text-sm font-semibold text-navy">
                  {row.label}
                </span>
                <span className="text-sm leading-relaxed text-text">
                  {row.value}
                </span>
                <div>
                  <Link
                    to={`${ROUTES.APP_MATCHING}?step=${row.step}`}
                    aria-label={`Ubah ${row.label}`}
                    className="inline-block text-sm font-medium text-teal-strong hover:underline"
                  >
                    Ubah
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button
          type="button"
          variant="primary"
          isLoading={isSubmitting}
          loadingText="Menganalisis kecocokan..."
          disabled={isSubmitting}
          onClick={() => {
            void handleStartMatching()
          }}
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>Mulai Matching</span>
        </Button>

        <Button asChild variant="secondary" disabled={isSubmitting}>
          <Link to={ROUTES.APP_MATCHING}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ubah data</span>
          </Link>
        </Button>
      </div>
    </motion.div>
  )
}

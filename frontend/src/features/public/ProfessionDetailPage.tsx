import { motion } from 'motion/react'
import {
  ArrowLeft,
  BookOpen,
  Briefcase,
  Building2,
  Compass,
  ExternalLink,
  GraduationCap,
  Layers,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiClientError, normalizeUnknownError, publicApi } from '@/api'
import { useAuth } from '@/app/useAuth'
import {
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  NotFoundState,
  NoticeBanner,
  Skeleton,
} from '@/components/ui'
import { ROUTES, buildPath } from '@/config/routes'
import { formatDateWib, formatValueOrUnavailable } from '@/lib/formatDate'
import type {
  OccupationDetailDto,
  OccupationEducationRequirementDto,
  OccupationSkillRequirementDto,
} from '@/types/occupation'

interface OccupationDetailFetchState {
  requestKey: string
  status: 'success' | 'error'
  occupation: OccupationDetailDto | null
  error: ApiClientError | null
}

function toSafeExternalUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) {
    return null
  }
  try {
    const parsed = new URL(rawUrl)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
      ? parsed.toString()
      : null
  } catch {
    return null
  }
}

function DetailPageSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat detail profesi"
      className="space-y-6"
    >
      <p className="text-xs font-medium text-text-muted">Memuat detail profesi...</p>
      <div className="space-y-3 rounded-xl border border-border bg-surface p-6 sm:p-8">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={`detail-skeleton-${index}`}
          className="space-y-3 rounded-xl border border-border bg-surface p-6"
        >
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      ))}
    </div>
  )
}

function SectionHeading({
  id,
  icon,
  title,
}: {
  id: string
  icon: React.ReactNode
  title: string
}) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-bg text-teal-strong">
        {icon}
      </span>
      <h2 id={id} className="text-xl font-semibold text-navy">
        {title}
      </h2>
    </div>
  )
}

function EducationList({
  items,
  mandatoryLabel,
  badgeTone,
}: {
  items: readonly OccupationEducationRequirementDto[]
  mandatoryLabel: string
  badgeTone: 'warning' | 'blue'
}) {
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li
          key={String(item.id)}
          className="rounded-lg border border-border bg-surface-muted/50 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-navy">{item.program_name}</p>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={badgeTone}>{mandatoryLabel}</Badge>
              <Badge tone="neutral">{item.relationship_type}</Badge>
              {item.education_level && (
                <Badge tone="neutral">{item.education_level}</Badge>
              )}
            </div>
          </div>
          <p className="mt-2 text-sm text-text-muted">
            {item.rationale && item.rationale.trim().length > 0
              ? item.rationale
              : 'Alasan jalur pendidikan belum tersedia.'}
          </p>
        </li>
      ))}
    </ul>
  )
}

function SkillList({
  items,
  label,
  tone,
}: {
  items: readonly OccupationSkillRequirementDto[]
  label: string
  tone: 'warning' | 'teal'
}) {
  return (
    <ul className="space-y-2.5">
      {items.map((skill) => (
        <li
          key={String(skill.id)}
          className="rounded-lg border border-border bg-surface-muted/50 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-navy">{skill.skill_name}</p>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={tone}>{label}</Badge>
              <Badge tone="neutral">
                {skill.target_level !== null
                  ? `Target Level ${skill.target_level}`
                  : 'Target level belum tersedia'}
              </Badge>
              {skill.priority && <Badge tone="blue">{skill.priority}</Badge>}
            </div>
          </div>
          <p className="mt-2 text-sm text-text-muted">
            {skill.rationale && skill.rationale.trim().length > 0
              ? skill.rationale
              : 'Alasan kebutuhan skill belum tersedia.'}
          </p>
        </li>
      ))}
    </ul>
  )
}

/**
 * P05 — Public Profession Detail (/profesi/:slug).
 * Reads Published occupation profile via frozen GET /api/public/occupations/{slug}.
 * Accessible to guests without authentication, never calculates scores client-side,
 * distinguishes Required vs Recommended requirements, displays "Belum tersedia" for missing data,
 * and shows regulatory block only when regulation + official source exist.
 */
export function ProfessionDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>()
  const trimmedSlug = slug.trim()

  const { isAuthenticated, user } = useAuth()
  const [reloadTick, setReloadTick] = useState(0)

  const requestKey = `${trimmedSlug}::${reloadTick}`
  const [fetchState, setFetchState] = useState<OccupationDetailFetchState | null>(null)

  const isLoading =
    trimmedSlug.length > 0 &&
    (fetchState === null || fetchState.requestKey !== requestKey)

  useEffect(() => {
    if (!trimmedSlug) {
      return
    }

    const controller = new AbortController()
    publicApi
      .getOccupationBySlug(trimmedSlug, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) {
          return
        }
        setFetchState({
          requestKey,
          status: 'success',
          occupation: response.data ?? null,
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
          occupation: null,
          error: normalizeUnknownError(err),
        })
      })

    return () => controller.abort()
  }, [requestKey, trimmedSlug])

  const handleRetry = useCallback(() => {
    setReloadTick((prev) => prev + 1)
  }, [])

  const error =
    fetchState && fetchState.requestKey === requestKey ? fetchState.error : null
  const occupation =
    fetchState && fetchState.requestKey === requestKey ? fetchState.occupation : null

  const taxonomyBadges = useMemo(() => {
    if (!occupation) {
      return []
    }
    return [
      occupation.category?.name,
      occupation.subcategory?.name,
      occupation.group?.name,
    ].filter((val): val is string => Boolean(val && val.trim().length > 0))
  }, [occupation])

  const mandatoryEducations = useMemo(
    () =>
      (occupation?.education_requirements ?? []).filter((item) => item.is_mandatory),
    [occupation],
  )
  const recommendedEducations = useMemo(
    () =>
      (occupation?.education_requirements ?? []).filter((item) => !item.is_mandatory),
    [occupation],
  )

  const requiredSkills = useMemo(
    () =>
      (occupation?.skill_requirements ?? []).filter(
        (item) => item.requirement_type === 'Required',
      ),
    [occupation],
  )
  const recommendedSkills = useMemo(
    () =>
      (occupation?.skill_requirements ?? []).filter(
        (item) => item.requirement_type !== 'Required',
      ),
    [occupation],
  )

  // Regulation note renders ONLY when regulated AND official source exists
  const validRegulation = useMemo(() => {
    const reg = occupation?.regulation_note
    if (!reg || !reg.is_regulated) {
      return null
    }
    const safeUrl = toSafeExternalUrl(reg.source_url)
    const hasSourceName = Boolean(reg.source_name && reg.source_name.trim().length > 0)
    if (!hasSourceName && !safeUrl) {
      return null
    }
    return {
      summary: formatValueOrUnavailable(reg.summary),
      sourceName: reg.source_name?.trim() || 'Sumber resmi',
      sourceUrl: safeUrl,
      verifiedAt: formatDateWib(reg.verified_at),
    }
  }, [occupation])

  if (!trimmedSlug || (!isLoading && error?.kind === 'not_found')) {
    return (
      <div className="space-y-6 pb-4">
        <Breadcrumb
          items={[
            { label: 'Beranda', to: ROUTES.HOME },
            { label: 'Daftar Profesi', to: ROUTES.PROFESSIONS },
            { label: 'Tidak Ditemukan' },
          ]}
        />
        <NotFoundState
          title="Profesi tidak ditemukan"
          message={
            error?.message ??
            'Profil profesi yang Anda cari belum tersedia atau tidak berstatus Published.'
          }
          backTo={ROUTES.PROFESSIONS}
          backLabel="Kembali ke Daftar Profesi"
        />
      </div>
    )
  }

  return (
    <div className="space-y-8 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumb
          items={[
            { label: 'Beranda', to: ROUTES.HOME },
            { label: 'Daftar Profesi', to: ROUTES.PROFESSIONS },
            { label: occupation?.name ?? 'Detail Profesi' },
          ]}
        />

        <Link
          to={ROUTES.PROFESSIONS}
          className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-teal-strong hover:text-teal-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Daftar Profesi</span>
        </Link>
      </div>

      {isLoading && <DetailPageSkeleton />}

      {!isLoading && error && (
        <ErrorState
          title="Detail profesi belum dapat dimuat"
          message={error.message}
          requestId={error.request_id}
          onRetry={handleRetry}
          secondaryAction={
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.PROFESSIONS}>Kembali ke Daftar Profesi</Link>
            </Button>
          }
        />
      )}

      {!isLoading && !error && !occupation && (
        <NotFoundState
          title="Profesi tidak ditemukan"
          message="Data detail profesi tidak tersedia."
          backTo={ROUTES.PROFESSIONS}
          backLabel="Kembali ke Daftar Profesi"
        />
      )}

      {!isLoading && !error && occupation && (
        <div className="space-y-6">
          {/* 1. Identitas & Ringkasan */}
          <motion.section
            aria-labelledby="p05-heading"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="rounded-xl border border-border bg-surface p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-center gap-2">
              {taxonomyBadges.length > 0 ? (
                taxonomyBadges.map((label) => (
                  <Badge key={label} tone="teal">
                    {label}
                  </Badge>
                ))
              ) : (
                <Badge tone="neutral">Bidang belum tersedia</Badge>
              )}
              {occupation.code && (
                <Badge tone="neutral">Kode: {occupation.code}</Badge>
              )}
            </div>

            <h1
              id="p05-heading"
              className="mt-4 text-2xl font-bold leading-tight text-navy sm:text-[32px]"
            >
              {occupation.name}
            </h1>

            <div className="mt-4 space-y-3 text-sm leading-relaxed text-text sm:text-base">
              <p className="font-medium text-navy">
                {occupation.summary && occupation.summary.trim().length > 0
                  ? occupation.summary
                  : 'Ringkasan profesi belum tersedia.'}
              </p>
              <p className="text-text-muted">
                {occupation.description && occupation.description.trim().length > 0
                  ? occupation.description
                  : 'Penjelasan lengkap profesi belum tersedia.'}
              </p>
            </div>
          </motion.section>

          {/* 2. Peran dan aktivitas */}
          <section aria-labelledby="p05-activities-heading">
            <Card>
              <CardHeader className="pb-4">
                <SectionHeading
                  id="p05-activities-heading"
                  icon={<Briefcase className="h-4 w-4" aria-hidden="true" />}
                  title="Peran dan aktivitas"
                />
              </CardHeader>
              <CardContent className="space-y-5">
                {occupation.activities.length === 0 &&
                occupation.responsibilities.length === 0 ? (
                  <p className="text-sm text-text-muted">
                    Informasi peran dan aktivitas belum tersedia.
                  </p>
                ) : (
                  <div className="grid gap-5 md:grid-cols-2">
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                        Aktivitas sehari-hari
                      </h3>
                      {occupation.activities.length > 0 ? (
                        <ul className="list-disc space-y-1.5 pl-5 text-sm text-text">
                          {occupation.activities.map((activity, idx) => (
                            <li key={`act-${idx}`}>{activity}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-text-muted">Belum tersedia</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                        Tanggung jawab utama
                      </h3>
                      {occupation.responsibilities.length > 0 ? (
                        <ul className="list-disc space-y-1.5 pl-5 text-sm text-text">
                          {occupation.responsibilities.map((resp, idx) => (
                            <li key={`resp-${idx}`}>{resp}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-text-muted">Belum tersedia</p>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </section>

          {/* 3. Lingkungan kerja */}
          <section aria-labelledby="p05-workplace-heading">
            <Card>
              <CardHeader className="pb-4">
                <SectionHeading
                  id="p05-workplace-heading"
                  icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
                  title="Lingkungan kerja"
                />
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm leading-relaxed text-text">
                  {occupation.workplace_summary &&
                  occupation.workplace_summary.trim().length > 0
                    ? occupation.workplace_summary
                    : 'Informasi lingkungan kerja belum tersedia.'}
                </p>
                <NoticeBanner
                  tone="info"
                  title="Catatan informasi lingkungan kerja"
                  description="Informasi ini menjelaskan jenis industri dan suasana lingkungan kerja profesi, bukan informasi lowongan atau rekrutmen."
                />
              </CardContent>
            </Card>
          </section>

          {/* 4. Pendidikan (Wajib vs Relevan/Disarankan terpisah) */}
          <section aria-labelledby="p05-education-heading">
            <Card>
              <CardHeader className="pb-4">
                <SectionHeading
                  id="p05-education-heading"
                  icon={<GraduationCap className="h-4 w-4" aria-hidden="true" />}
                  title="Pendidikan"
                />
              </CardHeader>
              <CardContent className="space-y-5">
                {occupation.education_requirements.length === 0 ? (
                  <p className="text-sm text-text-muted">
                    Informasi jalur pendidikan belum tersedia.
                  </p>
                ) : (
                  <>
                    <div className="space-y-2.5">
                      <h3 className="text-sm font-semibold text-navy">
                        Persyaratan Pendidikan Wajib
                      </h3>
                      {mandatoryEducations.length > 0 ? (
                        <EducationList
                          items={mandatoryEducations}
                          mandatoryLabel="Wajib"
                          badgeTone="warning"
                        />
                      ) : (
                        <p className="text-sm text-text-muted">
                          Belum ada syarat pendidikan wajib yang tercatat.
                        </p>
                      )}
                    </div>

                    <div className="space-y-2.5 border-t border-border/70 pt-4">
                      <h3 className="text-sm font-semibold text-navy">
                        Jalur Pendidikan Relevan &amp; Disarankan
                      </h3>
                      {recommendedEducations.length > 0 ? (
                        <EducationList
                          items={recommendedEducations}
                          mandatoryLabel="Disarankan"
                          badgeTone="blue"
                        />
                      ) : (
                        <p className="text-sm text-text-muted">
                          Belum ada jalur pendidikan disarankan yang tercatat.
                        </p>
                      )}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </section>

          {/* 5. Skill (Required vs Recommended terpisah) */}
          <section aria-labelledby="p05-skills-heading">
            <Card>
              <CardHeader className="pb-4">
                <SectionHeading
                  id="p05-skills-heading"
                  icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
                  title="Skill"
                />
              </CardHeader>
              <CardContent className="space-y-5">
                {occupation.skill_requirements.length === 0 ? (
                  <p className="text-sm text-text-muted">
                    Informasi kebutuhan skill belum tersedia.
                  </p>
                ) : (
                  <>
                    <div className="space-y-2.5">
                      <h3 className="text-sm font-semibold text-navy">
                        Skill Wajib
                      </h3>
                      {requiredSkills.length > 0 ? (
                        <SkillList
                          items={requiredSkills}
                          label="Wajib"
                          tone="warning"
                        />
                      ) : (
                        <p className="text-sm text-text-muted">
                          Belum ada skill wajib yang tercatat.
                        </p>
                      )}
                    </div>

                    <div className="space-y-2.5 border-t border-border/70 pt-4">
                      <h3 className="text-sm font-semibold text-navy">
                        Skill Disarankan
                      </h3>
                      {recommendedSkills.length > 0 ? (
                        <SkillList
                          items={recommendedSkills}
                          label="Disarankan"
                          tone="teal"
                        />
                      ) : (
                        <p className="text-sm text-text-muted">
                          Belum ada skill disarankan yang tercatat.
                        </p>
                      )}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </section>

          {/* 6. Pengalaman & 7. Pengembangan */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section aria-labelledby="p05-experience-heading">
              <Card className="h-full">
                <CardHeader className="pb-4">
                  <SectionHeading
                    id="p05-experience-heading"
                    icon={<Layers className="h-4 w-4" aria-hidden="true" />}
                    title="Pengalaman"
                  />
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-text">
                    {occupation.experience_notes &&
                    occupation.experience_notes.trim().length > 0
                      ? occupation.experience_notes
                      : 'Informasi pengalaman relevan belum tersedia.'}
                  </p>
                </CardContent>
              </Card>
            </section>

            <section aria-labelledby="p05-development-heading">
              <Card className="h-full">
                <CardHeader className="pb-4">
                  <SectionHeading
                    id="p05-development-heading"
                    icon={<BookOpen className="h-4 w-4" aria-hidden="true" />}
                    title="Pengembangan"
                  />
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-text">
                    {occupation.development_summary &&
                    occupation.development_summary.trim().length > 0
                      ? occupation.development_summary
                      : 'Informasi panduan pengembangan skill belum tersedia.'}
                  </p>
                </CardContent>
              </Card>
            </section>
          </div>

          {/* 8. Informasi regulasi (Hanya dirender jika regulated + ada sumber resmi) */}
          {validRegulation && (
            <section aria-labelledby="p05-regulation-heading">
              <Card className="border-warning/40">
                <CardHeader className="pb-4">
                  <SectionHeading
                    id="p05-regulation-heading"
                    icon={<Scale className="h-4 w-4" aria-hidden="true" />}
                    title="Informasi regulasi"
                  />
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <p className="leading-relaxed text-text">{validRegulation.summary}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-muted">
                    <span>
                      Sumber resmi:{' '}
                      {validRegulation.sourceUrl ? (
                        <a
                          href={validRegulation.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-teal-strong hover:underline"
                        >
                          <span>{validRegulation.sourceName}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ) : (
                        <strong className="font-medium text-navy">
                          {validRegulation.sourceName}
                        </strong>
                      )}
                    </span>
                    <span>Diverifikasi: {validRegulation.verifiedAt}</span>
                  </div>
                </CardContent>
              </Card>
            </section>
          )}

          {/* 9. Profesi terkait */}
          <section aria-labelledby="p05-related-heading">
            <Card>
              <CardHeader className="pb-4">
                <SectionHeading
                  id="p05-related-heading"
                  icon={<Compass className="h-4 w-4" aria-hidden="true" />}
                  title="Profesi terkait"
                />
              </CardHeader>
              <CardContent>
                {occupation.related_occupations.length === 0 ? (
                  <p className="text-sm text-text-muted">
                    Belum ada profesi terkait yang tersedia.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {occupation.related_occupations.map((rel) => (
                      <Link
                        key={String(rel.id)}
                        to={buildPath.professionDetail(rel.slug)}
                        className="group flex flex-col justify-between rounded-lg border border-border bg-surface-muted/40 p-4 transition-colors hover:border-teal/60 hover:bg-teal-bg/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
                      >
                        <div className="space-y-1.5">
                          <p className="font-semibold text-navy group-hover:text-teal-strong">
                            {rel.name}
                          </p>
                          <p className="text-xs text-text-muted">
                            {rel.category?.name ?? 'Bidang belum tersedia'}
                          </p>
                          <p className="text-xs leading-relaxed text-text-muted">
                            {rel.short_description &&
                            rel.short_description.trim().length > 0
                              ? rel.short_description
                              : 'Ringkasan profesi belum tersedia.'}
                          </p>
                        </div>
                        <span className="mt-3 text-xs font-medium text-teal-strong group-hover:underline">
                          Baca detail →
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </section>

          {/* 10. Sumber & tanggal verifikasi */}
          <section aria-labelledby="p05-sources-heading">
            <Card>
              <CardHeader className="pb-4">
                <SectionHeading
                  id="p05-sources-heading"
                  icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
                  title="Sumber"
                />
              </CardHeader>
              <CardContent>
                {occupation.sources.length === 0 ? (
                  <p className="text-sm text-text-muted">
                    Informasi sumber dan tanggal verifikasi belum tersedia.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {occupation.sources.map((src, idx) => {
                      const safeUrl = toSafeExternalUrl(src.source_url)
                      return (
                        <li
                          key={`${src.source_name}-${idx}`}
                          className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-surface-muted/40 px-4 py-3 text-sm sm:flex-row sm:items-center"
                        >
                          <div className="space-y-0.5">
                            <p className="font-medium text-navy">
                              {safeUrl ? (
                                <a
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-teal-strong hover:underline"
                                >
                                  <span>{src.source_name}</span>
                                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                </a>
                              ) : (
                                src.source_name
                              )}
                            </p>
                            <p className="text-xs text-text-muted">
                              Jenis sumber: {formatValueOrUnavailable(src.source_type)}
                            </p>
                          </div>
                          <p className="text-xs text-text-muted">
                            Diverifikasi: {formatDateWib(src.verified_at)}
                          </p>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          </section>

          {/* 11. CTA sesuai desain */}
          <section
            aria-labelledby="p05-cta-heading"
            className="rounded-xl border border-teal/30 bg-teal-bg/40 p-6 sm:p-8"
          >
            {isAuthenticated && user?.role === 'user' ? (
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="max-w-2xl space-y-1.5">
                  <CardTitle id="p05-cta-heading" className="text-xl text-navy">
                    Lanjutkan dengan analisis kesiapan personal
                  </CardTitle>
                  <p className="text-sm leading-relaxed text-text-muted">
                    Bandingkan profil pendidikan, skill, dan pengalamanmu dengan
                    kebutuhan profesi {occupation.name}, lihat skill gap, lalu susun
                    roadmap pengembangan.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <Button asChild variant="primary">
                    <Link to={buildPath.readiness(occupation.id)}>
                      Cek Kesiapan Profesi Ini
                    </Link>
                  </Button>
                  <Button asChild variant="secondary">
                    <Link to={ROUTES.APP_MATCHING}>Mulai Pencocokan</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="max-w-2xl space-y-1.5">
                  <CardTitle id="p05-cta-heading" className="text-xl text-navy">
                    Ingin analisis personal untuk profesi ini?
                  </CardTitle>
                  <p className="text-sm leading-relaxed text-text-muted">
                    Daftar atau masuk ke CareerPath untuk membandingkan profilmu
                    dengan persyaratan profesi ini, melihat skill gap, dan menyusun
                    roadmap belajar.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <Button asChild variant="primary">
                    <Link
                      to={ROUTES.REGISTER}
                      state={{ from: buildPath.professionDetail(occupation.slug) }}
                    >
                      Daftar untuk Analisis Personal
                    </Link>
                  </Button>
                  <Button asChild variant="secondary">
                    <Link
                      to={ROUTES.LOGIN}
                      state={{ from: buildPath.professionDetail(occupation.slug) }}
                    >
                      Masuk
                    </Link>
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

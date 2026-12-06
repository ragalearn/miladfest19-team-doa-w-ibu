import { ArrowLeft, Building2, ExternalLink } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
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
  ForbiddenState,
  LoadingState,
  NotFoundState,
  NoticeBanner,
} from '@/components/ui'
import { buildPath, ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import type { WorkplaceRecommendationDto } from '@/types'

export function WorkplaceRecommendationsPage() {
  const { occupationId } = useParams<{ occupationId: string }>()
  const [searchParams] = useSearchParams()
  const prefersReducedMotion = useReducedMotionPreference()

  const runId = searchParams.get('runId')
  const occupationName = searchParams.get('name')
  const occupationSlug = searchParams.get('slug')

  const [reloadNonce, setReloadNonce] = useState(0)
  const [workplaces, setWorkplaces] = useState<WorkplaceRecommendationDto[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(occupationId))
  const [loadError, setLoadError] = useState<ApiClientError | null>(null)

  useEffect(() => {
    if (!occupationId) {
      return
    }
    const controller = new AbortController()
    void (async () => {
      try {
        // Note: DOC-04 §13 lists BE-02 while DOC-05 §3 lists BE-01 master read for /workplaces.
        const res = await publicApi.getWorkplaces(occupationId, controller.signal)
        if (!controller.signal.aborted) {
          setWorkplaces(res.data ?? [])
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

  const relevantIndustries = useMemo(() => {
    const seen = new Set<string>()
    const list: string[] = []
    for (const item of workplaces) {
      const ind = item.industry?.trim()
      if (ind && !seen.has(ind)) {
        seen.add(ind)
        list.push(ind)
      }
    }
    return list
  }, [workplaces])

  if (!occupationId) {
    return (
      <NotFoundState
        title="Profesi Target Tidak Ditentukan"
        message="Pilih profesi dari hasil matching atau daftar profesi untuk melihat informasi lingkungan kerja."
        backTo={ROUTES.APP_MATCHING}
        backLabel="Ke Career Matching"
      />
    )
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Kamu Bisa Jadi Apa?', to: ROUTES.APP_MATCHING },
            { label: 'Tempat kerja' },
          ]}
        />
        <LoadingState
          title="Memuat informasi lingkungan kerja..."
          description="Mengambil daftar bidang industri dan jenis tempat kerja terkait profesi."
        />
      </div>
    )
  }

  if (loadError) {
    if (loadError.kind === 'forbidden') {
      return (
        <div className="py-4">
          <ForbiddenState
            title="Akses Lingkungan Kerja Ditolak"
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
            title="Data Lingkungan Kerja Tidak Ditemukan"
            message={loadError.message}
            backTo={runId ? buildPath.matchingResults(runId) : ROUTES.APP_MATCHING}
            backLabel={runId ? 'Kembali ke Hasil Matching' : 'Kembali ke Matching'}
          />
        </div>
      )
    }
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Kamu Bisa Jadi Apa?', to: ROUTES.APP_MATCHING },
            { label: 'Tempat kerja' },
          ]}
        />
        <ErrorState
          title="Informasi lingkungan kerja belum dapat dimuat"
          message={loadError.message}
          requestId={loadError.request_id}
          onRetry={handleRetry}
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
          {
            label: 'Kamu Bisa Jadi Apa?',
            to: runId ? buildPath.matchingResults(runId) : ROUTES.APP_MATCHING,
          },
          { label: 'Tempat kerja' },
        ]}
      />

      <header className="space-y-2">
        <h1 className="break-words text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          {occupationName
            ? `Lingkungan kerja untuk: ${occupationName}`
            : 'Lingkungan kerja profesi'}
        </h1>
        <p className="text-sm text-text-muted sm:text-base">
          Kamu bisa bekerja di lingkungan seperti ini.
        </p>
      </header>

      {/* Mandatory neutral non-recruitment wording per DOC-01 §5.1 & DOC-02 §7.2 */}
      <NoticeBanner
        tone="info"
        title="Informasi lingkungan kerja profesi"
        description="Informasi ini menjelaskan lingkungan kerja profesi, bukan informasi rekrutmen. Tidak ada informasi tentang organisasi yang sedang merekrut."
      />

      {workplaces.length === 0 ? (
        <EmptyState
          title="Informasi industri dan tempat kerja belum tersedia"
          description="Belum ada pemetaan bidang industri dan jenis lingkungan kerja untuk profesi ini dari backend."
          actionLabel={runId ? 'Kembali ke Hasil' : 'Kembali ke Matching'}
          actionTo={runId ? buildPath.matchingResults(runId) : ROUTES.APP_MATCHING}
        />
      ) : (
        <>
          <section
            aria-labelledby="u10-industries-heading"
            className="space-y-3"
          >
            <h2
              id="u10-industries-heading"
              className="text-lg font-semibold text-navy"
            >
              Bidang industri yang relevan
            </h2>
            <Card>
              <ul className="divide-y divide-border">
                {relevantIndustries.map((industryName) => (
                  <li
                    key={industryName}
                    className="flex items-center gap-3 px-5 py-3.5"
                  >
                    <Building2
                      className="h-4 w-4 shrink-0 text-teal-strong"
                      aria-hidden="true"
                    />
                    <span className="text-sm font-medium text-navy">
                      {industryName}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </section>

          <section
            aria-labelledby="u10-workplace-types-heading"
            className="space-y-3"
          >
            <h2
              id="u10-workplace-types-heading"
              className="text-lg font-semibold text-navy"
            >
              Jenis tempat kerja
            </h2>

            {/* 3 columns on desktop (1440px), stacked 1 col on tablet (768px) & mobile (390px) per PDF p141, p187, p217 */}
            <div className="grid gap-4 lg:grid-cols-3">
              {workplaces.map((item) => (
                <Card key={String(item.id)} className="flex flex-col justify-between">
                  <CardHeader className="space-y-2">
                    <Badge tone="neutral" className="w-fit">
                      {item.industry}
                    </Badge>
                    <CardTitle className="text-base">
                      {item.workplace_type}
                    </CardTitle>
                  </CardHeader>

                  <CardContent className="space-y-3 pt-3 text-sm">
                    <div>
                      <p className="text-xs font-semibold text-navy">
                        Aktivitas umum:
                      </p>
                      <p className="mt-0.5 text-text-muted">
                        {item.typical_activities.length > 0
                          ? item.typical_activities.join(', ')
                          : 'Informasi aktivitas umum belum tersedia.'}
                      </p>
                    </div>

                    {item.relevance_reason && (
                      <p className="text-xs font-medium leading-relaxed text-teal-strong">
                        {item.relevance_reason}
                      </p>
                    )}

                    <p className="text-xs text-text-muted">
                      Sumber: {item.source_name ?? 'Belum tersedia'}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        </>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button asChild variant="primary">
          <Link to={runId ? buildPath.matchingResults(runId) : ROUTES.APP_MATCHING}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke hasil</span>
          </Link>
        </Button>

        {occupationSlug ? (
          <Button asChild variant="link" size="sm">
            <Link to={buildPath.professionDetail(occupationSlug)}>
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
      </div>
    </motion.div>
  )
}

import { ArrowRight, HelpCircle } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ApiClientError, normalizeUnknownError, userApi } from '@/api'
import {
  Badge,
  Breadcrumb,
  Button,
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
  NotFoundState,
  ResponsiveDataTable,
  StatusLabel,
  type DataColumn,
} from '@/components/ui'
import { buildPath, ROUTES } from '@/config/routes'
import { formatSkillLevelLabel } from '@/config/skillLevels'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import type { SkillGapAnalysisResponse, SkillGapItemDto } from '@/types'

function renderGapStatusCell(item: SkillGapItemDto) {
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

export function SkillGapAnalysisPage() {
  const { occupationId } = useParams<{ occupationId: string }>()
  const [searchParams] = useSearchParams()
  const prefersReducedMotion = useReducedMotionPreference()

  const sourceRunId = searchParams.get('sourceRunId') ?? undefined

  const [reloadNonce, setReloadNonce] = useState(0)
  const [analysis, setAnalysis] = useState<SkillGapAnalysisResponse | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(occupationId))
  const [loadError, setLoadError] = useState<ApiClientError | null>(null)

  useEffect(() => {
    if (!occupationId) {
      return
    }
    const controller = new AbortController()
    void (async () => {
      try {
        // Backend is authoritative for skill gap status and priority; frontend never computes gaps.
        const res = await userApi.createSkillGapAnalysis(occupationId, sourceRunId)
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

    return () => controller.abort()
  }, [occupationId, reloadNonce, sourceRunId])

  const handleRetry = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadNonce((n) => n + 1)
  }

  const columns: DataColumn<SkillGapItemDto>[] = [
    {
      key: 'skill',
      header: 'Skill',
      cell: (row) => (
        <span className="font-medium text-navy">{row.skill.name}</span>
      ),
    },
    {
      key: 'current_level',
      header: 'Level kamu',
      cell: (row) => (
        <span className="text-sm text-text">
          {row.current_level === null || row.current_level === undefined
            ? '—'
            : formatSkillLevelLabel(row.current_level)}
        </span>
      ),
    },
    {
      key: 'target_level',
      header: 'Level target',
      cell: (row) => (
        <span className="text-sm text-text">
          {row.target_level === null || row.target_level === undefined
            ? 'Belum tersedia'
            : formatSkillLevelLabel(row.target_level)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => renderGapStatusCell(row),
    },
    {
      key: 'priority',
      header: 'Prioritas',
      cell: (row) => (
        <span className="text-sm text-text">
          {row.priority ?? 'Belum tersedia'}
        </span>
      ),
    },
    {
      key: 'first_action',
      header: 'Tindakan awal',
      cell: (row) => (
        <span className="text-sm text-text-muted">
          {row.first_action ?? 'Belum tersedia'}
        </span>
      ),
    },
  ]

  if (!occupationId) {
    return (
      <NotFoundState
        title="Profesi Target Tidak Ditentukan"
        message="Pilih profesi dari kesiapan karier atau hasil matching untuk menganalisis skill gap."
        backTo={ROUTES.APP_HOME}
        backLabel="Kembali ke Ringkasan"
      />
    )
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Kamu Bisa Jadi Apa?', to: ROUTES.APP_MATCHING },
            { label: 'Skill gap' },
          ]}
        />
        <LoadingState
          variant="table"
          title="Menyusun analisis skill gap..."
          description="Membandingkan level skill Anda dengan kebutuhan profesi target di backend."
        />
      </div>
    )
  }

  if (loadError) {
    if (loadError.kind === 'forbidden') {
      return (
        <div className="py-4">
          <ForbiddenState
            title="Akses Skill Gap Ditolak"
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
            title="Profesi atau Analisis Tidak Ditemukan"
            message={loadError.message}
            backTo={ROUTES.APP_HOME}
            backLabel="Kembali ke Ringkasan"
          />
        </div>
      )
    }
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Kamu Bisa Jadi Apa?', to: ROUTES.APP_MATCHING },
            { label: 'Skill gap' },
          ]}
        />
        <ErrorState
          title="Analisis skill gap belum dapat dimuat"
          message={loadError.message}
          requestId={loadError.request_id}
          onRetry={handleRetry}
        />
      </div>
    )
  }

  if (!analysis) {
    return (
      <EmptyState
        title="Data skill gap belum tersedia"
        description="Belum ada analisis skill gap yang dikembalikan untuk profesi ini."
        actionLabel="Kembali ke Kesiapan"
        actionTo={buildPath.readiness(occupationId)}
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
          {
            label: 'Kamu Bisa Jadi Apa?',
            to: sourceRunId
              ? buildPath.matchingResults(sourceRunId)
              : ROUTES.APP_MATCHING,
          },
          { label: 'Skill gap' },
        ]}
      />

      <header className="space-y-1.5">
        <h1 className="break-words text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          Skill gap: {analysis.occupation.name}
        </h1>
        <p className="text-sm text-text-muted sm:text-base">
          Perbandingan levelmu dengan level target profesi. Status dan prioritas
          berasal dari data analisis.
        </p>
      </header>

      <ResponsiveDataTable
        data={analysis.items}
        columns={columns}
        getRowKey={(row) => String(row.skill.id)}
        caption={`Tabel analisis skill gap untuk ${analysis.occupation.name}`}
        emptyMessage="Data target skill untuk profesi ini belum tersedia."
      />

      <p className="text-xs leading-relaxed text-text-muted">
        Belum Ada Informasi berarti datanya belum kamu isi, bukan berarti kamu
        belum memilikinya. Definisi skala level mengikuti konfigurasi sementara
        (API-OD-04).
      </p>

      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
        <Button asChild variant="primary" className="w-full sm:w-auto">
          <Link to={buildPath.skillDevelopment(analysis.occupation.id)}>
            <span>Lihat Rekomendasi Pengembangan</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>

        <Button asChild variant="secondary" className="w-full sm:w-auto">
          <Link to={buildPath.readiness(analysis.occupation.id)}>
            Kembali ke kesiapan
          </Link>
        </Button>

        {sourceRunId && (
          <Button asChild variant="link" size="sm">
            <Link to={buildPath.matchingResults(sourceRunId)}>
              Kembali ke hasil matching
            </Link>
          </Button>
        )}
      </div>
    </motion.div>
  )
}

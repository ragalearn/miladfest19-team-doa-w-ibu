import { Map } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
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
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
  NotFoundState,
  Tabs,
  type TabItem,
} from '@/components/ui'
import { buildPath, ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import { formatDateWib } from '@/lib/formatDate'
import type { EducationPathDto, EducationRelationshipType } from '@/types'

const EDUCATION_TABS: readonly {
  type: EducationRelationshipType
  label: string
}[] = [
  { type: 'Formal', label: 'Formal' },
  { type: 'Relevant', label: 'Relevan' },
  { type: 'Alternative', label: 'Alternatif' },
] as const

export function EducationPathFinderPage() {
  const { occupationId } = useParams<{ occupationId: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()

  const runId = searchParams.get('runId') ?? undefined
  const occupationName = searchParams.get('name')

  const [reloadNonce, setReloadNonce] = useState(0)
  const [paths, setPaths] = useState<EducationPathDto[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(occupationId))
  const [loadError, setLoadError] = useState<ApiClientError | null>(null)
  const [isAddingRoadmap, setIsAddingRoadmap] = useState(false)

  useEffect(() => {
    if (!occupationId) {
      return
    }
    const controller = new AbortController()
    void (async () => {
      try {
        // Note: DOC-04 §13 lists BE-02 while DOC-05 §3 lists BE-01 master read for /education-paths.
        const res = await publicApi.getEducationPaths(occupationId, controller.signal)
        if (!controller.signal.aborted) {
          setPaths(res.data ?? [])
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

  const handleAddToRoadmap = async () => {
    if (!occupationId) {
      return
    }
    setIsAddingRoadmap(true)
    try {
      // DOC-04 §9.1: POST /api/me/roadmaps creates/opens occupation roadmap (education_path param OPEN).
      const created = await userApi.createRoadmap(occupationId, runId)
      showToast({
        variant: 'success',
        title: 'Roadmap profesi berhasil dibuat',
        description: 'Roadmap untuk profesi target telah dibuat dan dibuka.',
      })
      navigate(buildPath.roadmap(created.data.id))
    } catch (error) {
      const normalized = normalizeUnknownError(error)
      showToast({
        variant: 'error',
        title: 'Gagal menambahkan ke roadmap',
        description: normalized.message,
      })
    } finally {
      setIsAddingRoadmap(false)
    }
  }

  const tabItems: TabItem[] = useMemo(
    () =>
      EDUCATION_TABS.map(({ type, label }) => {
        const filtered = paths.filter((item) => item.relationship_type === type)
        return {
          value: type,
          label,
          badge: filtered.length,
          content:
            filtered.length === 0 ? (
              <EmptyState
                title={`Jalur pendidikan ${label} belum tersedia`}
                description={`Belum ada jalur pendidikan bertipe ${label} yang tercatat dari backend untuk profesi ini.`}
              />
            ) : (
              <div className="space-y-4">
                {filtered.map((item) => (
                  <Card key={String(item.id)}>
                    <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-base sm:text-lg">
                          {item.program_name}
                        </CardTitle>
                        <p className="text-xs font-medium text-text-muted">
                          Jenjang: {item.level}
                        </p>
                      </div>

                      {item.is_mandatory ? (
                        <Badge tone="teal" className="w-fit shrink-0">
                          Wajib
                        </Badge>
                      ) : (
                        <Badge tone="neutral" className="w-fit shrink-0">
                          Disarankan
                        </Badge>
                      )}
                    </CardHeader>

                    <CardContent className="space-y-2.5 pt-3 text-sm">
                      <p className="text-text">
                        <span className="font-semibold text-navy">Tujuan: </span>
                        {item.description ?? 'Informasi tujuan belum tersedia.'}
                      </p>
                      <p className="text-text">
                        <span className="font-semibold text-navy">Alasan: </span>
                        {item.rationale ?? 'Alasan keterkaitan belum tersedia.'}
                      </p>
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-xs text-blue-strong">
                        <span>
                          Sumber: {item.source_name ?? 'Belum tersedia'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {item.verified_at
                            ? `Diverifikasi ${formatDateWib(item.verified_at)}`
                            : 'Tanggal verifikasi belum tersedia'}
                        </span>
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ),
        }
      }),
    [paths],
  )

  if (!occupationId) {
    return (
      <NotFoundState
        title="Profesi Target Tidak Ditentukan"
        message="Pilih profesi dari kesiapan atau hasil matching untuk melihat jalur pendidikan terkait."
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
            { label: 'Jalur pendidikan' },
          ]}
        />
        <LoadingState
          title="Memuat jalur pendidikan..."
          description="Mengambil data jalur Formal, Relevan, dan Alternatif dari backend."
        />
      </div>
    )
  }

  if (loadError) {
    if (loadError.kind === 'forbidden') {
      return (
        <div className="py-4">
          <ForbiddenState
            title="Akses Jalur Pendidikan Ditolak"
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
            title="Jalur Pendidikan Tidak Ditemukan"
            message={loadError.message}
            backTo={buildPath.readiness(occupationId)}
            backLabel="Kembali ke Kesiapan"
          />
        </div>
      )
    }
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Kamu Bisa Jadi Apa?', to: ROUTES.APP_MATCHING },
            { label: 'Jalur pendidikan' },
          ]}
        />
        <ErrorState
          title="Jalur pendidikan belum dapat dimuat"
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
          { label: 'Jalur pendidikan' },
        ]}
      />

      <header className="space-y-1.5">
        <h1 className="break-words text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          {occupationName
            ? `Jalur pendidikan: ${occupationName}`
            : 'Jalur pendidikan profesi'}
        </h1>
        <p className="text-sm text-text-muted sm:text-base">
          Pendidikan wajib dibedakan dari yang sekadar relevan atau disarankan.
        </p>
      </header>

      <Tabs
        items={tabItems}
        defaultValue="Formal"
        ariaLabel="Kategori jalur pendidikan"
      />

      <p className="text-xs leading-relaxed text-text-muted">
        Tidak menampilkan peringkat kampus, akreditasi, biaya, atau fitur
        pembelian.
      </p>

      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
        <Button
          type="button"
          variant="primary"
          className="w-full sm:w-auto"
          isLoading={isAddingRoadmap}
          loadingText="Menambahkan ke roadmap..."
          disabled={isAddingRoadmap}
          onClick={() => {
            void handleAddToRoadmap()
          }}
        >
          <Map className="h-4 w-4" aria-hidden="true" />
          <span>Tambahkan ke Roadmap</span>
        </Button>

        <Button asChild variant="secondary" className="w-full sm:w-auto">
          <Link to={buildPath.readiness(occupationId)}>Kembali ke kesiapan</Link>
        </Button>

        {runId && (
          <Button asChild variant="link" size="sm">
            <Link to={buildPath.matchingResults(runId)}>
              Kembali ke hasil matching
            </Link>
          </Button>
        )}
      </div>
    </motion.div>
  )
}

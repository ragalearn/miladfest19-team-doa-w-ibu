import { Plus } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useToast } from '@/app/useToast'
import {
  Breadcrumb,
  Button,
  ConfirmDialog,
  Dialog,
  ErrorState,
  FormField,
  Input,
  LoadingState,
  ResponsiveDataTable,
  Select,
  Textarea,
  ValidationSummary,
  type DataColumn,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import {
  CONFIGURED_SKILL_LEVELS,
  formatSkillLevelLabel,
} from '@/config/skillLevels'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import type {
  LearningResourceReferenceDto,
  SkillDevelopmentGuideDto,
} from '@/types'
import { ApiIntegrationHoldBanner } from '../components/ApiIntegrationHoldBanner'

export interface LearningResourcesPageProps {
  initialGuides?: SkillDevelopmentGuideDto[]
  initialResources?: LearningResourceReferenceDto[]
  isLoading?: boolean
  errorMessage?: string | null
  onRetry?: () => void
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

export function LearningResourcesPage({
  initialGuides = [],
  initialResources = [],
  isLoading = false,
  errorMessage = null,
  onRetry,
}: LearningResourcesPageProps) {
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()

  const [guides] = useState<SkillDevelopmentGuideDto[]>(initialGuides)
  const [resources] = useState<LearningResourceReferenceDto[]>(initialResources)
  const [holdBannerMessage, setHoldBannerMessage] = useState<string | null>(
    null,
  )

  // Modal: Add/Edit Guide
  const [guideDialogOpen, setGuideDialogOpen] = useState(false)
  const [guideSkillName, setGuideSkillName] = useState('')
  const [guideObjective, setGuideObjective] = useState('')
  const [guideActivity, setGuideActivity] = useState('')
  const [guideProject, setGuideProject] = useState('')
  const [guideTargetLevel, setGuideTargetLevel] = useState('2')
  const [guideErrors, setGuideErrors] = useState<string[]>([])

  // Modal: Add/Edit Resource (strictly non-marketplace: NO price/checkout/certificate)
  const [resourceDialogOpen, setResourceDialogOpen] = useState(false)
  const [resTitle, setResTitle] = useState('')
  const [resProvider, setResProvider] = useState('')
  const [resUrl, setResUrl] = useState('')
  const [resRelated, setResRelated] = useState('')
  const [resErrors, setResErrors] = useState<string[]>([])

  const [deleteResourceTarget, setDeleteResourceTarget] =
    useState<LearningResourceReferenceDto | null>(null)

  const notifyApiPending = (actionName: string) => {
    const msg = `Aksi "${actionName}" tidak menyimpan ke backend karena API A12 (/api/admin/skill-development-guides & /learning-resources) masih HOLD menunggu kejelasan kontrak update/archive dan helper admin.api.ts.`
    setHoldBannerMessage(msg)
    showToast({
      variant: 'info',
      title: 'API integration pending',
      description: msg,
    })
  }

  const handleOpenAddGuide = (existing?: SkillDevelopmentGuideDto) => {
    setGuideErrors([])
    setGuideSkillName(existing?.skill_name ?? '')
    setGuideObjective(existing?.learning_objective ?? '')
    setGuideActivity(existing?.suggested_activity ?? '')
    setGuideProject(existing?.practice_task ?? '')
    setGuideTargetLevel(
      existing?.target_level !== null && existing?.target_level !== undefined
        ? String(existing.target_level)
        : '2',
    )
    setGuideDialogOpen(true)
  }

  const handleSubmitGuide = () => {
    const errs: string[] = []
    if (!guideSkillName.trim()) {
      errs.push('Nama skill wajib diisi.')
    }
    if (!guideObjective.trim()) {
      errs.push('Tujuan belajar wajib diisi.')
    }
    setGuideErrors(errs)
    if (errs.length > 0) {
      return
    }
    setGuideDialogOpen(false)
    notifyApiPending('Simpan Panduan Skill')
  }

  const handleOpenAddResource = (existing?: LearningResourceReferenceDto) => {
    setResErrors([])
    setResTitle(existing?.title ?? '')
    setResProvider(existing?.provider ?? '')
    setResUrl(existing?.url ?? '')
    setResRelated(existing?.resource_type ?? '')
    setResourceDialogOpen(true)
  }

  const handleSubmitResource = () => {
    const errs: string[] = []
    if (!resTitle.trim()) {
      errs.push('Nama sumber belajar wajib diisi.')
    }
    if (!resUrl.trim()) {
      errs.push('URL sumber belajar wajib diisi.')
    } else if (!isValidHttpUrl(resUrl.trim())) {
      errs.push('URL harus berformat http:// atau https:// yang valid.')
    }
    setResErrors(errs)
    if (errs.length > 0) {
      return
    }
    setResourceDialogOpen(false)
    notifyApiPending('Simpan Sumber Belajar')
  }

  const guideColumns: DataColumn<SkillDevelopmentGuideDto>[] = [
    {
      key: 'skill',
      header: 'Skill',
      cell: (row) => (
        <span className="font-medium text-navy">{row.skill_name}</span>
      ),
    },
    {
      key: 'objective',
      header: 'Tujuan belajar',
      cell: (row) => (
        <span className="text-sm text-text">
          {row.learning_objective ?? 'Belum tersedia'}
        </span>
      ),
    },
    {
      key: 'activity',
      header: 'Latihan',
      cell: (row) => (
        <span className="text-sm text-text">
          {row.suggested_activity ?? 'Belum tersedia'}
        </span>
      ),
    },
    {
      key: 'project',
      header: 'Proyek / studi kasus',
      cell: (row) => (
        <span className="text-sm text-text">
          {row.practice_task ?? 'Belum tersedia'}
        </span>
      ),
    },
    {
      key: 'target_level',
      header: 'Target level',
      cell: (row) => (
        <span className="text-sm text-text">
          {formatSkillLevelLabel(row.target_level)}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Aksi',
      cell: (row) => (
        <Button
          type="button"
          variant="link"
          size="sm"
          onClick={() => handleOpenAddGuide(row)}
        >
          Ubah
        </Button>
      ),
    },
  ]

  const resourceColumns: DataColumn<LearningResourceReferenceDto>[] = [
    {
      key: 'title',
      header: 'Nama',
      cell: (row) => <span className="font-medium text-navy">{row.title}</span>,
    },
    {
      key: 'provider',
      header: 'Penyedia',
      cell: (row) => (
        <span className="text-sm text-text">
          {row.provider ?? row.source_name ?? 'Belum tersedia'}
        </span>
      ),
    },
    {
      key: 'url',
      header: 'URL',
      cell: (row) => (
        <span className="break-all text-xs text-text-muted">
          {row.url ?? 'Belum tersedia'}
        </span>
      ),
    },
    {
      key: 'related',
      header: 'Terkait skill / tahap',
      cell: (row) => (
        <span className="text-sm text-text">
          {row.resource_type ?? 'Belum ditautkan'}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Aksi',
      cell: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={() => handleOpenAddResource(row)}
          >
            Ubah
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-danger hover:bg-danger-bg hover:text-danger"
            onClick={() => setDeleteResourceTarget(row)}
          >
            Hapus
          </Button>
        </div>
      ),
    },
  ]

  if (isLoading) {
    return (
      <LoadingState
        title="Memuat panduan dan sumber belajar..."
        description="Menyiapkan data master panduan skill dan rujukan belajar."
      />
    )
  }

  if (errorMessage) {
    return (
      <ErrorState
        title="Panduan dan sumber belajar gagal dimuat"
        message={errorMessage}
        onRetry={onRetry}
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
          { label: 'Admin', to: ROUTES.ADMIN_HOME },
          { label: 'Master Data', to: ROUTES.ADMIN_ROADMAPS },
          { label: 'Panduan dan Sumber Belajar' },
        ]}
      />

      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
            Panduan dan sumber belajar
          </h1>
          <p className="text-sm text-text-muted sm:text-base">
            Panduan pengembangan per skill dan sumber belajar terkurasi. Tanpa
            sertifikat atau harga.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          className="w-full shrink-0 sm:w-auto"
          onClick={() => notifyApiPending('Simpan Panduan & Sumber')}
        >
          Simpan
        </Button>
      </header>

      <ApiIntegrationHoldBanner
        frameCode="A12"
        holdSummary="Tabel dan form panduan/sumber belajar siap di level UI tanpa komponen harga/marketplace, namun integrasi API (/api/admin/skill-development-guides & /learning-resources) masih HOLD."
        contractNotes="Kepemilikan BE-01 vs BE-02, endpoint update/archive satuan, serta method di admin.api.ts masih menunggu konfirmasi."
      />

      {holdBannerMessage && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-blue/30 bg-blue-bg px-4 py-3 text-sm text-blue-strong"
        >
          {holdBannerMessage}
        </div>
      )}

      {/* Section 1: Panduan per skill */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-navy">Panduan per skill</h2>
        <ResponsiveDataTable
          data={guides}
          columns={guideColumns}
          getRowKey={(row) => String(row.id)}
          caption="Tabel panduan pengembangan per skill"
          emptyMessage="Belum ada data panduan skill dimuat (API integration pending)."
        />
        <Button
          type="button"
          variant="secondary"
          className="w-full sm:w-auto"
          onClick={() => handleOpenAddGuide()}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah panduan</span>
        </Button>
      </section>

      {/* Section 2: Sumber belajar */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-navy">Sumber belajar</h2>
        <ResponsiveDataTable
          data={resources}
          columns={resourceColumns}
          getRowKey={(row) => String(row.id)}
          caption="Tabel referensi sumber belajar informatif"
          emptyMessage="Belum ada data sumber belajar dimuat (API integration pending)."
        />
        <Button
          type="button"
          variant="secondary"
          className="w-full sm:w-auto"
          onClick={() => handleOpenAddResource()}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah sumber belajar</span>
        </Button>
      </section>

      {/* Dialog: Tambah / Ubah Panduan */}
      <Dialog
        open={guideDialogOpen}
        onOpenChange={setGuideDialogOpen}
        title="Form Panduan Skill"
        description="Bersifat informatif (fokus latihan, proyek, dan target level tanpa sertifikasi atau harga)."
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setGuideDialogOpen(false)}
            >
              Batal
            </Button>
            <Button type="button" variant="primary" onClick={handleSubmitGuide}>
              Validasi Lokal
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <ValidationSummary errors={guideErrors} />
          <FormField id="guide-skill" label="Skill" required>
            <Input
              id="guide-skill"
              value={guideSkillName}
              onChange={(e) => setGuideSkillName(e.target.value)}
              placeholder="Contoh: Komunikasi Klinis"
            />
          </FormField>
          <FormField id="guide-objective" label="Tujuan belajar" required>
            <Textarea
              id="guide-objective"
              rows={2}
              value={guideObjective}
              onChange={(e) => setGuideObjective(e.target.value)}
              placeholder="Tujuan kompetensi yang ingin dicapai"
            />
          </FormField>
          <FormField id="guide-activity" label="Latihan" optional>
            <Input
              id="guide-activity"
              value={guideActivity}
              onChange={(e) => setGuideActivity(e.target.value)}
              placeholder="Aktivitas latihan terbimbing"
            />
          </FormField>
          <FormField id="guide-project" label="Proyek / studi kasus" optional>
            <Input
              id="guide-project"
              value={guideProject}
              onChange={(e) => setGuideProject(e.target.value)}
              placeholder="Studi kasus atau praktik"
            />
          </FormField>
          <FormField id="guide-target-level" label="Target level">
            <Select
              id="guide-target-level"
              value={guideTargetLevel}
              onValueChange={setGuideTargetLevel}
              options={CONFIGURED_SKILL_LEVELS.map((opt) => ({
                value: String(opt.value),
                label: opt.label,
              }))}
            />
          </FormField>
        </div>
      </Dialog>

      {/* Dialog: Tambah / Ubah Sumber Belajar */}
      <Dialog
        open={resourceDialogOpen}
        onOpenChange={setResourceDialogOpen}
        title="Form Sumber Belajar Informatif"
        description="Masukkan rujukan belajar informatif saja (tanpa harga, checkout, atau afiliasi)."
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setResourceDialogOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleSubmitResource}
            >
              Validasi Lokal
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <ValidationSummary errors={resErrors} />
          <FormField id="res-title" label="Nama sumber belajar" required>
            <Input
              id="res-title"
              value={resTitle}
              onChange={(e) => setResTitle(e.target.value)}
              placeholder="Judul referensi sumber belajar"
            />
          </FormField>
          <FormField id="res-provider" label="Penyedia" optional>
            <Input
              id="res-provider"
              value={resProvider}
              onChange={(e) => setResProvider(e.target.value)}
              placeholder="Lembaga atau penyedia rujukan"
            />
          </FormField>
          <FormField id="res-url" label="URL rujukan" required>
            <Input
              id="res-url"
              value={resUrl}
              onChange={(e) => setResUrl(e.target.value)}
              placeholder="https://..."
            />
          </FormField>
          <FormField
            id="res-related"
            label="Terkait skill / tahap"
            optional
          >
            <Input
              id="res-related"
              value={resRelated}
              onChange={(e) => setResRelated(e.target.value)}
              placeholder="Relasi skill atau tahap"
            />
          </FormField>
        </div>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteResourceTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteResourceTarget(null)
          }
        }}
        title="Hapus sumber belajar?"
        description={
          deleteResourceTarget
            ? `Penghapusan/arsip "${deleteResourceTarget.title}" menunggu kontrak backend resmi (A12 HOLD).`
            : ''
        }
        confirmLabel="Lanjutkan (Pending)"
        cancelLabel="Batal"
        tone="danger"
        onConfirm={() => {
          const title = deleteResourceTarget?.title ?? 'Sumber belajar'
          setDeleteResourceTarget(null)
          notifyApiPending(`Hapus ${title}`)
        }}
      />
    </motion.div>
  )
}

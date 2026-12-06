import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useToast } from '@/app/useToast'
import {
  Breadcrumb,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FormField,
  Input,
  LoadingState,
  Select,
  Textarea,
  ValidationSummary,
  type SelectOption,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import { ApiIntegrationHoldBanner } from '../components/ApiIntegrationHoldBanner'

export interface RoadmapDraftStageItem {
  localId: string
  sequence: number
  title: string
  objective: string
  relatedSkillId: string
  practiceActivity: string
  sourceId: string
}

export interface RoadmapFormPageProps {
  initialTitle?: string
  initialOccupationId?: string
  initialOccupationName?: string
  initialDescription?: string
  initialStages?: RoadmapDraftStageItem[]
  occupationOptions?: readonly SelectOption[]
  skillOptions?: readonly SelectOption[]
  sourceOptions?: readonly SelectOption[]
  isLoading?: boolean
  errorMessage?: string | null
  onRetry?: () => void
}

export function RoadmapFormPage({
  initialTitle = '',
  initialOccupationId = '',
  initialOccupationName,
  initialDescription = '',
  initialStages = [],
  occupationOptions = [],
  skillOptions = [],
  sourceOptions = [],
  isLoading = false,
  errorMessage = null,
  onRetry,
}: RoadmapFormPageProps) {
  const { id: roadmapId } = useParams<{ id: string }>()
  const isEditMode = Boolean(roadmapId)
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()

  const [title, setTitle] = useState(initialTitle)
  const [occupationId, setOccupationId] = useState(initialOccupationId)
  const [description, setDescription] = useState(initialDescription)
  const [stages, setStages] = useState<RoadmapDraftStageItem[]>(initialStages)
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const [pendingActionNotice, setPendingActionNotice] = useState<string | null>(
    null,
  )
  const [stageToDelete, setStageToDelete] =
    useState<RoadmapDraftStageItem | null>(null)

  const selectedOccupationLabel = useMemo(() => {
    if (initialOccupationName) {
      return initialOccupationName
    }
    return (
      occupationOptions.find((opt) => opt.value === occupationId)?.label ??
      undefined
    )
  }, [initialOccupationName, occupationId, occupationOptions])

  const handleAddStage = () => {
    setStages((prev) => [
      ...prev,
      {
        localId: `stage-${Date.now()}-${prev.length + 1}`,
        sequence: prev.length + 1,
        title: '',
        objective: '',
        relatedSkillId: '',
        practiceActivity: '',
        sourceId: '',
      },
    ])
  }

  const handleMoveStage = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= stages.length) {
      return
    }
    setStages((prev) => {
      const copy = [...prev]
      const [moved] = copy.splice(index, 1)
      copy.splice(targetIndex, 0, moved)
      return copy.map((item, idx) => ({ ...item, sequence: idx + 1 }))
    })
  }

  const handleStageFieldChange = (
    localId: string,
    field: keyof Omit<RoadmapDraftStageItem, 'localId' | 'sequence'>,
    value: string,
  ) => {
    setStages((prev) =>
      prev.map((item) =>
        item.localId === localId ? { ...item, [field]: value } : item,
      ),
    )
  }

  const handleConfirmDeleteStage = () => {
    if (!stageToDelete) {
      return
    }
    setStages((prev) =>
      prev
        .filter((s) => s.localId !== stageToDelete.localId)
        .map((s, idx) => ({ ...s, sequence: idx + 1 })),
    )
    setStageToDelete(null)
  }

  const validateLocalForm = (intent: 'draft' | 'review'): string[] => {
    const errors: string[] = []
    if (!title.trim()) {
      errors.push('Nama roadmap wajib diisi.')
    }
    if (!occupationId.trim() && occupationOptions.length > 0) {
      errors.push('Profesi target wajib dipilih.')
    }
    if (intent === 'review' && stages.length === 0) {
      errors.push('Minimal harus ada 1 tahap sebelum mengirim review.')
    }
    stages.forEach((stage, idx) => {
      if (!stage.title.trim()) {
        errors.push(`Judul tahap ${idx + 1} wajib diisi.`)
      }
      if (intent === 'review' && !stage.objective.trim()) {
        errors.push(`Tujuan tahap ${idx + 1} wajib diisi sebelum kirim review.`)
      }
    })
    return errors
  }

  const handleSubmitIntent = (intent: 'draft' | 'review') => {
    setPendingActionNotice(null)
    const errors = validateLocalForm(intent)
    setValidationErrors(errors)
    if (errors.length > 0) {
      return
    }

    const actionLabel = intent === 'draft' ? 'Simpan Draft' : 'Kirim Review'
    const message = `Aksi "${actionLabel}" belum disimpan ke server. Integrasi API /api/admin/roadmaps dan stage reorder masih HOLD menunggu konfirmasi kontrak BE-01/BE-02 dan helper admin.api.ts FE-01.`
    setPendingActionNotice(message)
    showToast({
      variant: 'info',
      title: 'API integration pending',
      description: message,
    })
  }

  if (isLoading) {
    return (
      <LoadingState
        title="Memuat form template roadmap..."
        description="Menyiapkan data master template roadmap Admin."
      />
    )
  }

  if (errorMessage) {
    return (
      <ErrorState
        title="Form template roadmap belum dapat dimuat"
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
          { label: 'Roadmap', to: ROUTES.ADMIN_ROADMAPS },
          {
            label: isEditMode
              ? `Edit ${roadmapId}`
              : 'Template Roadmap Baru',
          },
        ]}
      />

      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <h1 className="break-words text-2xl font-bold tracking-tight text-navy sm:text-3xl">
            Form roadmap
            {selectedOccupationLabel ? `: ${selectedOccupationLabel}` : ''}
          </h1>
          <p className="text-sm text-text-muted sm:text-base">
            Susun tahap template referensi berurutan (bukan roadmap personal user
            U14). Tahap dapat dipindahkan dengan tombol Naik/Turun untuk akses
            keyboard.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          className="w-full shrink-0 sm:w-auto"
          onClick={() => handleSubmitIntent('review')}
        >
          Kirim Review
        </Button>
      </header>

      <ApiIntegrationHoldBanner
        frameCode="A11"
        holdSummary="Form UI template roadmap dan penyusunan urutan tahap siap digunakan secara lokal, namun persistensi API (/api/admin/roadmaps & roadmap-stages) berstatus HOLD."
        contractNotes="Kepemilikan BE-01 vs BE-02 untuk A11-A12 masih OPEN serta helper create/detail/update/reorder belum tersedia di admin.api.ts."
      />

      <ValidationSummary errors={validationErrors} />

      {pendingActionNotice && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-blue/30 bg-blue-bg px-4 py-3 text-sm text-blue-strong"
        >
          {pendingActionNotice}
        </div>
      )}

      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="grid gap-4 md:grid-cols-2">
            <FormField id="roadmap-title" label="Nama roadmap" required>
              <Input
                id="roadmap-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Roadmap Referensi Profesi Target"
              />
            </FormField>

            <FormField id="roadmap-occupation" label="Profesi" required>
              {occupationOptions.length > 0 ? (
                <Select
                  id="roadmap-occupation"
                  value={occupationId}
                  onValueChange={setOccupationId}
                  options={occupationOptions}
                  placeholder="Pilih profesi target (API pending)"
                />
              ) : (
                <Input
                  id="roadmap-occupation"
                  value={occupationId}
                  onChange={(e) => setOccupationId(e.target.value)}
                  placeholder="Daftar profesi menunggu integrasi API BE-01/BE-02"
                />
              )}
            </FormField>
          </div>

          <FormField id="roadmap-description" label="Deskripsi" optional>
            <Textarea
              id="roadmap-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ringkasan alur belajar dari dasar hingga praktik mandiri"
            />
          </FormField>
        </CardContent>
      </Card>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-navy">Tahap</h2>
          <span className="text-xs text-text-muted">
            {stages.length} tahap tersusun di draft lokal
          </span>
        </div>

        {stages.length === 0 ? (
          <EmptyState
            title="Belum ada tahap pada draft template"
            description="Tambahkan tahap secara lokal untuk menyusun struktur template roadmap, atau muat data setelah integrasi API aktif."
            actionLabel="Tambah tahap"
            onAction={handleAddStage}
          />
        ) : (
          <div className="space-y-4">
            {stages.map((stage, index) => (
              <Card key={stage.localId} className="border-border bg-surface">
                <CardContent className="space-y-4 pt-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <GripVertical
                        className="h-4 w-4 shrink-0 text-text-muted"
                        aria-hidden="true"
                      />
                      <span className="shrink-0 text-sm font-semibold text-navy">
                        {stage.sequence}.
                      </span>
                      <div className="min-w-0 flex-1">
                        <label
                          htmlFor={`stage-title-${stage.localId}`}
                          className="sr-only"
                        >
                          Judul tahap {stage.sequence}
                        </label>
                        <Input
                          id={`stage-title-${stage.localId}`}
                          value={stage.title}
                          onChange={(e) =>
                            handleStageFieldChange(
                              stage.localId,
                              'title',
                              e.target.value,
                            )
                          }
                          placeholder={`Nama tahap ${stage.sequence}`}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={index === 0}
                        aria-label={`Pindahkan tahap ${stage.sequence} naik`}
                        onClick={() => handleMoveStage(index, -1)}
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Naik</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={index === stages.length - 1}
                        aria-label={`Pindahkan tahap ${stage.sequence} turun`}
                        onClick={() => handleMoveStage(index, 1)}
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Turun</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-danger hover:bg-danger-bg hover:text-danger"
                        aria-label={`Hapus tahap ${stage.sequence}`}
                        onClick={() => setStageToDelete(stage)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hapus</span>
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                    <FormField
                      id={`stage-objective-${stage.localId}`}
                      label="Tujuan"
                      className="min-w-0"
                    >
                      <Input
                        id={`stage-objective-${stage.localId}`}
                        value={stage.objective}
                        onChange={(e) =>
                          handleStageFieldChange(
                            stage.localId,
                            'objective',
                            e.target.value,
                          )
                        }
                        placeholder="Tujuan tahap ini"
                        className="w-full min-w-0"
                      />
                    </FormField>

                    <FormField
                      id={`stage-skill-${stage.localId}`}
                      label="Skill terkait"
                      className="min-w-0"
                    >
                      {skillOptions.length > 0 ? (
                        <Select
                          id={`stage-skill-${stage.localId}`}
                          value={stage.relatedSkillId}
                          onValueChange={(val) =>
                            handleStageFieldChange(
                              stage.localId,
                              'relatedSkillId',
                              val,
                            )
                          }
                          options={skillOptions}
                          placeholder="Pilih skill terkait"
                        />
                      ) : (
                        <Input
                          id={`stage-skill-${stage.localId}`}
                          value={stage.relatedSkillId}
                          onChange={(e) =>
                            handleStageFieldChange(
                              stage.localId,
                              'relatedSkillId',
                              e.target.value,
                            )
                          }
                          placeholder="Skill terkait (API pending)"
                          className="w-full min-w-0"
                        />
                      )}
                    </FormField>

                    <FormField
                      id={`stage-activity-${stage.localId}`}
                      label="Aksi praktik"
                      className="min-w-0"
                    >
                      <Input
                        id={`stage-activity-${stage.localId}`}
                        value={stage.practiceActivity}
                        onChange={(e) =>
                          handleStageFieldChange(
                            stage.localId,
                            'practiceActivity',
                            e.target.value,
                          )
                        }
                        placeholder="Latihan / praktik"
                        className="w-full min-w-0"
                      />
                    </FormField>

                    <FormField
                      id={`stage-source-${stage.localId}`}
                      label="Sumber belajar"
                      className="min-w-0"
                    >
                      {sourceOptions.length > 0 ? (
                        <Select
                          id={`stage-source-${stage.localId}`}
                          value={stage.sourceId}
                          onValueChange={(val) =>
                            handleStageFieldChange(
                              stage.localId,
                              'sourceId',
                              val,
                            )
                          }
                          options={sourceOptions}
                          placeholder="Pilih sumber belajar"
                        />
                      ) : (
                        <Input
                          id={`stage-source-${stage.localId}`}
                          value={stage.sourceId}
                          onChange={(e) =>
                            handleStageFieldChange(
                              stage.localId,
                              'sourceId',
                              e.target.value,
                            )
                          }
                          placeholder="Sumber belajar (API pending)"
                          className="w-full min-w-0"
                        />
                      )}
                    </FormField>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
        <Button
          type="button"
          variant="secondary"
          className="w-full sm:w-auto"
          onClick={handleAddStage}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah tahap</span>
        </Button>

        <Button
          type="button"
          variant="secondary"
          className="w-full sm:w-auto"
          onClick={() => handleSubmitIntent('draft')}
        >
          Simpan Draft
        </Button>

        <Button asChild variant="link" size="sm" className="sm:ml-auto">
          <Link to={ROUTES.ADMIN_ROADMAPS}>Kembali ke Daftar Roadmap (A10)</Link>
        </Button>
      </div>

      <ConfirmDialog
        open={Boolean(stageToDelete)}
        onOpenChange={(open) => {
          if (!open) {
            setStageToDelete(null)
          }
        }}
        title="Hapus tahap dari draft?"
        description={
          stageToDelete
            ? `Tahap ${stageToDelete.sequence}${stageToDelete.title ? ` (${stageToDelete.title})` : ''} akan dihapus dari draft lokal.`
            : ''
        }
        confirmLabel="Hapus tahap"
        cancelLabel="Batal"
        tone="danger"
        onConfirm={handleConfirmDeleteStage}
      />
    </motion.div>
  )
}

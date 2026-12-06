import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Plus,
  Trash2,
} from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  API_ENDPOINTS,
  apiClient,
  publicApi,
  userApi,
} from '@/api'
import {
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  FormField,
  Input,
  LoadingState,
  NoticeBanner,
  ResponsiveDataTable,
  Select,
  StatusLabel,
  Stepper,
  Textarea,
  ValidationSummary,
  type DataColumn,
  type SelectOption,
  type StepItem,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import { CONFIGURED_SKILL_LEVELS } from '@/config/skillLevels'
import {
  UNKNOWN_PREFERENCE_VALUE,
  WORK_ACTIVITY_OPTIONS,
  type WorkActivityOption,
} from '@/features/user/exploration/workActivityOptions'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import { cn } from '@/lib/cn'
import type {
  CategoryDto,
  MatchingInputSnapshot,
  SkillClaimSource,
  SkillDto,
  UserEducationInput,
  UserExperienceDto,
  UserSkillDto,
} from '@/types'
import { loadMatchingDraft, saveMatchingDraft } from './matchingDraftStorage'

const MATCHING_STEPS: readonly StepItem[] = [
  { id: 'education', label: 'Pendidikan' },
  { id: 'skills', label: 'Skill' },
  { id: 'experiences', label: 'Pengalaman' },
  { id: 'interests', label: 'Minat' },
  { id: 'preferences', label: 'Preferensi kerja' },
  { id: 'location', label: 'Wilayah' },
] as const

const LEVEL_UNKNOWN_SENTINEL = '__unknown__'

/**
 * TODO(API-OD-07): Align education level & experience type options with finalized BE-01/BE-02 enum contracts.
 */
const EDUCATION_LEVEL_OPTIONS: readonly SelectOption[] = [
  { value: 'SMA / SMK', label: 'SMA / SMK' },
  { value: 'D3', label: 'D3' },
  { value: 'D4 / S1', label: 'D4 / S1' },
  { value: 'S2 / Profesi', label: 'S2 / Profesi' },
  { value: 'Sedang menempuh pendidikan', label: 'Sedang menempuh pendidikan' },
]

const EXPERIENCE_TYPE_OPTIONS: readonly SelectOption[] = [
  { value: 'pekerjaan', label: 'Pekerjaan' },
  { value: 'magang', label: 'Magang' },
  { value: 'proyek', label: 'Proyek' },
  { value: 'praktik', label: 'Praktik / Klinik / Lapangan' },
  { value: 'organisasi', label: 'Organisasi' },
]

function formatClaimSourceLabel(
  source: SkillClaimSource,
  level: number | null,
): string {
  if (level === null || level === undefined) {
    return '—'
  }
  switch (source) {
    case 'assessed':
      return 'Hasil asesmen'
    case 'verified':
      return 'Terverifikasi'
    case 'self_reported':
    default:
      return 'Klaim sendiri'
  }
}

export function CareerMatchingFormPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const prefersReducedMotion = useReducedMotionPreference()

  const initialDraft = useMemo(() => loadMatchingDraft(), [])
  const requestedStepParam = Number(searchParams.get('step'))
  const initialStepIndex =
    Number.isInteger(requestedStepParam) &&
    requestedStepParam >= 1 &&
    requestedStepParam <= MATCHING_STEPS.length
      ? requestedStepParam - 1
      : initialDraft.active_step

  const [stepIndex, setStepIndex] = useState<number>(initialStepIndex)
  const [snapshot, setSnapshot] = useState<MatchingInputSnapshot>(
    () => initialDraft.snapshot,
  )
  const [isLoadingPrefill, setIsLoadingPrefill] = useState<boolean>(
    () => !initialDraft.has_edited,
  )
  const [prefillWarning, setPrefillWarning] = useState(false)

  // Master data helpers (best-effort; never block user if optional lists unavailable)
  const [masterSkills, setMasterSkills] = useState<SkillDto[]>([])
  const [categories, setCategories] = useState<CategoryDto[]>([])
  const [selectedSkillToAdd, setSelectedSkillToAdd] = useState('')
  const [customInterestInput, setCustomInterestInput] = useState('')
  const [stepValidationErrors, setStepValidationErrors] = useState<string[]>([])

  useEffect(() => {
    const controller = new AbortController()
    const shouldPrefill = !loadMatchingDraft().has_edited

    void (async () => {
      const [profileRes, skillsRes, expRes, masterSkillsRes, catRes] =
        await Promise.allSettled([
          shouldPrefill ? userApi.getProfile(controller.signal) : Promise.resolve(null),
          shouldPrefill ? userApi.getSkills(controller.signal) : Promise.resolve(null),
          shouldPrefill ? userApi.getExperiences(controller.signal) : Promise.resolve(null),
          apiClient.get<SkillDto[]>(API_ENDPOINTS.SUPPORTING.SKILLS, {
            signal: controller.signal,
          }),
          publicApi.getCategories(undefined, controller.signal),
        ])

      if (controller.signal.aborted) {
        return
      }

      if (masterSkillsRes.status === 'fulfilled' && masterSkillsRes.value) {
        const list = (masterSkillsRes.value.data ?? []).filter(
          (item) =>
            item.publication_status === undefined ||
            item.publication_status === 'Published',
        )
        setMasterSkills(list)
      }

      if (catRes.status === 'fulfilled' && catRes.value) {
        const list = (catRes.value.data ?? []).filter(
          (item) =>
            item.publication_status === undefined ||
            item.publication_status === 'Published',
        )
        setCategories(list)
      }

      if (shouldPrefill) {
        let hadPrefillError = false
        let nextEducation: UserEducationInput[] = []
        let nextSkills: UserSkillDto[] = []
        let nextExperiences: UserExperienceDto[] = []
        let nextInterests: string[] = []
        let nextPrefs: string[] = []
        let nextLocation: string | null = null

        if (profileRes.status === 'fulfilled' && profileRes.value?.data) {
          const p = profileRes.value.data
          nextEducation =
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
                : []
          nextSkills = p.skills ?? []
          nextExperiences = p.experiences ?? []
          nextInterests = p.interests ?? []
          nextPrefs = p.work_preferences ?? []
          nextLocation = p.location ?? null
        } else if (profileRes.status === 'rejected') {
          hadPrefillError = true
        }

        if (skillsRes.status === 'fulfilled' && skillsRes.value?.data) {
          nextSkills = skillsRes.value.data
        }
        if (expRes.status === 'fulfilled' && expRes.value?.data) {
          nextExperiences = expRes.value.data
        }

        // Deduplicate skills by skill_id while preserving Unknown (null) vs 0
        const seenSkillIds = new Set<string>()
        const dedupedSkills = nextSkills.filter((skill) => {
          const k = String(skill.skill_id)
          if (seenSkillIds.has(k)) {
            return false
          }
          seenSkillIds.add(k)
          return true
        })

        const hydratedSnapshot: MatchingInputSnapshot = {
          education: nextEducation,
          skills: dedupedSkills,
          experiences: nextExperiences,
          interests: nextInterests,
          work_preferences: nextPrefs,
          location: nextLocation,
        }
        setSnapshot(hydratedSnapshot)
        saveMatchingDraft({
          snapshot: hydratedSnapshot,
          has_edited: false,
        })
        if (hadPrefillError) {
          setPrefillWarning(true)
        }
      }

      setIsLoadingPrefill(false)
    })()

    return () => controller.abort()
  }, [])

  const updateSnapshot = (
    updater: (prev: MatchingInputSnapshot) => MatchingInputSnapshot,
  ) => {
    setStepValidationErrors([])
    setSnapshot((prev) => {
      const next = updater(prev)
      saveMatchingDraft({
        snapshot: next,
        has_edited: true,
      })
      return next
    })
  }

  // Step 1 handlers (Education)
  const handleAddEducation = () => {
    updateSnapshot((prev) => ({
      ...prev,
      education: [...prev.education, { level: '', field: '', institution: null }],
    }))
  }

  const handleUpdateEducation = (
    index: number,
    patch: Partial<UserEducationInput>,
  ) => {
    updateSnapshot((prev) => ({
      ...prev,
      education: prev.education.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item,
      ),
    }))
  }

  const handleRemoveEducation = (index: number) => {
    updateSnapshot((prev) => ({
      ...prev,
      education: prev.education.filter((_, idx) => idx !== index),
    }))
  }

  // Step 2 handlers (Skills — strict Unknown null vs 0 separation)
  const levelSelectOptions: SelectOption[] = useMemo(
    () => [
      {
        value: LEVEL_UNKNOWN_SENTINEL,
        label: 'Pilih level (Belum Ada Informasi)',
      },
      ...CONFIGURED_SKILL_LEVELS.map((opt) => ({
        value: String(opt.value),
        label: opt.label,
      })),
    ],
    [],
  )

  const handleSkillLevelChange = (skillId: UserSkillDto['skill_id'], raw: string) => {
    const nextLevel =
      raw === LEVEL_UNKNOWN_SENTINEL ? null : Number(raw)
    updateSnapshot((prev) => ({
      ...prev,
      skills: prev.skills.map((item) =>
        String(item.skill_id) === String(skillId)
          ? {
              ...item,
              level: Number.isNaN(nextLevel) ? null : nextLevel,
              source: item.source ?? 'self_reported',
            }
          : item,
      ),
    }))
  }

  const existingSkillIdSet = useMemo(
    () => new Set(snapshot.skills.map((item) => String(item.skill_id))),
    [snapshot.skills],
  )

  const availableMasterSkillsToAdd = useMemo(
    () =>
      masterSkills.filter(
        (skill) => !existingSkillIdSet.has(String(skill.id)),
      ),
    [existingSkillIdSet, masterSkills],
  )

  const handleAddSkill = () => {
    if (!selectedSkillToAdd) {
      return
    }
    const chosen = availableMasterSkillsToAdd.find(
      (item) => String(item.id) === selectedSkillToAdd,
    )
    if (!chosen) {
      return
    }
    updateSnapshot((prev) => {
      if (prev.skills.some((s) => String(s.skill_id) === String(chosen.id))) {
        return prev
      }
      return {
        ...prev,
        skills: [
          ...prev.skills,
          {
            skill_id: chosen.id,
            skill_name: chosen.name,
            // Default to null (Belum Ada Informasi), never assume 0
            level: null,
            source: 'self_reported',
          },
        ],
      }
    })
    setSelectedSkillToAdd('')
  }

  const handleRemoveSkill = (skillId: UserSkillDto['skill_id']) => {
    updateSnapshot((prev) => ({
      ...prev,
      skills: prev.skills.filter(
        (item) => String(item.skill_id) !== String(skillId),
      ),
    }))
  }

  const skillColumns: DataColumn<UserSkillDto>[] = [
    {
      key: 'skill',
      header: 'Skill',
      cell: (row) => (
        <span className="font-medium text-navy">
          {row.skill_name ?? `Skill #${String(row.skill_id)}`}
        </span>
      ),
    },
    {
      key: 'level',
      header: 'Level',
      cell: (row) => (
        <div className="min-w-48">
          <Select
            ariaLabel={`Level untuk ${row.skill_name ?? String(row.skill_id)}`}
            value={
              row.level === null || row.level === undefined
                ? LEVEL_UNKNOWN_SENTINEL
                : String(row.level)
            }
            onValueChange={(value) => handleSkillLevelChange(row.skill_id, value)}
            options={levelSelectOptions}
          />
        </div>
      ),
    },
    {
      key: 'claim_source',
      header: 'Sumber Klaim',
      cell: (row) => (
        <span className="text-sm text-text-muted">
          {formatClaimSourceLabel(row.source, row.level)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => {
        if (row.level === null || row.level === undefined) {
          return <StatusLabel status="Belum Ada Informasi" />
        }
        if (row.level === 0) {
          return <StatusLabel status="Belum Dimiliki" />
        }
        return (
          <Badge tone="success">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Terisi</span>
          </Badge>
        )
      },
    },
    {
      key: 'actions',
      header: 'Aksi',
      cell: (row) => (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={`Hapus ${row.skill_name ?? String(row.skill_id)} dari daftar matching`}
          onClick={() => handleRemoveSkill(row.skill_id)}
        >
          <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
        </Button>
      ),
    },
  ]

  // Step 3 handlers (Experiences)
  const handleAddExperience = () => {
    updateSnapshot((prev) => ({
      ...prev,
      experiences: [
        ...prev.experiences,
        {
          experience_type: 'proyek',
          title: '',
          organization: null,
          description: null,
          started_at: null,
          ended_at: null,
        },
      ],
    }))
  }

  const handleUpdateExperience = (
    index: number,
    patch: Partial<UserExperienceDto>,
  ) => {
    updateSnapshot((prev) => ({
      ...prev,
      experiences: prev.experiences.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item,
      ),
    }))
  }

  const handleRemoveExperience = (index: number) => {
    updateSnapshot((prev) => ({
      ...prev,
      experiences: prev.experiences.filter((_, idx) => idx !== index),
    }))
  }

  // Step 4 handlers (Interests)
  const handleToggleInterest = (interest: string, checked: boolean) => {
    updateSnapshot((prev) => ({
      ...prev,
      interests: checked
        ? prev.interests.includes(interest)
          ? prev.interests
          : [...prev.interests, interest]
        : prev.interests.filter((item) => item !== interest),
    }))
  }

  const handleAddCustomInterest = () => {
    const trimmed = customInterestInput.trim()
    if (!trimmed) {
      return
    }
    updateSnapshot((prev) => ({
      ...prev,
      interests: prev.interests.includes(trimmed)
        ? prev.interests
        : [...prev.interests, trimmed],
    }))
    setCustomInterestInput('')
  }

  // Step 5 handlers (Work Preferences)
  const handleTogglePreference = (
    option: WorkActivityOption,
    checked: boolean,
  ) => {
    updateSnapshot((prev) => {
      let nextPrefs: string[]
      if (option.isUnknown) {
        nextPrefs = checked ? [UNKNOWN_PREFERENCE_VALUE] : []
      } else if (checked) {
        const clean = prev.work_preferences.filter(
          (item) => item !== UNKNOWN_PREFERENCE_VALUE,
        )
        nextPrefs = clean.includes(option.value)
          ? clean
          : [...clean, option.value]
      } else {
        nextPrefs = prev.work_preferences.filter(
          (item) => item !== option.value,
        )
      }
      return { ...prev, work_preferences: nextPrefs }
    })
  }

  const validateCurrentStep = (): boolean => {
    const errors: string[] = []
    if (stepIndex === 0) {
      snapshot.education.forEach((edu, idx) => {
        if (!edu.level.trim() || !edu.field.trim()) {
          errors.push(
            `Baris pendidikan #${idx + 1}: isi jenjang/status dan jurusan atau hapus baris kosong.`,
          )
        }
      })
    } else if (stepIndex === 2) {
      snapshot.experiences.forEach((exp, idx) => {
        if (!exp.title.trim()) {
          errors.push(
            `Baris pengalaman #${idx + 1}: judul atau peran wajib diisi (atau hapus baris kosong).`,
          )
        }
      })
    }
    setStepValidationErrors(errors)
    return errors.length === 0
  }

  const goToStep = (nextIndex: number) => {
    setStepValidationErrors([])
    setStepIndex(nextIndex)
    saveMatchingDraft({ active_step: nextIndex })
  }

  const handleNext = () => {
    if (!validateCurrentStep()) {
      return
    }
    if (stepIndex < MATCHING_STEPS.length - 1) {
      goToStep(stepIndex + 1)
    } else {
      saveMatchingDraft({ snapshot, has_edited: true, active_step: stepIndex })
      navigate(ROUTES.APP_MATCHING_REVIEW)
    }
  }

  const handleBack = () => {
    if (stepIndex > 0) {
      goToStep(stepIndex - 1)
    } else {
      navigate(ROUTES.APP_HOME)
    }
  }

  if (isLoadingPrefill) {
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Kamu Bisa Jadi Apa?', to: ROUTES.APP_HOME },
            { label: 'Isi data' },
          ]}
        />
        <LoadingState
          title="Memuat data profil untuk matching..."
          description="Menyiapkan data pendidikan, skill, pengalaman, minat, dan preferensi dari profil Anda."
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
          { label: 'Kamu Bisa Jadi Apa?', to: ROUTES.APP_HOME },
          { label: 'Isi data' },
        ]}
      />

      <header className="space-y-2">
        <h1 className="break-words text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          Kenali dirimu untuk matching
        </h1>
        <p className="max-w-2xl text-sm text-text-muted sm:text-base">
          Data diisi otomatis dari Profil Saya. Ubah seperlunya; yang tidak kamu
          tahu boleh dikosongkan.
        </p>
      </header>

      {prefillWarning && (
        <NoticeBanner
          tone="info"
          title="Sebagian data profil awal belum termuat"
          description="Kamu tetap dapat mengisi atau memperbarui data matching langsung melalui form ini."
        />
      )}

      <Stepper
        steps={MATCHING_STEPS}
        currentStepIndex={stepIndex}
        onStepClick={(idx) => goToStep(idx)}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Langkah {stepIndex + 1} dari {MATCHING_STEPS.length}:{' '}
            {stepIndex === 1
              ? 'Skill dan level'
              : MATCHING_STEPS[stepIndex].label}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-5 pt-4">
          <ValidationSummary errors={stepValidationErrors} />

          {/* STEP 1: Pendidikan */}
          {stepIndex === 0 && (
            <div className="space-y-4">
              {snapshot.education.length === 0 ? (
                <p className="text-sm text-text-muted">
                  Belum ada riwayat pendidikan tercatat. Tambahkan pendidikanmu
                  di bawah ini.
                </p>
              ) : (
                <div className="space-y-4">
                  {snapshot.education.map((edu, idx) => (
                    <div
                      key={`edu-row-${idx}`}
                      className="space-y-3 rounded-lg border border-border bg-surface-muted/40 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-navy">
                          Pendidikan #{idx + 1}
                        </p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Hapus pendidikan #${idx + 1}`}
                          onClick={() => handleRemoveEducation(idx)}
                        >
                          <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                        </Button>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <FormField
                          id={`u07-edu-level-${idx}`}
                          label="Jenjang / status pendidikan"
                          required
                        >
                          <Select
                            id={`u07-edu-level-${idx}`}
                            ariaLabel={`Jenjang pendidikan #${idx + 1}`}
                            value={edu.level}
                            onValueChange={(value) =>
                              handleUpdateEducation(idx, { level: value })
                            }
                            options={EDUCATION_LEVEL_OPTIONS}
                            placeholder="Pilih jenjang"
                          />
                        </FormField>

                        <FormField
                          id={`u07-edu-field-${idx}`}
                          label="Jurusan atau bidang studi"
                          required
                        >
                          <Input
                            id={`u07-edu-field-${idx}`}
                            value={edu.field}
                            onChange={(e) =>
                              handleUpdateEducation(idx, { field: e.target.value })
                            }
                            placeholder="Contoh: Keperawatan / Teknik Informatika"
                          />
                        </FormField>
                      </div>

                      <FormField
                        id={`u07-edu-inst-${idx}`}
                        label="Institusi"
                        optional
                      >
                        <Input
                          id={`u07-edu-inst-${idx}`}
                          value={edu.institution ?? ''}
                          onChange={(e) =>
                            handleUpdateEducation(idx, {
                              institution: e.target.value || null,
                            })
                          }
                          placeholder="Nama kampus / sekolah (opsional)"
                        />
                      </FormField>
                    </div>
                  ))}
                </div>
              )}

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleAddEducation}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Tambah pendidikan</span>
              </Button>
            </div>
          )}

          {/* STEP 2: Skill dan level (matches PDF hal. 138, 184, 214) */}
          {stepIndex === 1 && (
            <div className="space-y-4">
              <div
                role="note"
                className="flex items-start gap-2.5 rounded-lg border border-teal/25 bg-teal-bg px-4 py-3 text-sm text-navy"
              >
                <HelpCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-teal-strong"
                  aria-hidden="true"
                />
                <p>
                  Level yang kosong tidak dianggap nol. Pilih &quot;Belum
                  memiliki&quot; hanya jika kamu memang belum memiliki skill itu.
                </p>
              </div>

              <ResponsiveDataTable
                data={snapshot.skills}
                columns={skillColumns}
                getRowKey={(row) => String(row.skill_id)}
                caption="Daftar skill dan level pengguna"
                emptyMessage="Belum ada skill di daftar ini. Tambahkan skill di bawah atau lanjutkan."
              />

              <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface-muted/40 p-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex-1 space-y-2 sm:flex sm:items-end sm:gap-2.5 sm:space-y-0">
                  <div className="flex-1">
                    <FormField
                      id="u07-add-skill-select"
                      label="Tambah skill"
                      optional
                    >
                      <Select
                        id="u07-add-skill-select"
                        ariaLabel="Pilih skill untuk ditambahkan"
                        value={selectedSkillToAdd}
                        onValueChange={setSelectedSkillToAdd}
                        options={availableMasterSkillsToAdd.map((item) => ({
                          value: String(item.id),
                          label: item.name,
                        }))}
                        placeholder={
                          availableMasterSkillsToAdd.length === 0
                            ? 'Daftar master skill belum tersedia / semua sudah dipilih'
                            : 'Pilih master skill'
                        }
                        disabled={availableMasterSkillsToAdd.length === 0}
                      />
                    </FormField>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={!selectedSkillToAdd}
                    onClick={handleAddSkill}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Tambah skill</span>
                  </Button>
                </div>
              </div>

              <p className="text-xs text-text-muted">
                Sumber klaim: klaim sendiri tidak disamakan dengan hasil asesmen
                atau verifikasi.
              </p>
            </div>
          )}

          {/* STEP 3: Pengalaman / proyek */}
          {stepIndex === 2 && (
            <div className="space-y-4">
              {snapshot.experiences.length === 0 ? (
                <p className="text-sm text-text-muted">
                  Belum ada pengalaman atau proyek tercatat. Kamu boleh menambahkannya
                  atau langsung melanjutkan.
                </p>
              ) : (
                <div className="space-y-4">
                  {snapshot.experiences.map((exp, idx) => (
                    <div
                      key={`exp-row-${idx}`}
                      className="space-y-3 rounded-lg border border-border bg-surface-muted/40 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-navy">
                          Pengalaman #{idx + 1}
                        </p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Hapus pengalaman #${idx + 1}`}
                          onClick={() => handleRemoveExperience(idx)}
                        >
                          <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                        </Button>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <FormField
                          id={`u07-exp-type-${idx}`}
                          label="Jenis pengalaman"
                        >
                          <Select
                            id={`u07-exp-type-${idx}`}
                            ariaLabel={`Jenis pengalaman #${idx + 1}`}
                            value={exp.experience_type}
                            onValueChange={(value) =>
                              handleUpdateExperience(idx, {
                                experience_type: value,
                              })
                            }
                            options={EXPERIENCE_TYPE_OPTIONS}
                          />
                        </FormField>

                        <FormField
                          id={`u07-exp-title-${idx}`}
                          label="Judul / peran"
                          required
                        >
                          <Input
                            id={`u07-exp-title-${idx}`}
                            value={exp.title}
                            onChange={(e) =>
                              handleUpdateExperience(idx, { title: e.target.value })
                            }
                            placeholder="Contoh: Magang Perawat / Proyek Web"
                          />
                        </FormField>
                      </div>

                      <FormField
                        id={`u07-exp-org-${idx}`}
                        label="Organisasi / tempat"
                        optional
                      >
                        <Input
                          id={`u07-exp-org-${idx}`}
                          value={exp.organization ?? ''}
                          onChange={(e) =>
                            handleUpdateExperience(idx, {
                              organization: e.target.value || null,
                            })
                          }
                          placeholder="Nama klinik / komunitas / organisasi (opsional)"
                        />
                      </FormField>

                      <FormField
                        id={`u07-exp-desc-${idx}`}
                        label="Ringkasan aktivitas"
                        optional
                      >
                        <Textarea
                          id={`u07-exp-desc-${idx}`}
                          rows={2}
                          value={exp.description ?? ''}
                          onChange={(e) =>
                            handleUpdateExperience(idx, {
                              description: e.target.value || null,
                            })
                          }
                          placeholder="Ceritakan singkat kegiatan yang kamu lakukan"
                        />
                      </FormField>
                    </div>
                  ))}
                </div>
              )}

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleAddExperience}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Tambah pengalaman</span>
              </Button>
            </div>
          )}

          {/* STEP 4: Minat */}
          {stepIndex === 3 && (
            <div className="space-y-4">
              <p className="text-sm text-text-muted">
                Pilih minat bidang yang relevan denganmu (opsional; minat menjadi
                sinyal relevansi dan tidak membatasi hasil secara mutlak).
              </p>

              {categories.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {categories.map((cat) => {
                    const checked = snapshot.interests.includes(cat.name)
                    return (
                      <label
                        key={String(cat.id)}
                        htmlFor={`u07-interest-${String(cat.id)}`}
                        className={cn(
                          'flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors',
                          checked
                            ? 'border-teal bg-teal-bg/60'
                            : 'border-border bg-surface hover:border-border-strong',
                        )}
                      >
                        <Checkbox
                          id={`u07-interest-${String(cat.id)}`}
                          checked={checked}
                          onCheckedChange={(state) =>
                            handleToggleInterest(cat.name, state)
                          }
                        />
                        <span className="text-sm font-medium text-navy">
                          {cat.name}
                        </span>
                      </label>
                    )
                  })}
                </div>
              )}

              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <FormField
                    id="u07-custom-interest"
                    label="Tambah topik minat lain"
                    optional
                  >
                    <Input
                      id="u07-custom-interest"
                      value={customInterestInput}
                      onChange={(e) => setCustomInterestInput(e.target.value)}
                      placeholder="Contoh: Analisis Data, Pelayanan Kesehatan"
                    />
                  </FormField>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!customInterestInput.trim()}
                  onClick={handleAddCustomInterest}
                >
                  Tambah
                </Button>
              </div>

              {snapshot.interests.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {snapshot.interests.map((interest) => (
                    <Badge key={interest} tone="teal" className="gap-1.5 py-1">
                      <span>{interest}</span>
                      <button
                        type="button"
                        aria-label={`Hapus minat ${interest}`}
                        onClick={() => handleToggleInterest(interest, false)}
                        className="ml-0.5 rounded px-1 hover:bg-teal/20"
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 5: Preferensi kerja */}
          {stepIndex === 4 && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                {WORK_ACTIVITY_OPTIONS.map((option) => {
                  const isSelected = snapshot.work_preferences.includes(
                    option.value,
                  )
                  const id = `u07-pref-${option.value.toLowerCase().replace(/\s+/g, '-')}`
                  return (
                    <label
                      key={option.value}
                      htmlFor={id}
                      className={cn(
                        'flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors',
                        isSelected
                          ? 'border-teal bg-teal-bg'
                          : 'border-border bg-surface hover:border-border-strong',
                      )}
                    >
                      <Checkbox
                        id={id}
                        checked={isSelected}
                        onCheckedChange={(state) =>
                          handleTogglePreference(option, state)
                        }
                        className="pt-0.5"
                      />
                      <div className="space-y-0.5">
                        <span className="block text-sm font-semibold text-navy">
                          {option.title}
                        </span>
                        <span className="block text-xs text-text-muted">
                          {option.description}
                        </span>
                      </div>
                    </label>
                  )
                })}
              </div>
              <p className="text-xs text-text-muted">
                Memilih &quot;Belum tahu&quot; akan mengosongkan pilihan preferensi lain.
              </p>
            </div>
          )}

          {/* STEP 6: Wilayah (opsional) */}
          {stepIndex === 5 && (
            <div className="space-y-4">
              <FormField
                id="u07-location"
                label="Wilayah"
                optional
                helperText="Boleh dikosongkan jika kamu terbuka di wilayah mana saja."
              >
                <Input
                  id="u07-location"
                  value={snapshot.location ?? ''}
                  onChange={(e) =>
                    updateSnapshot((prev) => ({
                      ...prev,
                      location: e.target.value.trim() ? e.target.value : null,
                    }))
                  }
                  placeholder="Contoh: Pekanbaru, Riau"
                />
              </FormField>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="primary" onClick={handleNext}>
          <span>
            {stepIndex === MATCHING_STEPS.length - 1
              ? 'Lanjut tinjau data'
              : 'Lanjut'}
          </span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>

        <Button type="button" variant="secondary" onClick={handleBack}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali</span>
        </Button>
      </div>
    </motion.div>
  )
}

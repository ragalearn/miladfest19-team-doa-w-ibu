import { motion, useReducedMotion } from 'motion/react'
import {
  ArrowLeft,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Info,
  Layers,
  Pencil,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiClientError, adminApi, normalizeUnknownError } from '@/api'
import {
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Dialog,
  EmptyState,
  ErrorState,
  ForbiddenState,
  FormField,
  Input,
  NotFoundState,
  NoticeBanner,
  ResponsiveDataTable,
  Select,
  Skeleton,
  StatusLabel,
  Textarea,
  ValidationSummary,
  type DataColumn,
  type SelectOption,
} from '@/components/ui'
import { ROUTES, buildPath } from '@/config/routes'
import {
  CONFIGURED_SKILL_LEVELS,
  UNKNOWN_SKILL_LEVEL_OPTION,
  formatSkillLevelLabel,
} from '@/config/skillLevels'
import type { EducationProgramDto, EducationRelationshipType } from '@/types/education'
import type {
  AdminOccupationEducationRequirementInput,
  AdminOccupationExperienceRequirementInput,
  AdminOccupationRequirementsPayload,
  AdminOccupationSkillRequirementInput,
  OccupationEducationRequirementDto,
  OccupationExperienceRequirementDto,
  OccupationRequirementsDto,
  OccupationSkillRequirementDto,
  RequirementKind,
} from '@/types/occupation'
import type { SkillDto } from '@/types/skill'
import type { PublicationStatus } from '@/types/taxonomy'

interface StagedEducationRow extends AdminOccupationEducationRequirementInput {
  rowKey: string
}

interface StagedSkillRow extends AdminOccupationSkillRequirementInput {
  rowKey: string
}

interface StagedExperienceRow extends AdminOccupationExperienceRequirementInput {
  rowKey: string
}

interface DeleteTarget {
  section: 'education' | 'skill' | 'experience'
  rowKey: string
  label: string
}

interface EducationDraft {
  rowKey: string | null
  education_program_id: string
  program_name: string
  education_level: string
  relationship_type: EducationRelationshipType
  requirement_type: RequirementKind
  rationale: string
  source_name: string
  source_url: string
  verified_at: string
}

interface SkillDraft {
  rowKey: string | null
  skill_id: string
  skill_name: string
  target_level: string
  requirement_type: RequirementKind
  priority: string
  rationale: string
  source_name: string
  source_url: string
  verified_at: string
}

interface ExperienceDraft {
  rowKey: string | null
  description: string
  requirement_type: RequirementKind
  rationale: string
  source_name: string
  source_url: string
  verified_at: string
}

const REQUIREMENT_TYPE_OPTIONS: readonly SelectOption[] = [
  { value: 'Required', label: 'Required (Wajib)' },
  { value: 'Recommended', label: 'Recommended (Disarankan)' },
]

const EDUCATION_RELATIONSHIP_OPTIONS: readonly SelectOption[] = [
  { value: 'Formal', label: 'Formal' },
  { value: 'Relevant', label: 'Relevant (Relevan)' },
  { value: 'Alternative', label: 'Alternative (Alternatif)' },
]

const TARGET_LEVEL_OPTIONS: readonly SelectOption[] = [
  { value: '__unknown__', label: UNKNOWN_SKILL_LEVEL_OPTION.label },
  ...CONFIGURED_SKILL_LEVELS.map((lvl) => ({
    value: String(lvl.value),
    label: lvl.label,
  })),
]

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

function RequirementTypeBadge({ type }: { type: RequirementKind }) {
  if (type === 'Required') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-danger/30 bg-danger-bg px-2.5 py-0.5 text-xs font-medium text-danger whitespace-nowrap">
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Required</span>
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-blue/30 bg-blue-bg px-2.5 py-0.5 text-xs font-medium text-blue-strong whitespace-nowrap">
      <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Recommended</span>
    </span>
  )
}

function SourceCell({
  sourceName,
  sourceUrl,
  verifiedAt,
}: {
  sourceName?: string | null
  sourceUrl?: string | null
  verifiedAt?: string | null
}) {
  if (!sourceName || !sourceName.trim()) {
    return <span className="text-xs text-text-muted">Belum tersedia</span>
  }
  return (
    <div className="space-y-0.5 text-xs">
      <p className="font-medium text-navy">{sourceName}</p>
      {sourceUrl && isValidHttpUrl(sourceUrl) && (
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-teal-strong hover:underline"
        >
          <span>Tautan sumber</span>
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      )}
      {verifiedAt && (
        <p className="text-[11px] text-text-muted">
          Diverifikasi: {verifiedAt.slice(0, 10)}
        </p>
      )}
    </div>
  )
}

function PageSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat persyaratan profesi"
      className="space-y-6"
    >
      <div className="space-y-2">
        <Skeleton className="h-4 w-64" />
        <Skeleton className="h-8 w-96" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={`req-skeleton-${index}`}
          className="space-y-3 rounded-xl border border-border bg-surface p-6"
        >
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ))}
    </div>
  )
}

function toEducationRows(
  list: OccupationEducationRequirementDto[],
  nextKey: () => string,
): StagedEducationRow[] {
  return list.map((item) => {
    const reqType: RequirementKind =
      item.requirement_type ?? (item.is_mandatory ? 'Required' : 'Recommended')
    return {
      rowKey: nextKey(),
      id: item.id,
      education_program_id: item.education_program_id,
      program_name: item.program_name,
      education_level: item.education_level,
      relationship_type: item.relationship_type,
      requirement_type: reqType,
      is_mandatory: reqType === 'Required',
      rationale: item.rationale,
      source_name: item.source_name ?? null,
      source_url: item.source_url ?? null,
      verified_at: item.verified_at ?? null,
    }
  })
}

function toSkillRows(
  list: OccupationSkillRequirementDto[],
  nextKey: () => string,
): StagedSkillRow[] {
  return list.map((item) => ({
    rowKey: nextKey(),
    id: item.id,
    skill_id: item.skill_id,
    skill_name: item.skill_name,
    requirement_type: item.requirement_type,
    target_level: item.target_level,
    priority: item.priority,
    rationale: item.rationale,
    source_name: item.source_name ?? null,
    source_url: item.source_url ?? null,
    verified_at: item.verified_at ?? null,
  }))
}

function toExperienceRows(
  list: OccupationExperienceRequirementDto[],
  nextKey: () => string,
): StagedExperienceRow[] {
  return list.map((item) => ({
    rowKey: nextKey(),
    id: item.id,
    description: item.description,
    requirement_type: item.requirement_type,
    rationale: item.rationale ?? null,
    source_name: item.source_name ?? null,
    source_url: item.source_url ?? null,
    verified_at: item.verified_at ?? null,
  }))
}

function createEmptyEducationDraft(): EducationDraft {
  return {
    rowKey: null,
    education_program_id: '',
    program_name: '',
    education_level: '',
    relationship_type: 'Formal',
    requirement_type: 'Required',
    rationale: '',
    source_name: '',
    source_url: '',
    verified_at: '',
  }
}

function createEmptySkillDraft(): SkillDraft {
  return {
    rowKey: null,
    skill_id: '',
    skill_name: '',
    target_level: '__unknown__',
    requirement_type: 'Required',
    priority: '',
    rationale: '',
    source_name: '',
    source_url: '',
    verified_at: '',
  }
}

function createEmptyExperienceDraft(): ExperienceDraft {
  return {
    rowKey: null,
    description: '',
    requirement_type: 'Recommended',
    rationale: '',
    source_name: '',
    source_url: '',
    verified_at: '',
  }
}

function countByRequirementKind(rows: ReadonlyArray<{ requirement_type?: RequirementKind }>) {
  let required = 0
  let recommended = 0
  for (const r of rows) {
    if (r.requirement_type === 'Required') required += 1
    else recommended += 1
  }
  return { required, recommended }
}

/**
 * Occupation Requirement Management (/admin/profesi/:id/persyaratan).
 * Document numbering note: DOC-01..05 assign A05 to this page (while Figma A05 points to Skill).
 * Uses GET/PUT /api/admin/occupations/{id}/requirements (DOC-04 §11.2).
 */
export function AdminOccupationRequirementsPage() {
  const { id } = useParams<{ id: string }>()
  const prefersReducedMotion = useReducedMotion()

  const keySeedRef = useRef(1)
  const nextRowKey = useCallback(() => {
    const val = keySeedRef.current
    keySeedRef.current += 1
    return `req-row-${val}`
  }, [])

  const alertBannerRef = useRef<HTMLDivElement | null>(null)

  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [loadError, setLoadError] = useState<ApiClientError | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  const [occupationName, setOccupationName] = useState<string>('')
  const [occupationCode, setOccupationCode] = useState<string | null>(null)
  const [publicationStatus, setPublicationStatus] = useState<PublicationStatus | null>(
    null,
  )

  const [educationRows, setEducationRows] = useState<StagedEducationRow[]>([])
  const [skillRows, setSkillRows] = useState<StagedSkillRow[]>([])
  const [experienceRows, setExperienceRows] = useState<StagedExperienceRow[]>([])

  // Optional catalog pickers loaded softly
  const [skillCatalog, setSkillCatalog] = useState<SkillDto[]>([])
  const [educationCatalog, setEducationCatalog] = useState<EducationProgramDto[]>([])

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveErrors, setSaveErrors] = useState<string[]>([])
  const [notice, setNotice] = useState<{
    tone: 'success' | 'info' | 'warning'
    title: string
    description?: string
  } | null>(null)

  // Section Dialog states
  const [eduDialogOpen, setEduDialogOpen] = useState(false)
  const [eduDraft, setEduDraft] = useState<EducationDraft>(() =>
    createEmptyEducationDraft(),
  )
  const [eduErrors, setEduErrors] = useState<Record<string, string>>({})

  const [skillDialogOpen, setSkillDialogOpen] = useState(false)
  const [skillDraft, setSkillDraft] = useState<SkillDraft>(() => createEmptySkillDraft())
  const [skillErrors, setSkillErrors] = useState<Record<string, string>>({})

  const [expDialogOpen, setExpDialogOpen] = useState(false)
  const [expDraft, setExpDraft] = useState<ExperienceDraft>(() =>
    createEmptyExperienceDraft(),
  )
  const [expErrors, setExpErrors] = useState<Record<string, string>>({})

  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null)

  const applyRequirementsDto = useCallback(
    (dto: OccupationRequirementsDto) => {
      if (dto.occupation?.name) {
        setOccupationName(dto.occupation.name)
      }
      if (dto.occupation?.code !== undefined) {
        setOccupationCode(dto.occupation.code ?? null)
      }
      if (dto.occupation?.publication_status) {
        setPublicationStatus(dto.occupation.publication_status)
      }

      setEducationRows(toEducationRows(dto.education_requirements ?? [], nextRowKey))
      setSkillRows(toSkillRows(dto.skill_requirements ?? [], nextRowKey))
      setExperienceRows(
        toExperienceRows(dto.experience_requirements ?? [], nextRowKey),
      )
    },
    [nextRowKey],
  )

  useEffect(() => {
    if (!id) {
      return
    }

    const controller = new AbortController()
    const targetId = id

    async function load() {
      setLoadStatus('loading')
      setLoadError(null)
      setSaveErrors([])
      setHasUnsavedChanges(false)

      const [reqResult, skillsResult, eduResult] = await Promise.allSettled([
        adminApi.getOccupationRequirements(targetId, controller.signal),
        adminApi.getSkills({ per_page: 100 }, controller.signal),
        adminApi.getEducationPrograms({ per_page: 100 }, controller.signal),
      ])

      if (controller.signal.aborted) return

      if (skillsResult.status === 'fulfilled') {
        setSkillCatalog(skillsResult.value.data)
      }
      if (eduResult.status === 'fulfilled') {
        setEducationCatalog(eduResult.value.data)
      }

      if (reqResult.status === 'rejected') {
        setLoadError(normalizeUnknownError(reqResult.reason))
        setLoadStatus('error')
        return
      }

      const data = reqResult.value.data
      setOccupationName(data.occupation?.name ?? '')
      setOccupationCode(data.occupation?.code ?? null)
      setPublicationStatus(data.occupation?.publication_status ?? null)
      applyRequirementsDto(data)

      // If /requirements did not embed occupation.name, softly look up occupation detail
      if (!data.occupation?.name) {
        try {
          const detailRes = await adminApi.getOccupationDetail(
            targetId,
            controller.signal,
          )
          if (!controller.signal.aborted && detailRes.data) {
            setOccupationName(detailRes.data.name)
            setOccupationCode(detailRes.data.code ?? null)
            setPublicationStatus(detailRes.data.publication_status ?? null)
          }
        } catch {
          // Safe fallback handled by heading below (`Profesi #id`)
        }
      }

      if (!controller.signal.aborted) {
        setLoadStatus('ready')
      }
    }

    void load()

    return () => {
      controller.abort()
    }
  }, [applyRequirementsDto, id, reloadTick])

  const skillSelectOptions: SelectOption[] = useMemo(
    () =>
      skillCatalog.map((item) => ({
        value: String(item.id),
        label: item.code ? `${item.code} — ${item.name}` : item.name,
      })),
    [skillCatalog],
  )

  const educationSelectOptions: SelectOption[] = useMemo(
    () =>
      educationCatalog.map((item) => ({
        value: String(item.id),
        label: item.level
          ? `${item.level} — ${item.program_name}`
          : item.program_name,
      })),
    [educationCatalog],
  )

  // Education Dialog Handlers
  const openAddEducation = () => {
    setEduDraft(createEmptyEducationDraft())
    setEduErrors({})
    setEduDialogOpen(true)
  }

  const openEditEducation = (row: StagedEducationRow) => {
    setEduDraft({
      rowKey: row.rowKey,
      education_program_id: row.education_program_id
        ? String(row.education_program_id)
        : '',
      program_name: row.program_name,
      education_level: row.education_level ?? '',
      relationship_type: row.relationship_type,
      requirement_type: row.requirement_type,
      rationale: row.rationale ?? '',
      source_name: row.source_name ?? '',
      source_url: row.source_url ?? '',
      verified_at: row.verified_at ? row.verified_at.slice(0, 10) : '',
    })
    setEduErrors({})
    setEduDialogOpen(true)
  }

  const handleSaveEducationDraft = () => {
    const errs: Record<string, string> = {}
    if (!eduDraft.program_name.trim()) {
      errs.program_name = 'Jenjang atau nama program pendidikan wajib diisi.'
    }
    if (!eduDraft.source_name.trim()) {
      errs.source_name = 'Sumber referensi wajib diisi pada setiap baris.'
    }
    if (eduDraft.source_url.trim() && !isValidHttpUrl(eduDraft.source_url.trim())) {
      errs.source_url = 'URL sumber harus diawali http:// atau https://.'
    }

    if (Object.keys(errs).length > 0) {
      setEduErrors(errs)
      return
    }

    const rowData: StagedEducationRow = {
      rowKey: eduDraft.rowKey ?? nextRowKey(),
      education_program_id: eduDraft.education_program_id || null,
      program_name: eduDraft.program_name.trim(),
      education_level: eduDraft.education_level.trim() || null,
      relationship_type: eduDraft.relationship_type,
      requirement_type: eduDraft.requirement_type,
      is_mandatory: eduDraft.requirement_type === 'Required',
      rationale: eduDraft.rationale.trim() || null,
      source_name: eduDraft.source_name.trim(),
      source_url: eduDraft.source_url.trim() || null,
      verified_at: eduDraft.verified_at.trim() || null,
    }

    setEducationRows((prev) =>
      eduDraft.rowKey
        ? prev.map((r) => (r.rowKey === eduDraft.rowKey ? { ...r, ...rowData } : r))
        : [...prev, rowData],
    )
    setHasUnsavedChanges(true)
    setNotice(null)
    setEduDialogOpen(false)
  }

  // Skill Dialog Handlers
  const openAddSkill = () => {
    setSkillDraft(createEmptySkillDraft())
    setSkillErrors({})
    setSkillDialogOpen(true)
  }

  const openEditSkill = (row: StagedSkillRow) => {
    setSkillDraft({
      rowKey: row.rowKey,
      skill_id: row.skill_id ? String(row.skill_id) : '',
      skill_name: row.skill_name,
      target_level:
        row.target_level === null || row.target_level === undefined
          ? '__unknown__'
          : String(row.target_level),
      requirement_type: row.requirement_type,
      priority: row.priority ?? '',
      rationale: row.rationale ?? '',
      source_name: row.source_name ?? '',
      source_url: row.source_url ?? '',
      verified_at: row.verified_at ? row.verified_at.slice(0, 10) : '',
    })
    setSkillErrors({})
    setSkillDialogOpen(true)
  }

  const handleSaveSkillDraft = () => {
    const errs: Record<string, string> = {}
    if (!skillDraft.skill_name.trim()) {
      errs.skill_name = 'Nama skill target wajib diisi.'
    }
    if (!skillDraft.source_name.trim()) {
      errs.source_name = 'Sumber referensi wajib diisi pada setiap baris.'
    }
    if (
      skillDraft.source_url.trim() &&
      !isValidHttpUrl(skillDraft.source_url.trim())
    ) {
      errs.source_url = 'URL sumber harus diawali http:// atau https://.'
    }

    if (Object.keys(errs).length > 0) {
      setSkillErrors(errs)
      return
    }

    const numericLevel =
      skillDraft.target_level === '__unknown__'
        ? null
        : Number.parseInt(skillDraft.target_level, 10)

    const rowData: StagedSkillRow = {
      rowKey: skillDraft.rowKey ?? nextRowKey(),
      skill_id: skillDraft.skill_id || null,
      skill_name: skillDraft.skill_name.trim(),
      requirement_type: skillDraft.requirement_type,
      target_level: Number.isNaN(numericLevel as number) ? null : numericLevel,
      priority: skillDraft.priority.trim() || null,
      rationale: skillDraft.rationale.trim() || null,
      source_name: skillDraft.source_name.trim(),
      source_url: skillDraft.source_url.trim() || null,
      verified_at: skillDraft.verified_at.trim() || null,
    }

    setSkillRows((prev) =>
      skillDraft.rowKey
        ? prev.map((r) => (r.rowKey === skillDraft.rowKey ? { ...r, ...rowData } : r))
        : [...prev, rowData],
    )
    setHasUnsavedChanges(true)
    setNotice(null)
    setSkillDialogOpen(false)
  }

  // Experience Dialog Handlers
  const openAddExperience = () => {
    setExpDraft(createEmptyExperienceDraft())
    setExpErrors({})
    setExpDialogOpen(true)
  }

  const openEditExperience = (row: StagedExperienceRow) => {
    setExpDraft({
      rowKey: row.rowKey,
      description: row.description,
      requirement_type: row.requirement_type,
      rationale: row.rationale ?? '',
      source_name: row.source_name ?? '',
      source_url: row.source_url ?? '',
      verified_at: row.verified_at ? row.verified_at.slice(0, 10) : '',
    })
    setExpErrors({})
    setExpDialogOpen(true)
  }

  const handleSaveExperienceDraft = () => {
    const errs: Record<string, string> = {}
    if (!expDraft.description.trim()) {
      errs.description = 'Keterangan pengalaman atau portofolio wajib diisi.'
    }
    if (!expDraft.source_name.trim()) {
      errs.source_name = 'Sumber referensi wajib diisi pada setiap baris.'
    }
    if (expDraft.source_url.trim() && !isValidHttpUrl(expDraft.source_url.trim())) {
      errs.source_url = 'URL sumber harus diawali http:// atau https://.'
    }

    if (Object.keys(errs).length > 0) {
      setExpErrors(errs)
      return
    }

    const rowData: StagedExperienceRow = {
      rowKey: expDraft.rowKey ?? nextRowKey(),
      description: expDraft.description.trim(),
      requirement_type: expDraft.requirement_type,
      rationale: expDraft.rationale.trim() || null,
      source_name: expDraft.source_name.trim(),
      source_url: expDraft.source_url.trim() || null,
      verified_at: expDraft.verified_at.trim() || null,
    }

    setExperienceRows((prev) =>
      expDraft.rowKey
        ? prev.map((r) => (r.rowKey === expDraft.rowKey ? { ...r, ...rowData } : r))
        : [...prev, rowData],
    )
    setHasUnsavedChanges(true)
    setNotice(null)
    setExpDialogOpen(false)
  }

  // Delete row confirmation
  const handleConfirmDeleteRow = () => {
    if (!deleteTarget) return
    if (deleteTarget.section === 'education') {
      setEducationRows((prev) =>
        prev.filter((r) => r.rowKey !== deleteTarget.rowKey),
      )
    } else if (deleteTarget.section === 'skill') {
      setSkillRows((prev) => prev.filter((r) => r.rowKey !== deleteTarget.rowKey))
    } else {
      setExperienceRows((prev) =>
        prev.filter((r) => r.rowKey !== deleteTarget.rowKey),
      )
    }
    setHasUnsavedChanges(true)
    setNotice(null)
    setDeleteTarget(null)
  }

  // Batch Save via PUT /api/admin/occupations/{id}/requirements (DOC-04 §11.2)
  const handleSaveAll = async () => {
    if (!id) return
    setSaveErrors([])
    setNotice(null)
    setIsSaving(true)

    const payload: AdminOccupationRequirementsPayload = {
      education_requirements: educationRows.map(({ rowKey: _rk, ...rest }) => rest),
      skill_requirements: skillRows.map(({ rowKey: _rk, ...rest }) => rest),
      experience_requirements: experienceRows.map(
        ({ rowKey: _rk, ...rest }) => rest,
      ),
    }

    try {
      const response = await adminApi.updateOccupationRequirements(id, payload)
      if (response.data) {
        applyRequirementsDto(response.data)
      }
      setHasUnsavedChanges(false)
      setNotice({
        tone: 'success',
        title: 'Persyaratan profesi berhasil disimpan.',
        description:
          response.message ||
          'Pemetaan pendidikan, skill target, serta pengalaman & portofolio telah diperbarui di server.',
      })
    } catch (err) {
      const apiError = normalizeUnknownError(err)
      const collected: string[] = []
      for (const msgs of Object.values(apiError.errors)) {
        for (const msg of msgs) {
          collected.push(msg)
        }
      }
      if (collected.length === 0) {
        collected.push(
          apiError.request_id
            ? `${apiError.message} (ID Referensi: ${apiError.request_id})`
            : apiError.message,
        )
      }
      setSaveErrors(collected)
      requestAnimationFrame(() => {
        alertBannerRef.current?.scrollIntoView?.({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'center',
        })
      })
    } finally {
      setIsSaving(false)
    }
  }

  if (!id) {
    return (
      <NotFoundState
        title="Persyaratan Profesi Tidak Ditemukan"
        message="ID profesi tidak ditemukan pada URL."
        backTo={ROUTES.ADMIN_OCCUPATIONS}
        backLabel="Kembali ke Daftar Profesi"
      />
    )
  }

  if (loadStatus === 'loading') {
    return <PageSkeleton />
  }

  if (loadStatus === 'error' && loadError) {
    if (loadError.kind === 'not_found') {
      return (
        <NotFoundState
          title="Persyaratan Profesi Tidak Ditemukan"
          message="Profesi atau data persyaratannya tidak tersedia atau telah dipindahkan."
          backTo={ROUTES.ADMIN_OCCUPATIONS}
          backLabel="Kembali ke Daftar Profesi"
        />
      )
    }
    if (loadError.kind === 'forbidden') {
      return (
        <ForbiddenState
          backTo={ROUTES.ADMIN_HOME}
          backLabel="Kembali ke Dashboard Admin"
        />
      )
    }
    return (
      <ErrorState
        title="Persyaratan profesi belum dapat dimuat"
        message={loadError.message}
        requestId={loadError.request_id}
        onRetry={() => setReloadTick((tick) => tick + 1)}
        secondaryAction={
          <Button asChild variant="secondary" size="sm">
            <Link to={ROUTES.ADMIN_OCCUPATIONS}>Kembali ke Daftar Profesi</Link>
          </Button>
        }
      />
    )
  }

  const resolvedTitle = occupationName.trim() || `Profesi #${id ?? ''}`
  const eduCounts = countByRequirementKind(educationRows)
  const skillCounts = countByRequirementKind(skillRows)
  const expCounts = countByRequirementKind(experienceRows)

  const educationColumns: DataColumn<StagedEducationRow>[] = [
    {
      key: 'program',
      header: 'Jenjang / Program',
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-navy">{row.program_name}</p>
          <p className="text-xs text-text-muted">
            {[row.education_level, row.relationship_type]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {row.rationale && (
            <p className="text-xs text-text-muted">{row.rationale}</p>
          )}
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Tipe',
      cell: (row) => <RequirementTypeBadge type={row.requirement_type} />,
    },
    {
      key: 'source',
      header: 'Sumber',
      cell: (row) => (
        <SourceCell
          sourceName={row.source_name}
          sourceUrl={row.source_url}
          verifiedAt={row.verified_at}
        />
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: (row) => (
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-label={`Edit pendidikan ${row.program_name}`}
            disabled={isSaving}
            onClick={() => openEditEducation(row)}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-danger hover:bg-danger-bg hover:text-danger"
            aria-label={`Hapus pendidikan ${row.program_name}`}
            disabled={isSaving}
            onClick={() =>
              setDeleteTarget({
                section: 'education',
                rowKey: row.rowKey,
                label: row.program_name,
              })
            }
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Hapus
          </Button>
        </div>
      ),
    },
  ]

  const skillColumns: DataColumn<StagedSkillRow>[] = [
    {
      key: 'skill',
      header: 'Skill',
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-navy">{row.skill_name}</p>
          {row.rationale && (
            <p className="max-w-sm text-xs text-text-muted">{row.rationale}</p>
          )}
        </div>
      ),
    },
    {
      key: 'target_level',
      header: 'Level Target',
      cell: (row) => (
        <span className="text-sm font-medium text-navy">
          {formatSkillLevelLabel(row.target_level)}
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Tipe',
      cell: (row) => <RequirementTypeBadge type={row.requirement_type} />,
    },
    {
      key: 'priority',
      header: 'Kepentingan',
      cell: (row) => (
        <span className="text-sm text-text">
          {row.priority?.trim() || 'Belum tersedia'}
        </span>
      ),
    },
    {
      key: 'source',
      header: 'Sumber',
      cell: (row) => (
        <SourceCell
          sourceName={row.source_name}
          sourceUrl={row.source_url}
          verifiedAt={row.verified_at}
        />
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: (row) => (
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-label={`Edit skill target ${row.skill_name}`}
            disabled={isSaving}
            onClick={() => openEditSkill(row)}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-danger hover:bg-danger-bg hover:text-danger"
            aria-label={`Hapus skill target ${row.skill_name}`}
            disabled={isSaving}
            onClick={() =>
              setDeleteTarget({
                section: 'skill',
                rowKey: row.rowKey,
                label: row.skill_name,
              })
            }
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Hapus
          </Button>
        </div>
      ),
    },
  ]

  const experienceColumns: DataColumn<StagedExperienceRow>[] = [
    {
      key: 'description',
      header: 'Keterangan',
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="font-medium text-navy">{row.description}</p>
          {row.rationale && (
            <p className="text-xs text-text-muted">{row.rationale}</p>
          )}
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Tipe',
      cell: (row) => <RequirementTypeBadge type={row.requirement_type} />,
    },
    {
      key: 'source',
      header: 'Sumber',
      cell: (row) => (
        <SourceCell
          sourceName={row.source_name}
          sourceUrl={row.source_url}
          verifiedAt={row.verified_at}
        />
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: (row) => (
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-label={`Edit pengalaman ${row.description}`}
            disabled={isSaving}
            onClick={() => openEditExperience(row)}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-danger hover:bg-danger-bg hover:text-danger"
            aria-label={`Hapus pengalaman ${row.description}`}
            disabled={isSaving}
            onClick={() =>
              setDeleteTarget({
                section: 'experience',
                rowKey: row.rowKey,
                label: row.description,
              })
            }
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Hapus
          </Button>
        </div>
      ),
    },
  ]

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: 'easeOut' }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="space-y-3">
        <Breadcrumb
          items={[
            { label: 'Dashboard Admin', to: ROUTES.ADMIN_HOME },
            { label: 'Manajemen Profesi', to: ROUTES.ADMIN_OCCUPATIONS },
            ...(id
              ? [{ label: resolvedTitle, to: buildPath.adminOccupationEdit(id) }]
              : []),
            { label: 'Persyaratan Profesi' },
          ]}
        />

        <div className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-strong">
                Persyaratan Profesi
              </span>
              {publicationStatus && <StatusLabel status={publicationStatus} />}
              {occupationCode && (
                <span className="rounded-md border border-border bg-surface px-2 py-0.5 font-mono text-xs text-text-muted">
                  {occupationCode}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Persyaratan: {resolvedTitle}
            </h1>
            <p className="max-w-3xl text-sm text-text-muted">
              Bedakan Required (wajib) dari Recommended (disarankan). Setiap baris
              punya sumber.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.ADMIN_OCCUPATIONS}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Daftar Profesi
              </Link>
            </Button>
            {id && (
              <Button asChild variant="secondary" size="sm">
                <Link to={buildPath.adminOccupationEdit(id)}>Edit Profesi</Link>
              </Button>
            )}
            <Button
              type="button"
              variant="primary"
              isLoading={isSaving}
              loadingText="Menyimpan..."
              onClick={() => {
                void handleSaveAll()
              }}
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Simpan
            </Button>
          </div>
        </div>
      </div>

      {hasUnsavedChanges && (
        <NoticeBanner
          tone="warning"
          title="Terdapat perubahan yang belum disimpan ke server."
          description="Perubahan pada Pendidikan, Skill target, maupun Pengalaman dan portofolio baru tersimpan permanen setelah Anda menekan Simpan."
        />
      )}

      {notice && (
        <NoticeBanner
          tone={notice.tone}
          title={notice.title}
          description={notice.description}
        />
      )}

      <div ref={alertBannerRef}>
        <ValidationSummary
          title="Penyimpanan persyaratan profesi belum dapat diproses:"
          errors={saveErrors}
        />
      </div>

      {/* Bagian 1: Pendidikan */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-lg">
              <BookOpen className="h-4 w-4 text-teal-strong" aria-hidden="true" />
              Pendidikan
            </CardTitle>
            <CardDescription>
              Pemetaan jenjang/program pendidikan (Required: {eduCounts.required} ·
              Recommended: {eduCounts.recommended}).
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isSaving}
            onClick={openAddEducation}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah pendidikan
          </Button>
        </CardHeader>
        <CardContent>
          {educationRows.length === 0 ? (
            <EmptyState
              title="Belum ada persyaratan pendidikan"
              description="Tambahkan pemetaan program pendidikan formal, relevan, atau alternatif beserta sumbernya."
              actionLabel="Tambah pendidikan"
              onAction={openAddEducation}
            />
          ) : (
            <ResponsiveDataTable
              data={educationRows}
              columns={educationColumns}
              getRowKey={(row) => row.rowKey}
              caption="Daftar persyaratan pendidikan profesi"
            />
          )}
        </CardContent>
      </Card>

      {/* Bagian 2: Skill target */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Layers className="h-4 w-4 text-teal-strong" aria-hidden="true" />
              Skill target
            </CardTitle>
            <CardDescription>
              Pemetaan skill, level target (API-OD-04), tipe kebutuhan, kepentingan,
              dan sumber (Required: {skillCounts.required} · Recommended:{' '}
              {skillCounts.recommended}).
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isSaving}
            onClick={openAddSkill}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah skill
          </Button>
        </CardHeader>
        <CardContent>
          {skillRows.length === 0 ? (
            <EmptyState
              title="Belum ada skill target"
              description="Tambahkan skill target beserta level yang diharapkan, tipe Required/Recommended, kepentingan, dan sumber."
              actionLabel="Tambah skill"
              onAction={openAddSkill}
            />
          ) : (
            <ResponsiveDataTable
              data={skillRows}
              columns={skillColumns}
              getRowKey={(row) => row.rowKey}
              caption="Daftar skill target profesi"
            />
          )}
        </CardContent>
      </Card>

      {/* Bagian 3: Pengalaman dan portofolio */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Briefcase className="h-4 w-4 text-teal-strong" aria-hidden="true" />
              Pengalaman dan portofolio
            </CardTitle>
            <CardDescription>
              Pengalaman praktik lapangan, proyek, atau portofolio relevan
              pendukung peran (Required: {expCounts.required} · Recommended:{' '}
              {expCounts.recommended}).
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isSaving}
            onClick={openAddExperience}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah pengalaman
          </Button>
        </CardHeader>
        <CardContent>
          {experienceRows.length === 0 ? (
            <EmptyState
              title="Belum ada persyaratan pengalaman dan portofolio"
              description="Tambahkan keterangan pengalaman praktik atau portofolio pendukung beserta tipe dan sumbernya."
              actionLabel="Tambah pengalaman"
              onAction={openAddExperience}
            />
          ) : (
            <ResponsiveDataTable
              data={experienceRows}
              columns={experienceColumns}
              getRowKey={(row) => row.rowKey}
              caption="Daftar persyaratan pengalaman dan portofolio profesi"
            />
          )}
        </CardContent>
      </Card>

      {/* Dialog: Tambah / Edit Pendidikan */}
      <Dialog
        open={eduDialogOpen}
        onOpenChange={setEduDialogOpen}
        title={
          eduDraft.rowKey
            ? 'Edit Persyaratan Pendidikan'
            : 'Tambah Persyaratan Pendidikan'
        }
        description="Tentukan jalur pendidikan, tipe Required/Recommended, dan sumber referensi."
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setEduDialogOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              form="edu-req-form"
              variant="primary"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Terapkan ke Daftar
            </Button>
          </>
        }
      >
        <form
          id="edu-req-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            handleSaveEducationDraft()
          }}
          className="space-y-4"
        >
          {educationSelectOptions.length > 0 && (
            <FormField
              id="edu-catalog-select"
              label="Pilih dari Master Pendidikan"
              optional
            >
              <Select
                id="edu-catalog-select"
                value={eduDraft.education_program_id}
                onValueChange={(val) => {
                  const chosen = educationCatalog.find(
                    (c) => String(c.id) === val,
                  )
                  setEduErrors((p) => ({ ...p, program_name: '' }))
                  setEduDraft((prev) => ({
                    ...prev,
                    education_program_id: val,
                    program_name: chosen?.program_name ?? prev.program_name,
                    education_level: chosen?.level ?? prev.education_level,
                  }))
                }}
                options={educationSelectOptions}
                placeholder="Pilih program pendidikan dari master..."
              />
            </FormField>
          )}

          <FormField
            id="edu-program-name"
            label="Jenjang / Nama Program"
            required
            error={eduErrors.program_name}
          >
            <Input
              id="edu-program-name"
              value={eduDraft.program_name}
              onChange={(e) => {
                setEduErrors((p) => ({ ...p, program_name: '' }))
                setEduDraft((p) => ({ ...p, program_name: e.target.value }))
              }}
              placeholder="Contoh: D3 / S1 bidang terkait"
              error={Boolean(eduErrors.program_name)}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="edu-relationship"
              label="Relasi Jalur Pendidikan"
              required
            >
              <Select
                id="edu-relationship"
                value={eduDraft.relationship_type}
                onValueChange={(val) =>
                  setEduDraft((p) => ({
                    ...p,
                    relationship_type: val as EducationRelationshipType,
                  }))
                }
                options={EDUCATION_RELATIONSHIP_OPTIONS}
              />
            </FormField>

            <FormField id="edu-type" label="Tipe Persyaratan" required>
              <Select
                id="edu-type"
                value={eduDraft.requirement_type}
                onValueChange={(val) =>
                  setEduDraft((p) => ({
                    ...p,
                    requirement_type: val as RequirementKind,
                  }))
                }
                options={REQUIREMENT_TYPE_OPTIONS}
              />
            </FormField>
          </div>

          <FormField
            id="edu-source-name"
            label="Sumber Referensi"
            required
            error={eduErrors.source_name}
          >
            <Input
              id="edu-source-name"
              value={eduDraft.source_name}
              onChange={(e) => {
                setEduErrors((p) => ({ ...p, source_name: '' }))
                setEduDraft((p) => ({ ...p, source_name: e.target.value }))
              }}
              placeholder="Contoh: Standar Kompetensi Nasional"
              error={Boolean(eduErrors.source_name)}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="edu-source-url"
              label="URL Sumber"
              optional
              error={eduErrors.source_url}
            >
              <Input
                id="edu-source-url"
                type="url"
                value={eduDraft.source_url}
                onChange={(e) => {
                  setEduErrors((p) => ({ ...p, source_url: '' }))
                  setEduDraft((p) => ({ ...p, source_url: e.target.value }))
                }}
                placeholder="https://..."
                error={Boolean(eduErrors.source_url)}
              />
            </FormField>

            <FormField id="edu-rationale" label="Keterangan Singkat" optional>
              <Input
                id="edu-rationale"
                value={eduDraft.rationale}
                onChange={(e) =>
                  setEduDraft((p) => ({ ...p, rationale: e.target.value }))
                }
                placeholder="Alasan pemetaan pendidikan"
              />
            </FormField>
          </div>
        </form>
      </Dialog>

      {/* Dialog: Tambah / Edit Skill Target */}
      <Dialog
        open={skillDialogOpen}
        onOpenChange={setSkillDialogOpen}
        title={skillDraft.rowKey ? 'Edit Skill Target' : 'Tambah Skill Target'}
        description="Tetapkan skill, level target (API-OD-04), tipe Required/Recommended, kepentingan, dan sumber."
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setSkillDialogOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" form="skill-req-form" variant="primary">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Terapkan ke Daftar
            </Button>
          </>
        }
      >
        <form
          id="skill-req-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            handleSaveSkillDraft()
          }}
          className="space-y-4"
        >
          {skillSelectOptions.length > 0 && (
            <FormField
              id="skill-catalog-select"
              label="Pilih dari Master Skill"
              optional
            >
              <Select
                id="skill-catalog-select"
                value={skillDraft.skill_id}
                onValueChange={(val) => {
                  const chosen = skillCatalog.find((s) => String(s.id) === val)
                  setSkillErrors((p) => ({ ...p, skill_name: '' }))
                  setSkillDraft((prev) => ({
                    ...prev,
                    skill_id: val,
                    skill_name: chosen?.name ?? prev.skill_name,
                  }))
                }}
                options={skillSelectOptions}
                placeholder="Pilih skill dari master..."
              />
            </FormField>
          )}

          <FormField
            id="req-skill-name"
            label="Nama Skill Target"
            required
            error={skillErrors.skill_name}
          >
            <Input
              id="req-skill-name"
              value={skillDraft.skill_name}
              onChange={(e) => {
                setSkillErrors((p) => ({ ...p, skill_name: '' }))
                setSkillDraft((p) => ({ ...p, skill_name: e.target.value }))
              }}
              placeholder="Contoh: Analisis Data SQL"
              error={Boolean(skillErrors.skill_name)}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="req-skill-level"
              label="Level Target"
              helperText="Mengikuti config API-OD-04; Unknown terpisah dari Level 0."
            >
              <Select
                id="req-skill-level"
                value={skillDraft.target_level}
                onValueChange={(val) =>
                  setSkillDraft((p) => ({ ...p, target_level: val }))
                }
                options={TARGET_LEVEL_OPTIONS}
              />
            </FormField>

            <FormField id="req-skill-type" label="Tipe Persyaratan" required>
              <Select
                id="req-skill-type"
                value={skillDraft.requirement_type}
                onValueChange={(val) =>
                  setSkillDraft((p) => ({
                    ...p,
                    requirement_type: val as RequirementKind,
                  }))
                }
                options={REQUIREMENT_TYPE_OPTIONS}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="req-skill-priority" label="Kepentingan" optional>
              <Input
                id="req-skill-priority"
                value={skillDraft.priority}
                onChange={(e) =>
                  setSkillDraft((p) => ({ ...p, priority: e.target.value }))
                }
                placeholder="Contoh: Tinggi / Sedang"
              />
            </FormField>

            <FormField
              id="req-skill-source"
              label="Sumber Referensi"
              required
              error={skillErrors.source_name}
            >
              <Input
                id="req-skill-source"
                value={skillDraft.source_name}
                onChange={(e) => {
                  setSkillErrors((p) => ({ ...p, source_name: '' }))
                  setSkillDraft((p) => ({ ...p, source_name: e.target.value }))
                }}
                placeholder="Contoh: SKKNI / Dokumen Kurikulum"
                error={Boolean(skillErrors.source_name)}
              />
            </FormField>
          </div>

          <FormField
            id="req-skill-source-url"
            label="URL Sumber"
            optional
            error={skillErrors.source_url}
          >
            <Input
              id="req-skill-source-url"
              type="url"
              value={skillDraft.source_url}
              onChange={(e) => {
                setSkillErrors((p) => ({ ...p, source_url: '' }))
                setSkillDraft((p) => ({ ...p, source_url: e.target.value }))
              }}
              placeholder="https://..."
              error={Boolean(skillErrors.source_url)}
            />
          </FormField>
        </form>
      </Dialog>

      {/* Dialog: Tambah / Edit Pengalaman dan Portofolio */}
      <Dialog
        open={expDialogOpen}
        onOpenChange={setExpDialogOpen}
        title={
          expDraft.rowKey
            ? 'Edit Pengalaman & Portofolio'
            : 'Tambah Pengalaman & Portofolio'
        }
        description="Cantumkan pengalaman praktik lapangan atau portofolio pendukung beserta tipe dan sumbernya."
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setExpDialogOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" form="exp-req-form" variant="primary">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Terapkan ke Daftar
            </Button>
          </>
        }
      >
        <form
          id="exp-req-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            handleSaveExperienceDraft()
          }}
          className="space-y-4"
        >
          <FormField
            id="req-exp-description"
            label="Keterangan Pengalaman / Portofolio"
            required
            error={expErrors.description}
          >
            <Textarea
              id="req-exp-description"
              rows={3}
              value={expDraft.description}
              onChange={(e) => {
                setExpErrors((p) => ({ ...p, description: '' }))
                setExpDraft((p) => ({ ...p, description: e.target.value }))
              }}
              placeholder="Contoh: Pengalaman proyek terapan atau praktik lapangan terkait peran."
              error={Boolean(expErrors.description)}
            />
          </FormField>

          <FormField id="req-exp-type" label="Tipe Persyaratan" required>
            <Select
              id="req-exp-type"
              value={expDraft.requirement_type}
              onValueChange={(val) =>
                setExpDraft((p) => ({
                  ...p,
                  requirement_type: val as RequirementKind,
                }))
              }
              options={REQUIREMENT_TYPE_OPTIONS}
            />
          </FormField>

          <FormField
            id="req-exp-source"
            label="Sumber Referensi"
            required
            error={expErrors.source_name}
          >
            <Input
              id="req-exp-source"
              value={expDraft.source_name}
              onChange={(e) => {
                setExpErrors((p) => ({ ...p, source_name: '' }))
                setExpDraft((p) => ({ ...p, source_name: e.target.value }))
              }}
              placeholder="Contoh: Pedoman Praktik Profesi"
              error={Boolean(expErrors.source_name)}
            />
          </FormField>

          <FormField
            id="req-exp-source-url"
            label="URL Sumber"
            optional
            error={expErrors.source_url}
          >
            <Input
              id="req-exp-source-url"
              type="url"
              value={expDraft.source_url}
              onChange={(e) => {
                setExpErrors((p) => ({ ...p, source_url: '' }))
                setExpDraft((p) => ({ ...p, source_url: e.target.value }))
              }}
              placeholder="https://..."
              error={Boolean(expErrors.source_url)}
            />
          </FormField>
        </form>
      </Dialog>

      {/* Confirm Delete Row Dialog */}
      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title="Hapus Baris Persyaratan?"
        description={
          deleteTarget
            ? `Baris "${deleteTarget.label}" akan dihapus dari rancangan persyaratan. Tekan Simpan pada halaman utama agar perubahan tersimpan permanen ke server.`
            : ''
        }
        confirmLabel="Ya, Hapus Baris"
        cancelLabel="Batal"
        tone="danger"
        onConfirm={handleConfirmDeleteRow}
      />
    </motion.div>
  )
}

import { Info, Plus } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ApiClientError,
  API_ENDPOINTS,
  apiClient,
  normalizeUnknownError,
  publicApi,
  userApi,
} from '@/api'
import { useAuth } from '@/app/useAuth'
import { useToast } from '@/app/useToast'
import {
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  ErrorState,
  FormField,
  Input,
  LoadingState,
  NoticeBanner,
  ResponsiveDataTable,
  Select,
  StatusLabel,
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
  CategoryDto,
  SkillClaimSource,
  SkillDto,
  UserExperienceDto,
  UserProfileDto,
  UserSkillDto,
} from '@/types'

const EDUCATION_OPTIONS = [
  { value: 'SMA/SMK', label: 'SMA / SMK' },
  { value: 'D3', label: 'Diploma (D3)' },
  { value: 'S1', label: 'Sarjana (S1 / D4)' },
  { value: 'S2', label: 'Magister (S2)' },
  { value: 'Lainnya', label: 'Lainnya / Sedang menempuh' },
]

const EXPERIENCE_TYPES = [
  { value: 'kerja', label: 'Pengalaman Kerja' },
  { value: 'magang', label: 'Magang / Praktik Kerja' },
  { value: 'proyek', label: 'Proyek / Portofolio' },
  { value: 'organisasi', label: 'Organisasi / Relawan' },
]

const WORK_PREFERENCE_SUGGESTIONS = [
  'Analisis data dan pemecahan masalah',
  'Kolaborasi tim lintas bidang',
  'Pelayanan dan interaksi langsung',
  'Pengembangan sistem dan teknologi',
  'Lingkungan terstruktur dan operasional',
  'Riset dan dokumentasi',
]

function formatClaimSource(source: SkillClaimSource): {
  label: string
  tone: 'neutral' | 'blue' | 'success'
} {
  switch (source) {
    case 'verified':
      return { label: 'Terverifikasi (non-klaim)', tone: 'success' }
    case 'assessed':
      return { label: 'Hasil asesmen', tone: 'blue' }
    case 'self_reported':
    default:
      return { label: 'Klaim pribadi (self_reported)', tone: 'neutral' }
  }
}

export function MyProfilePage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()

  const [reloadNonce, setReloadNonce] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<ApiClientError | null>(null)

  const [serverProfile, setServerProfile] = useState<UserProfileDto | null>(null)
  const [skills, setSkills] = useState<UserSkillDto[]>([])
  const [experiences, setExperiences] = useState<UserExperienceDto[]>([])
  const [masterSkills, setMasterSkills] = useState<SkillDto[]>([])
  const [categories, setCategories] = useState<CategoryDto[]>([])

  // Editable profile fields (cards 1, 2, 5)
  const [displayName, setDisplayName] = useState('')
  const [ageRange, setAgeRange] = useState('')
  const [locationText, setLocationText] = useState('')
  const [educationStatus, setEducationStatus] = useState('')
  const [fieldOfStudy, setFieldOfStudy] = useState('')
  const [interests, setInterests] = useState<string[]>([])
  const [workPreferences, setWorkPreferences] = useState<string[]>([])
  const [editingCard, setEditingCard] = useState<string | null>(null)
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [saveErrors, setSaveErrors] = useState<string[]>([])

  // Add skill form (POST /api/me/skills only; PUT/DELETE is PROPOSED)
  const [newSkillId, setNewSkillId] = useState('')
  const [newSkillLevel, setNewSkillLevel] = useState('unknown')
  const [isAddingSkill, setIsAddingSkill] = useState(false)
  const [skillError, setSkillError] = useState<string | null>(null)

  // Add experience form (POST /api/me/experiences only; PUT/DELETE is PROPOSED)
  const [expType, setExpType] = useState('proyek')
  const [expTitle, setExpTitle] = useState('')
  const [expOrg, setExpOrg] = useState('')
  const [expDesc, setExpDesc] = useState('')
  const [isAddingExp, setIsAddingExp] = useState(false)
  const [expError, setExpError] = useState<string | null>(null)

  const applyProfileSnapshot = (profile: UserProfileDto | null) => {
    setDisplayName(profile?.display_name ?? user?.display_name ?? '')
    setAgeRange(profile?.age_range ?? '')
    setLocationText(profile?.location ?? '')
    setEducationStatus(profile?.education_status ?? '')
    setFieldOfStudy(profile?.field_of_study ?? '')
    setInterests(profile?.interests ?? [])
    setWorkPreferences(profile?.work_preferences ?? [])
  }

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      try {
        const [profileRes, skillsRes, expRes, masterRes, catRes] =
          await Promise.allSettled([
            userApi.getProfile(controller.signal),
            userApi.getSkills(controller.signal),
            userApi.getExperiences(controller.signal),
            apiClient.get<SkillDto[]>(API_ENDPOINTS.SUPPORTING.SKILLS, {
              signal: controller.signal,
            }),
            publicApi.getCategories(undefined, controller.signal),
          ])

        if (controller.signal.aborted) {
          return
        }

        if (profileRes.status === 'fulfilled') {
          const prof = profileRes.value.data
          setServerProfile(prof)
          applyProfileSnapshot(prof)
        } else {
          const err = normalizeUnknownError(profileRes.reason)
          if (err.status === 404) {
            setServerProfile(null)
            applyProfileSnapshot(null)
          } else {
            setLoadError(err)
          }
        }

        if (skillsRes.status === 'fulfilled') {
          // Enforce unique skill_id client-side safeguard
          const deduped: UserSkillDto[] = []
          const seen = new Set<string>()
          for (const s of skillsRes.value.data) {
            const key = String(s.skill_id)
            if (!seen.has(key)) {
              seen.add(key)
              deduped.push(s)
            }
          }
          setSkills(deduped)
        }

        if (expRes.status === 'fulfilled') {
          setExperiences(expRes.value.data)
        }

        if (masterRes.status === 'fulfilled') {
          setMasterSkills(
            masterRes.value.data.filter(
              (item) =>
                !item.publication_status || item.publication_status === 'Published',
            ),
          )
        }

        if (catRes.status === 'fulfilled') {
          setCategories(
            catRes.value.data.filter((item) => item.publication_status === 'Published'),
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    })()

    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadNonce])

  const handleRetry = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadNonce((n) => n + 1)
  }

  const availableSkillOptions = useMemo(() => {
    const ownedIds = new Set(skills.map((s) => String(s.skill_id)))
    return masterSkills
      .filter((s) => !ownedIds.has(String(s.id)))
      .map((s) => ({
        value: String(s.id),
        label: s.name,
      }))
  }, [masterSkills, skills])

  const skillNameMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const s of masterSkills) {
      map.set(String(s.id), s.name)
    }
    return map
  }, [masterSkills])

  const toggleInterest = (label: string) => {
    setInterests((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
    )
  }

  const toggleWorkPref = (label: string) => {
    setWorkPreferences((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
    )
  }

  const handleSaveProfile = async () => {
    setSaveErrors([])
    if (!displayName.trim()) {
      setSaveErrors(['Nama tampilan wajib diisi sebelum menyimpan profil.'])
      return
    }
    setIsSavingProfile(true)
    try {
      const updated = await userApi.updateProfile({
        display_name: displayName.trim(),
        age_range: ageRange.trim() || null,
        location: locationText.trim() || null,
        education_status: educationStatus || null,
        field_of_study: fieldOfStudy.trim() || null,
        interests,
        work_preferences: workPreferences,
      })
      setServerProfile(updated.data)
      applyProfileSnapshot(updated.data)
      setEditingCard(null)
      showToast({
        variant: 'success',
        title: 'Profil berhasil diperbarui',
        description:
          'Data ini siap menjadi nilai awal matching baru tanpa mengubah riwayat analisis lama.',
      })
    } catch (error) {
      const normalized = normalizeUnknownError(error)
      setSaveErrors([normalized.message])
      showToast({
        variant: 'error',
        title: 'Gagal menyimpan profil',
        description: normalized.message,
      })
    } finally {
      setIsSavingProfile(false)
    }
  }

  const handleResetChanges = () => {
    applyProfileSnapshot(serverProfile)
    setSaveErrors([])
    setEditingCard(null)
  }

  const handleAddSkill = async () => {
    setSkillError(null)
    if (!newSkillId) {
      setSkillError('Pilih skill terlebih dahulu.')
      return
    }
    if (skills.some((s) => String(s.skill_id) === newSkillId)) {
      setSkillError('Setiap skill hanya boleh muncul satu kali di profil.')
      return
    }
    const parsedLevel =
      newSkillLevel === 'unknown' || newSkillLevel === ''
        ? null
        : Number.parseInt(newSkillLevel, 10)
    const numericId = Number(newSkillId)
    const payloadSkillId = Number.isNaN(numericId) ? newSkillId : numericId

    setIsAddingSkill(true)
    try {
      const res = await userApi.addSkill({
        skill_id: payloadSkillId,
        level: Number.isNaN(parsedLevel as number) ? null : parsedLevel,
        source: 'self_reported',
      })
      setSkills((prev) => [...prev, res.data])
      setNewSkillId('')
      setNewSkillLevel('unknown')
      showToast({
        variant: 'success',
        title: 'Skill ditambahkan ke profil',
        description:
          parsedLevel === null
            ? 'Tersimpan dengan level Belum Ada Informasi (Unknown).'
            : `Tersimpan pada ${formatSkillLevelLabel(parsedLevel)}.`,
      })
    } catch (error) {
      const normalized = normalizeUnknownError(error)
      setSkillError(normalized.message)
    } finally {
      setIsAddingSkill(false)
    }
  }

  const handleAddExperience = async () => {
    setExpError(null)
    if (!expTitle.trim()) {
      setExpError('Judul pengalaman wajib diisi.')
      return
    }
    setIsAddingExp(true)
    try {
      const res = await userApi.createExperience({
        experience_type: expType,
        title: expTitle.trim(),
        organization: expOrg.trim() || null,
        description: expDesc.trim() || null,
      })
      setExperiences((prev) => [...prev, res.data])
      setExpTitle('')
      setExpOrg('')
      setExpDesc('')
      showToast({
        variant: 'success',
        title: 'Pengalaman ditambahkan',
        description: 'Pengalaman baru tersimpan di profilmu.',
      })
    } catch (error) {
      const normalized = normalizeUnknownError(error)
      setExpError(normalized.message)
    } finally {
      setIsAddingExp(false)
    }
  }

  const skillColumns: DataColumn<UserSkillDto>[] = [
    {
      key: 'skill',
      header: 'SKILL',
      cell: (row) => (
        <span className="font-medium text-navy">
          {row.skill_name ?? skillNameMap.get(String(row.skill_id)) ?? `Skill #${row.skill_id}`}
        </span>
      ),
    },
    {
      key: 'level',
      header: 'LEVEL',
      cell: (row) => (
        <span className="text-sm text-text">
          {row.level === null
            ? 'Belum Ada Informasi (Unknown)'
            : formatSkillLevelLabel(row.level)}
        </span>
      ),
    },
    {
      key: 'source',
      header: 'SUMBER KLAIM',
      cell: (row) => {
        const claim = formatClaimSource(row.source)
        return <Badge tone={claim.tone}>{claim.label}</Badge>
      },
    },
    {
      key: 'status',
      header: 'STATUS',
      cell: (row) => {
        if (row.level === null) {
          return <StatusLabel status="Belum Ada Informasi" />
        }
        if (row.level === 0) {
          return <StatusLabel status="Belum Dimiliki" />
        }
        return <Badge tone="teal">Terisi</Badge>
      },
    },
  ]

  if (isLoading) {
    return (
      <LoadingState
        title="Memuat profil saya..."
        description="Mengambil data profil, skill, dan pengalaman tersimpan."
      />
    )
  }

  if (loadError) {
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: 'Ringkasan', to: ROUTES.APP_HOME },
            { label: 'Profil Saya' },
          ]}
        />
        <ErrorState
          title="Profil belum dapat dimuat"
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
          { label: 'Ringkasan', to: ROUTES.APP_HOME },
          { label: 'Profil Saya' },
        ]}
      />

      <header className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          Profil saya
        </h1>
        <p className="text-sm text-text-muted sm:text-base">
          Data ini dipakai untuk mengisi form matching secara otomatis. Tidak ada
          data sensitif atau sertifikasi yang diminta.
        </p>
      </header>

      <ValidationSummary errors={saveErrors} />

      {/* 1. Informasi dasar */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle>Informasi dasar</CardTitle>
          <Button
            type="button"
            variant="link"
            size="sm"
            aria-label="Ubah informasi dasar"
            onClick={() =>
              setEditingCard((prev) => (prev === 'basic' ? null : 'basic'))
            }
          >
            {editingCard === 'basic' ? 'Selesai ubah' : 'Ubah'}
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <FormField id="profile-display-name" label="Nama tampilan" required>
            <Input
              id="profile-display-name"
              value={displayName}
              disabled={editingCard !== 'basic' && Boolean(serverProfile)}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Nama panggilan atau tampilan"
            />
          </FormField>

          <FormField id="profile-email" label="Email akun">
            <Input
              id="profile-email"
              value={user?.email ?? '—'}
              disabled
              readOnly
            />
          </FormField>

          <FormField id="profile-age-range" label="Rentang usia" optional>
            <Input
              id="profile-age-range"
              value={ageRange}
              disabled={editingCard !== 'basic' && Boolean(serverProfile)}
              onChange={(e) => setAgeRange(e.target.value)}
              placeholder="Contoh: 20–24 tahun"
            />
          </FormField>

          <FormField id="profile-location" label="Wilayah" optional>
            <Input
              id="profile-location"
              value={locationText}
              disabled={editingCard !== 'basic' && Boolean(serverProfile)}
              onChange={(e) => setLocationText(e.target.value)}
              placeholder="Kota / Provinsi (opsional)"
            />
          </FormField>
        </CardContent>
      </Card>

      {/* 2. Pendidikan */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle>Pendidikan</CardTitle>
          <Button
            type="button"
            variant="link"
            size="sm"
            aria-label="Ubah pendidikan"
            onClick={() =>
              setEditingCard((prev) => (prev === 'edu' ? null : 'edu'))
            }
          >
            {editingCard === 'edu' ? 'Selesai ubah' : 'Ubah'}
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <FormField
            id="profile-education-status"
            label="Pendidikan terakhir atau status"
            optional
          >
            <Select
              id="profile-education-status"
              options={EDUCATION_OPTIONS}
              placeholder="Pilih jenjang atau status"
              value={educationStatus}
              disabled={editingCard !== 'edu' && Boolean(serverProfile)}
              onValueChange={setEducationStatus}
            />
          </FormField>

          <FormField id="profile-field-study" label="Jurusan atau bidang" optional>
            <Input
              id="profile-field-study"
              value={fieldOfStudy}
              disabled={editingCard !== 'edu' && Boolean(serverProfile)}
              onChange={(e) => setFieldOfStudy(e.target.value)}
              placeholder="Contoh: Teknik Informatika"
            />
          </FormField>
        </CardContent>
      </Card>

      {/* 3. Skill dan level */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle>Skill dan level</CardTitle>
          <Button
            type="button"
            variant="link"
            size="sm"
            aria-label="Ubah skill dan level"
            onClick={() =>
              setEditingCard((prev) => (prev === 'skills' ? null : 'skills'))
            }
          >
            {editingCard === 'skills' ? 'Tutup form tambah' : 'Ubah'}
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <ResponsiveDataTable
            data={skills}
            columns={skillColumns}
            getRowKey={(row) => String(row.skill_id)}
            caption="Daftar skill pribadi beserta level dan sumber klaim"
            emptyMessage="Belum ada skill tercatat. Tambahkan skill melalui tombol Ubah."
          />

          <p className="text-xs leading-relaxed text-text-muted">
            Setiap skill hanya muncul satu kali. Level kosong berarti Belum Ada
            Informasi, bukan nol. Sumber klaim pribadi terpisah dari hasil asesmen
            atau verifikasi. Pembaruan/penghapusan satuan item skill berstatus
            PROPOSED.
          </p>

          {editingCard === 'skills' && (
            <div className="space-y-3 rounded-lg border border-border bg-surface-muted/40 p-4">
              <p className="text-sm font-medium text-navy">
                Tambah skill baru (POST /api/me/skills)
              </p>
              <div className="grid gap-3 md:grid-cols-3">
                <FormField id="new-skill-select" label="Pilih skill">
                  <Select
                    id="new-skill-select"
                    options={availableSkillOptions}
                    placeholder="Pilih skill..."
                    value={newSkillId}
                    onValueChange={setNewSkillId}
                  />
                </FormField>

                <FormField id="new-skill-level" label="Level saat ini">
                  <Select
                    id="new-skill-level"
                    value={newSkillLevel}
                    placeholder="Pilih level (Belum Ada Informasi)"
                    options={[
                      { value: 'unknown', label: 'Belum Ada Informasi (Unknown)' },
                      ...CONFIGURED_SKILL_LEVELS.map((opt) => ({
                        value: String(opt.value),
                        label: opt.label,
                      })),
                    ]}
                    onValueChange={setNewSkillLevel}
                  />
                </FormField>

                <div className="flex items-end">
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    isLoading={isAddingSkill}
                    loadingText="Menambahkan..."
                    disabled={isAddingSkill}
                    onClick={() => {
                      void handleAddSkill()
                    }}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Tambah Skill</span>
                  </Button>
                </div>
              </div>
              {skillError && (
                <p role="alert" className="text-xs font-medium text-danger">
                  {skillError}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. Pengalaman */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle>Pengalaman</CardTitle>
          <Button
            type="button"
            variant="link"
            size="sm"
            aria-label="Ubah pengalaman"
            onClick={() =>
              setEditingCard((prev) => (prev === 'exp' ? null : 'exp'))
            }
          >
            {editingCard === 'exp' ? 'Tutup form tambah' : 'Ubah'}
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {experiences.length === 0 ? (
            <p className="text-sm text-text-muted">
              Belum ada pengalaman tercatat. Klik Ubah untuk menambah pengalaman.
            </p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {experiences.map((exp, idx) => (
                <li
                  key={String(exp.id ?? `exp-${idx}`)}
                  className="space-y-1 px-4 py-3 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-navy">{exp.title}</span>
                    <Badge tone="neutral">{exp.experience_type}</Badge>
                  </div>
                  {exp.organization && (
                    <p className="text-xs font-medium text-teal-strong">
                      {exp.organization}
                    </p>
                  )}
                  {exp.description && (
                    <p className="text-xs text-text-muted">{exp.description}</p>
                  )}
                </li>
              ))}
            </ul>
          )}

          {editingCard === 'exp' && (
            <div className="space-y-3 rounded-lg border border-border bg-surface-muted/40 p-4">
              <p className="text-sm font-medium text-navy">
                Tambah pengalaman baru (POST /api/me/experiences)
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField id="new-exp-type" label="Jenis pengalaman">
                  <Select
                    id="new-exp-type"
                    options={EXPERIENCE_TYPES}
                    value={expType}
                    onValueChange={setExpType}
                  />
                </FormField>
                <FormField id="new-exp-title" label="Judul atau peran" required>
                  <Input
                    id="new-exp-title"
                    value={expTitle}
                    onChange={(e) => setExpTitle(e.target.value)}
                    placeholder="Contoh: Magang Data Analyst"
                  />
                </FormField>
              </div>
              <FormField id="new-exp-org" label="Organisasi atau konteks" optional>
                <Input
                  id="new-exp-org"
                  value={expOrg}
                  onChange={(e) => setExpOrg(e.target.value)}
                  placeholder="Contoh: PT Contoh / Proyek Kampus"
                />
              </FormField>
              <FormField id="new-exp-desc" label="Deskripsi singkat" optional>
                <Textarea
                  id="new-exp-desc"
                  rows={2}
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="Ringkasan aktivitas atau tanggung jawab"
                />
              </FormField>
              {expError && (
                <p role="alert" className="text-xs font-medium text-danger">
                  {expError}
                </p>
              )}
              <Button
                type="button"
                variant="secondary"
                size="sm"
                isLoading={isAddingExp}
                loadingText="Menambahkan..."
                disabled={isAddingExp}
                onClick={() => {
                  void handleAddExperience()
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Tambah Pengalaman</span>
              </Button>
            </div>
          )}

          <p className="text-xs text-text-muted">
            Edit atau hapus satuan pengalaman masih berstatus PROPOSED pada kontrak
            backend.
          </p>
        </CardContent>
      </Card>

      {/* 5. Minat dan preferensi kerja */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle>Minat dan preferensi kerja</CardTitle>
          <Button
            type="button"
            variant="link"
            size="sm"
            aria-label="Ubah minat dan preferensi kerja"
            onClick={() =>
              setEditingCard((prev) => (prev === 'prefs' ? null : 'prefs'))
            }
          >
            {editingCard === 'prefs' ? 'Selesai ubah' : 'Ubah'}
          </Button>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <p className="text-sm font-medium text-navy">Minat bidang</p>
            {categories.length > 0 ? (
              <div className="space-y-2">
                {categories.map((cat) => (
                  <Checkbox
                    key={String(cat.id)}
                    label={cat.name}
                    checked={interests.includes(cat.name)}
                    disabled={editingCard !== 'prefs' && Boolean(serverProfile)}
                    onCheckedChange={() => toggleInterest(cat.name)}
                  />
                ))}
              </div>
            ) : interests.length === 0 ? (
              <p className="text-sm text-text-muted">Belum ada minat dipilih.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {interests.map((item) => (
                  <Badge key={item} tone="neutral">
                    {item}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-navy">Preferensi kerja</p>
            <div className="space-y-2">
              {WORK_PREFERENCE_SUGGESTIONS.map((pref) => (
                <Checkbox
                  key={pref}
                  label={pref}
                  checked={workPreferences.includes(pref)}
                  disabled={editingCard !== 'prefs' && Boolean(serverProfile)}
                  onCheckedChange={() => toggleWorkPref(pref)}
                />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 6. Pengaturan akun (TBD) */}
      <Card>
        <CardHeader>
          <CardTitle>Pengaturan akun</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-text-muted">
            Kebijakan penghapusan data: [PLACEHOLDER — menunggu keputusan resmi
            Project Lead (DS-OD-08)].
          </p>
          <NoticeBanner
            tone="info"
            title="Fitur ubah password & hapus akun berstatus TBD"
            description="Endpoint resmi untuk pembaruan password dan penghapusan akun belum tersedia dalam kontrak DOC-04."
          />
          <div className="flex flex-wrap gap-3">
            <Button type="button" variant="secondary" size="sm" disabled>
              Ubah password (TBD)
            </Button>
            <Button type="button" variant="ghost" size="sm" disabled>
              Hapus akun (TBD)
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
        <Button
          type="button"
          variant="primary"
          className="w-full sm:w-auto"
          isLoading={isSavingProfile}
          loadingText="Menyimpan profil..."
          disabled={isSavingProfile}
          onClick={() => {
            void handleSaveProfile()
          }}
        >
          Simpan
        </Button>

        <Button
          type="button"
          variant="secondary"
          className="w-full sm:w-auto"
          disabled={isSavingProfile}
          onClick={handleResetChanges}
        >
          Batal
        </Button>

        <Link
          to={ROUTES.APP_MATCHING}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-strong hover:underline sm:ml-auto"
        >
          <Info className="h-4 w-4" aria-hidden="true" />
          <span>Buka Form Matching (U07)</span>
        </Link>
      </div>
    </motion.div>
  )
}

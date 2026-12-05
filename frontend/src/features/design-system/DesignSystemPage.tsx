import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/app/useAuth'
import { useToast } from '@/app/useToast'
import {
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  ForbiddenState,
  FormField,
  Input,
  LoadingState,
  NotFoundState,
  NoticeBanner,
  Pagination,
  RadioGroup,
  ResponsiveDataTable,
  SearchInput,
  Select,
  StatusLabel,
  Stepper,
  Tabs,
  Textarea,
  ValidationSummary,
  type DataColumn,
} from '@/components/ui'
import { ADMIN_NAV_GROUPS, PUBLIC_NAV_ITEMS, USER_NAV_ITEMS } from '@/config/navigation'
import { ROUTES } from '@/config/routes'
import {
  CONFIGURED_SKILL_LEVELS,
  UNKNOWN_SKILL_LEVEL_OPTION,
} from '@/config/skillLevels'
import { cn } from '@/lib/cn'

interface ColorTokenCard {
  name: string
  cssVar: string
  hex: string
  role: string
  contrastNote?: string
}

const COLOR_TOKENS: readonly ColorTokenCard[] = [
  { name: 'Navy', cssVar: '--cp-navy', hex: '#18324B', role: 'Identitas merek, heading, teks kuat' },
  { name: 'Teal', cssVar: '--cp-teal', hex: '#0F8B8D', role: 'Aksen merek, ikon, highlight aktif' },
  {
    name: 'Teal Strong',
    cssVar: '--cp-teal-strong',
    hex: '#0B7476',
    role: 'Tombol primer solid & focus ring 2px',
    contrastNote: 'AA teks putih (> 5.4:1)',
  },
  { name: 'Blue', cssVar: '--cp-blue', hex: '#3D78A8', role: 'Aksen sekunder informatif' },
  { name: 'Background', cssVar: '--cp-bg', hex: '#F7F9FA', role: 'Latar halaman utama' },
  { name: 'Surface', cssVar: '--cp-surface', hex: '#FFFFFF', role: 'Permukaan kartu, form, tabel' },
  { name: 'Text', cssVar: '--cp-text', hex: '#22313F', role: 'Teks isi utama' },
  { name: 'Border', cssVar: '--cp-border', hex: '#D8E1E7', role: 'Pembatas kartu & divider tipis' },
  {
    name: 'Border Strong',
    cssVar: '--cp-border-strong',
    hex: '#7B8A97',
    role: 'Batas kontrol input, select, checkbox',
    contrastNote: 'Non-text UI >= 3:1',
  },
  { name: 'Success', cssVar: '--cp-success', hex: '#1E7A4F', role: 'Terpenuhi / Sesuai / Published / Selesai' },
  { name: 'Warning', cssVar: '--cp-warning', hex: '#9A6200', role: 'Perlu Ditingkatkan / Belum Ada Informasi' },
  { name: 'Danger', cssVar: '--cp-danger', hex: '#B42318', role: 'Belum Terpenuhi / Belum Dimiliki / Error' },
] as const

interface SampleTableRow {
  id: string
  skill: string
  user_level: string
  target_level: string
  status: 'Sesuai' | 'Perlu Ditingkatkan' | 'Belum Dimiliki' | 'Belum Ada Informasi'
}

const SAMPLE_GAP_ROWS: readonly SampleTableRow[] = [
  {
    id: 'sample-1',
    skill: 'Analisis Data Tabular (Contoh)',
    user_level: 'Level 2 — Menengah',
    target_level: 'Level 2 — Menengah',
    status: 'Sesuai',
  },
  {
    id: 'sample-2',
    skill: 'Query SQL Dasar (Contoh)',
    user_level: 'Level 1 — Dasar',
    target_level: 'Level 3 — Terampil',
    status: 'Perlu Ditingkatkan',
  },
  {
    id: 'sample-3',
    skill: 'Visualisasi Laporan (Contoh)',
    user_level: 'Level 0 — Belum Dimiliki',
    target_level: 'Level 2 — Menengah',
    status: 'Belum Dimiliki',
  },
  {
    id: 'sample-4',
    skill: 'Statistika Deskriptif (Contoh)',
    user_level: 'Belum Ada Informasi (NULL)',
    target_level: 'Level 2 — Menengah',
    status: 'Belum Ada Informasi',
  },
] as const

const TABLE_COLUMNS: readonly DataColumn<SampleTableRow>[] = [
  {
    key: 'skill',
    header: 'Skill',
    cell: (row) => <span className="font-medium text-navy">{row.skill}</span>,
  },
  {
    key: 'user_level',
    header: 'Level Pengguna',
    cell: (row) => <span className="text-text-muted">{row.user_level}</span>,
  },
  {
    key: 'target_level',
    header: 'Target Profesi',
    cell: (row) => <span>{row.target_level}</span>,
  },
  {
    key: 'status',
    header: 'Status',
    cell: (row) => <StatusLabel status={row.status} />,
  },
]

export function DesignSystemPage() {
  const { user, setDevPreviewRole } = useAuth()
  const { showToast } = useToast()

  const [textInput, setTextInput] = useState('Rina Kusuma')
  const [selectValue, setSelectValue] = useState('unknown')
  const [checkboxValue, setCheckboxValue] = useState(true)
  const [radioValue, setRadioValue] = useState('explorasi')
  const [searchValue, setSearchValue] = useState('')
  const [textareaValue, setTextareaValue] = useState(
    'Tertarik memahami profesi berbasis analisis dan pemecahan masalah.',
  )
  const [selectedCardKey, setSelectedCardKey] = useState<'a' | 'b'>('a')
  const [currentPage, setCurrentPage] = useState(1)
  const [currentStep, setCurrentStep] = useState(1)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [showErrorBanner, setShowErrorBanner] = useState(true)

  const skillLevelOptions = [
    {
      value: 'unknown',
      label: UNKNOWN_SKILL_LEVEL_OPTION.label,
    },
    ...CONFIGURED_SKILL_LEVELS.map((item) => ({
      value: String(item.value),
      label: item.label,
    })),
  ]

  return (
    <div className="space-y-10">
      {/* Header / Identity */}
      <section className="rounded-xl border border-border bg-surface p-6 shadow-xs">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-2">
            <Badge tone="teal">P00 · Design System Board · Dev-Only</Badge>
            <h1 className="text-3xl font-bold text-navy">
              CareerPath Design System & Foundation Board
            </h1>
            <p className="max-w-3xl text-sm text-text-muted">
              Discover More Careers. Discover Your Potential. Build Your Future.
              — Arah visual minimal editorial SaaS menggunakan token CareerPath,
              Inter, Radix UI + Tailwind CSS, serta Motion terukur.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="neutral">Radius 8–12 px</Badge>
            <Badge tone="neutral">Grid max 1200 px</Badge>
            <Badge tone="blue">46 Frame Scope</Badge>
          </div>
        </div>

        {import.meta.env.DEV && setDevPreviewRole && (
          <div className="mt-5 rounded-lg border border-border bg-surface-muted/70 p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-navy">
                  [DEV ONLY] Simulasi Sesi UI untuk Verifikasi Guard & Layout
                </p>
                <p className="text-xs text-text-muted">
                  Sesi aktif saat ini:{' '}
                  <span className="font-semibold text-navy">
                    {user ? `${user.display_name} (${user.role})` : 'Guest (Belum Masuk)'}
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={user === null ? 'primary' : 'secondary'}
                  onClick={() => {
                    setDevPreviewRole('guest')
                    showToast({
                      variant: 'info',
                      title: 'Mode Pratinjau: Guest',
                      description: 'Token pratinjau di sessionStorage dibersihkan.',
                    })
                  }}
                >
                  Set Guest
                </Button>
                <Button
                  size="sm"
                  variant={user?.role === 'user' ? 'primary' : 'secondary'}
                  onClick={() => {
                    setDevPreviewRole('user')
                    showToast({
                      variant: 'success',
                      title: 'Mode Pratinjau: Registered User',
                      description: 'Sekarang Anda dapat memeriksa /app (UserLayout).',
                    })
                  }}
                >
                  Set User
                </Button>
                <Button
                  size="sm"
                  variant={user?.role === 'admin' ? 'primary' : 'secondary'}
                  onClick={() => {
                    setDevPreviewRole('admin')
                    showToast({
                      variant: 'success',
                      title: 'Mode Pratinjau: Admin',
                      description: 'Sekarang Anda dapat memeriksa /admin (AdminLayout).',
                    })
                  }}
                >
                  Set Admin
                </Button>
                <Button asChild size="sm" variant="ghost">
                  <Link to={ROUTES.APP_HOME}>Buka /app</Link>
                </Button>
                <Button asChild size="sm" variant="ghost">
                  <Link to={ROUTES.ADMIN_HOME}>Buka /admin</Link>
                </Button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Color Tokens */}
      <section id="tokens" className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold text-navy">1. Token Warna</h2>
          <p className="text-sm text-text-muted">
            Semua komponen memakai CSS variables & Tailwind theme mapping tanpa warna
            dekoratif atau gradient di luar kontrak.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {COLOR_TOKENS.map((token) => (
            <Card key={token.cssVar}>
              <CardContent className="flex items-start gap-3.5 p-4">
                <div
                  className="h-11 w-11 shrink-0 rounded-lg border border-border"
                  style={{ backgroundColor: token.hex }}
                  aria-hidden="true"
                />
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-navy">{token.name}</p>
                    <code className="font-mono text-[11px] text-text-muted">
                      {token.hex}
                    </code>
                  </div>
                  <p className="font-mono text-[11px] text-teal-strong">
                    {token.cssVar}
                  </p>
                  <p className="text-xs text-text-muted">{token.role}</p>
                  {token.contrastNote && (
                    <p className="text-[11px] font-medium text-success">
                      {token.contrastNote}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Typography */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-navy">2. Tipografi (Inter)</h2>
        <Card>
          <CardContent className="divide-y divide-border p-0">
            <div className="flex flex-col gap-1 p-5 sm:flex-row sm:items-baseline sm:justify-between">
              <p className="text-[36px] font-bold leading-tight text-navy">
                Heading 1 — 36px Bold
              </p>
              <span className="font-mono text-xs text-text-muted">
                H1 · Navy #18324B
              </span>
            </div>
            <div className="flex flex-col gap-1 p-5 sm:flex-row sm:items-baseline sm:justify-between">
              <p className="text-[28px] font-semibold leading-snug text-navy">
                Heading 2 — 28px SemiBold
              </p>
              <span className="font-mono text-xs text-text-muted">
                H2 · Navy #18324B
              </span>
            </div>
            <div className="flex flex-col gap-1 p-5 sm:flex-row sm:items-baseline sm:justify-between">
              <p className="text-[20px] font-semibold leading-snug text-navy">
                Heading 3 — 20px SemiBold
              </p>
              <span className="font-mono text-xs text-text-muted">
                H3 · Navy #18324B
              </span>
            </div>
            <div className="flex flex-col gap-1 p-5 sm:flex-row sm:items-baseline sm:justify-between">
              <p className="text-base text-text">
                Body Default — 16px Regular. Bahasa Indonesia natural dengan jarak baca nyaman.
              </p>
              <span className="font-mono text-xs text-text-muted">
                16px / 1.5 · #22313F
              </span>
            </div>
            <div className="flex flex-col gap-1 p-5 sm:flex-row sm:items-baseline sm:justify-between">
              <p className="text-sm text-text-muted">
                Body Small — 14px Regular untuk ringkasan tabel, form, dan keterangan sekunder.
              </p>
              <span className="font-mono text-xs text-text-muted">
                14px · #526373
              </span>
            </div>
            <div className="flex flex-col gap-1 p-5 sm:flex-row sm:items-baseline sm:justify-between">
              <p className="text-xs font-medium text-text-muted">
                Caption / Label Mikro — 12px Medium
              </p>
              <span className="font-mono text-xs text-text-muted">
                12px Medium
              </span>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Buttons & Interactive States */}
      <section id="controls" className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold text-navy">
            3. Tombol & State Interaksi
          </h2>
          <p className="text-sm text-text-muted">
            Satu tombol aksi utama per layar menggunakan Teal Strong (#0B7476) solid;
            aksi sekunder memakai outline atau link.
          </p>
        </div>

        <Card>
          <CardContent className="space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">Simpan & Lanjutkan (Primary)</Button>
              <Button variant="secondary">Kembali (Outline)</Button>
              <Button variant="navy">Aksi Navy</Button>
              <Button variant="danger">Arsipkan / Hapus</Button>
              <Button variant="ghost">Batal (Ghost)</Button>
              <Button variant="link">Tautan Teks (Link)</Button>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
              <Button variant="primary" isLoading loadingText="Menyimpan...">
                Simpan
              </Button>
              <Button variant="primary" disabled>
                Disabled Primary
              </Button>
              <Button variant="secondary" disabled>
                Disabled Outline
              </Button>
              <Button
                variant="secondary"
                className="ring-2 ring-teal-strong ring-offset-2"
              >
                Contoh Focus State (2px #0B7476)
              </Button>
            </div>

            <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setSelectedCardKey('a')}
                className={cn(
                  'rounded-xl border p-4 text-left transition-colors',
                  selectedCardKey === 'a'
                    ? 'border-teal-strong bg-teal-bg/45'
                    : 'border-border bg-surface hover:border-border-strong',
                )}
              >
                <p className="text-sm font-semibold text-navy">
                  Pilihan Interaktif A {selectedCardKey === 'a' ? '(Selected)' : ''}
                </p>
                <p className="mt-1 text-xs text-text-muted">
                  Klik untuk melihat transisi selected vs hover state.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setSelectedCardKey('b')}
                className={cn(
                  'rounded-xl border p-4 text-left transition-colors',
                  selectedCardKey === 'b'
                    ? 'border-teal-strong bg-teal-bg/45'
                    : 'border-border bg-surface hover:border-border-strong',
                )}
              >
                <p className="text-sm font-semibold text-navy">
                  Pilihan Interaktif B {selectedCardKey === 'b' ? '(Selected)' : ''}
                </p>
                <p className="mt-1 text-xs text-text-muted">
                  Border dan latar berubah halus saat dipilih.
                </p>
              </button>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Form Controls */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold text-navy">
            4. Kontrol Formulir & Validasi
          </h2>
          <p className="text-sm text-text-muted">
            Label selalu terlihat. Data kosong (Unknown / NULL) dibedakan jelas dari
            Level 0 (Belum Dimiliki).
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>State Normal, Focus, & Unknown vs Level 0</CardTitle>
              <CardDescription>
                Contoh input terkontrol dengan label terlihat dan helper text.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <SearchInput
                id="p00-search"
                value={searchValue}
                onChange={setSearchValue}
                onSubmit={() => {
                  showToast({
                    variant: 'info',
                    title: 'Pencarian dipicu',
                    description: searchValue
                      ? `Mencari kata kunci: "${searchValue}"`
                      : 'Menampilkan seluruh daftar.',
                  })
                }}
              />

              <FormField
                id="p00-name"
                label="Nama Tampilan"
                required
                helperText="Ditampilkan pada sapaan ruang karier pengguna."
              >
                <Input
                  id="p00-name"
                  value={textInput}
                  onChange={(event) => setTextInput(event.target.value)}
                  placeholder="Contoh: Rina Kusuma"
                />
              </FormField>

              <FormField
                id="p00-skill-level"
                label="Level Skill (Config-Driven — API-OD-04)"
                helperText="Kosong/NULL (Belum Ada Informasi) tidak pernah dianggap sebagai Level 0."
              >
                <Select
                  id="p00-skill-level"
                  value={selectValue}
                  onValueChange={setSelectValue}
                  options={skillLevelOptions}
                />
              </FormField>

              <FormField id="p00-notes" label="Catatan Pengalaman" optional>
                <Textarea
                  id="p00-notes"
                  value={textareaValue}
                  onChange={(event) => setTextareaValue(event.target.value)}
                  rows={3}
                />
              </FormField>

              <Checkbox
                checked={checkboxValue}
                onCheckedChange={setCheckboxValue}
                label="Sertakan opsi 'Belum Tahu' dalam alur eksplorasi"
                description="Memastikan pengguna baru tetap bisa melanjutkan tanpa terblokir."
              />

              <div className="space-y-1.5">
                <p className="text-sm font-medium text-navy">Pilih Fokus Awal</p>
                <RadioGroup
                  value={radioValue}
                  onValueChange={setRadioValue}
                  variant="card"
                  options={[
                    {
                      value: 'explorasi',
                      label: 'Kamu Mau Jadi Apa?',
                      description: 'Eksplorasi bidang dan profesi tanpa skor personal.',
                    },
                    {
                      value: 'matching',
                      label: 'Kamu Bisa Jadi Apa?',
                      description: 'Pencocokan profil pengguna dengan penjelasan backend.',
                    },
                  ]}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>State Validasi & Disabled</CardTitle>
              <CardDescription>
                Ringkasan error di atas form panjang dan pesan galat dekat field.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ValidationSummary
                errors={[
                  'Email wajib diisi dengan format yang valid.',
                  'Kata sandi minimal 8 karakter.',
                ]}
              />

              <FormField
                id="p00-error-email"
                label="Alamat Email"
                required
                error="Format alamat email tidak valid."
              >
                <Input
                  id="p00-error-email"
                  error
                  defaultValue="rina-contoh"
                />
              </FormField>

              <FormField
                id="p00-disabled-input"
                label="Kode Taksonomi (Disabled)"
                helperText="Field terkunci saat status sudah dipublikasikan."
              >
                <Input
                  id="p00-disabled-input"
                  disabled
                  value="CAT-05-TEKNOLOGI"
                  readOnly
                />
              </FormField>

              <FormField
                id="p00-disabled-select"
                label="Select Disabled"
              >
                <Select
                  id="p00-disabled-select"
                  disabled
                  value="unknown"
                  onValueChange={() => undefined}
                  options={skillLevelOptions}
                />
              </FormField>

              <Checkbox
                checked={false}
                disabled
                onCheckedChange={() => undefined}
                label="Opsi Terkunci (Disabled)"
              />
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Status Labels */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold text-navy">
            5. Status Label (Ikon + Teks)
          </h2>
          <p className="text-sm text-text-muted">
            Status tidak pernah disampaikan hanya lewat warna; setiap label memiliki
            ikon outline dan teks yang jelas.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Persyaratan Wajib & Skill Gap</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <StatusLabel status="Terpenuhi" />
                <StatusLabel status="Belum Terpenuhi" />
                <StatusLabel status="Belum Ada Informasi" />
              </div>
              <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                <StatusLabel status="Sesuai" />
                <StatusLabel status="Perlu Ditingkatkan" />
                <StatusLabel status="Belum Dimiliki" />
                <StatusLabel status="Belum Ada Informasi" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Publikasi Admin & Roadmap</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <StatusLabel status="Draft" />
                <StatusLabel status="Review" />
                <StatusLabel status="Published" />
                <StatusLabel status="Archived" />
              </div>
              <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                <StatusLabel status="Belum Dimulai" />
                <StatusLabel status="Sedang Berjalan" />
                <StatusLabel status="Selesai" />
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Tables, Tabs, Breadcrumb, Stepper, Pagination */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold text-navy">
            6. Tabel Responsif, Navigasi & Progres
          </h2>
          <p className="text-sm text-text-muted">
            Data tabular memakai tabel pada desktop/tablet dan daftar berlabel pada
            mobile. Contoh di bawah ditandai sebagai data ilustrasi developer.
          </p>
        </div>

        <Card>
          <CardContent className="space-y-6">
            <Breadcrumb
              items={[
                { label: 'Beranda', to: ROUTES.HOME },
                { label: 'Daftar Profesi', to: ROUTES.PROFESSIONS },
                { label: 'Contoh Detail Tabel' },
              ]}
            />

            <Stepper
              currentStepIndex={currentStep}
              onStepClick={setCurrentStep}
              steps={[
                { id: 's1', label: 'Pendidikan', description: 'Riwayat pendidikan' },
                { id: 's2', label: 'Skill & Level', description: 'Klaim terstruktur' },
                { id: 's3', label: 'Tinjau Data', description: 'Cek kelengkapan' },
              ]}
            />

            <Tabs
              items={[
                {
                  value: 'formal',
                  label: 'Pendidikan Formal',
                  badge: 2,
                  content: (
                    <p className="text-sm text-text-muted">
                      Contoh isi tab Pendidikan Formal terpisah dari jalur Relevan dan
                      Alternatif.
                    </p>
                  ),
                },
                {
                  value: 'relevan',
                  label: 'Jalur Relevan',
                  badge: 3,
                  content: (
                    <p className="text-sm text-text-muted">
                      Contoh isi tab Jalur Relevan yang disarankan untuk bidang terkait.
                    </p>
                  ),
                },
                {
                  value: 'alternatif',
                  label: 'Jalur Alternatif',
                  content: (
                    <p className="text-sm text-text-muted">
                      Contoh isi tab Jalur Alternatif pengembangan kompetensi.
                    </p>
                  ),
                },
              ]}
            />

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-navy">
                  Contoh Tabel Skill Gap [CONTOH DEV ONLY]
                </p>
                <Badge tone="neutral">Responsive Table + Mobile Stack</Badge>
              </div>
              <ResponsiveDataTable
                data={SAMPLE_GAP_ROWS}
                columns={TABLE_COLUMNS}
                getRowKey={(row) => row.id}
                caption="Contoh perbandingan level skill"
              />
              <Pagination
                currentPage={currentPage}
                lastPage={3}
                total={48}
                perPage={20}
                itemLabel="profesi contoh"
                onPageChange={setCurrentPage}
              />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Dialog, Toast, and All 8 UI States */}
      <section id="states" className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold text-navy">
            7. Dialog, Toast, dan 8 State UI Wajib
          </h2>
          <p className="text-sm text-text-muted">
            Loading, Empty, Error, Success, Validation, Confirmation, Forbidden (403),
            dan Not Found (404).
          </p>
        </div>

        <Card>
          <CardContent className="flex flex-wrap items-center gap-3">
            <Button variant="primary" onClick={() => setConfirmOpen(true)}>
              Buka Dialog Konfirmasi
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                showToast({
                  variant: 'success',
                  title: 'Perubahan tersimpan',
                  description: 'Contoh konfirmasi singkat untuk aksi sukses.',
                })
              }
            >
              Uji Toast Sukses
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                showToast({
                  variant: 'error',
                  title: 'Gagal menyimpan data',
                  description: 'Contoh toast error tanpa trace teknis.',
                })
              }
            >
              Uji Toast Error
            </Button>
            <Button
              variant="secondary"
              onClick={() => setShowErrorBanner((prev) => !prev)}
            >
              Toggle Error State
            </Button>
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <LoadingState
            title="Memuat daftar profesi..."
            description="Menampilkan konteks loading agar layar tidak tampak kosong."
          />
          <EmptyState
            title="Belum ada profesi tersimpan"
            description="Jelajahi katalog profesi lalu simpan posisi yang ingin Anda pelajari lebih lanjut."
            actionLabel="Jelajahi Profesi"
            actionTo={ROUTES.PROFESSIONS}
          />
        </div>

        <LoadingState
          variant="table"
          title="Contoh Skeleton Tabel Administrasi / Skill Gap"
        />

        {showErrorBanner && (
          <ErrorState
            title="Permintaan ke server gagal"
            message="Terjadi gangguan sementara saat mengambil data dari API. Silakan coba kembali."
            requestId="req_01JDEVEXAMPLE001"
            onRetry={() =>
              showToast({
                variant: 'info',
                title: 'Mencoba ulang permintaan',
              })
            }
          />
        )}

        <NoticeBanner
          tone="success"
          title="State Sukses"
          description="Contoh pemberitahuan sukses inline saat profil atau pembaruan berhasil disimpan."
        />

        <div className="grid gap-6 lg:grid-cols-2">
          <ForbiddenState className="max-w-none" />
          <NotFoundState className="max-w-none" />
        </div>
      </section>

      {/* Layout Previews */}
      <section id="layouts" className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold text-navy">
            8. Struktur 3 Layout Bersama
          </h2>
          <p className="text-sm text-text-muted">
            PublicLayout, UserLayout, dan AdminLayout dipakai bersama oleh FE-01 & FE-02.
            AdminLayout berisi tepat 5 kelompok tanpa Analitik Produk.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">PublicLayout (P01–P07)</CardTitle>
              <CardDescription>Header horizontal + footer netral.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-text-muted">
              <p className="font-semibold text-navy">Menu Header:</p>
              <ul className="list-disc space-y-1 pl-4">
                {PUBLIC_NAV_ITEMS.map((item) => (
                  <li key={item.to}>{item.label}</li>
                ))}
                <li>Masuk / Daftar</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">UserLayout (U01–U18)</CardTitle>
              <CardDescription>
                Sidebar ramping 7 menu + topbar + mode minimal untuk U01.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-text-muted">
              <p className="font-semibold text-navy">Menu Sidebar:</p>
              <ul className="list-disc space-y-1 pl-4">
                {USER_NAV_ITEMS.map((item) => (
                  <li key={item.to}>{item.label}</li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">AdminLayout (A01–A20)</CardTitle>
              <CardDescription>
                5 kelompok navigasi. Analitik Produk dikeluarkan dari scope.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-text-muted">
              {ADMIN_NAV_GROUPS.map((group) => (
                <div key={group.label}>
                  <p className="font-semibold text-navy">{group.label}</p>
                  <p className="text-text-muted">
                    {group.items.map((item) => item.label).join(', ')}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Konfirmasi Tindakan Contoh"
        description="Dialog ini memiliki focus trap, tombol Esc untuk menutup, dan memisahkan aksi batal dari aksi konfirmasi."
        confirmLabel="Ya, Konfirmasi"
        tone="primary"
        onConfirm={() => {
          setConfirmOpen(false)
          showToast({
            variant: 'success',
            title: 'Konfirmasi dijalankan',
            description: 'Contoh dialog konfirmasi bekerja dengan baik.',
          })
        }}
      />
    </div>
  )
}

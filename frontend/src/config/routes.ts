import type { UserRole } from '@/types/auth'

export const ROUTES = {
  // P00 Design System Board (Developer only)
  DESIGN_BOARD: '/_design',

  // Public (P01-P07)
  HOME: '/',
  EXPLORE: '/jelajahi',
  EXPLORE_CATEGORY: '/jelajahi/:kategori',
  PROFESSIONS: '/profesi',
  PROFESSION_DETAIL: '/profesi/:slug',
  LOGIN: '/masuk',
  REGISTER: '/daftar',

  // User Application (U01-U18)
  APP_ONBOARDING: '/app/onboarding',
  APP_HOME: '/app',
  APP_EXPLORATION_PREFERENCES: '/app/eksplorasi/preferensi',
  APP_EXPLORATION_FILTER: '/app/eksplorasi/filter',
  APP_EXPLORATION_RESULTS: '/app/eksplorasi/hasil',
  APP_READINESS: '/app/readiness/:occupationId',
  APP_MATCHING: '/app/matching',
  APP_MATCHING_REVIEW: '/app/matching/tinjau',
  APP_MATCHING_RESULTS: '/app/matching/hasil/:runId',
  APP_WORKPLACE: '/app/workplace/:occupationId',
  APP_SKILL_GAP: '/app/skill-gap/:occupationId',
  APP_EDUCATION: '/app/pendidikan/:occupationId',
  APP_SKILL_DEVELOPMENT: '/app/pengembangan-skill/:occupationId',
  APP_ROADMAP: '/app/roadmap/:id',
  APP_SAVED: '/app/tersimpan',
  APP_HISTORY: '/app/riwayat',
  APP_PROFILE: '/app/profil',
  APP_AI_ASSISTANT: '/app/asisten',

  // Admin Panel (A01-A20)
  ADMIN_HOME: '/admin',
  ADMIN_TAXONOMY: '/admin/taksonomi',
  ADMIN_OCCUPATIONS: '/admin/profesi',
  ADMIN_OCCUPATION_NEW: '/admin/profesi/baru',
  ADMIN_OCCUPATION_EDIT: '/admin/profesi/:id',
  ADMIN_OCCUPATION_REQUIREMENTS: '/admin/profesi/:id/persyaratan',
  ADMIN_SKILLS: '/admin/skill',
  ADMIN_EDUCATION: '/admin/pendidikan',
  ADMIN_INDUSTRY_WORKPLACE: '/admin/industri-tempat-kerja',
  ADMIN_WORKPLACE_MAPPING: '/admin/pemetaan-tempat-kerja',
  ADMIN_ROADMAPS: '/admin/roadmap',
  ADMIN_ROADMAP_NEW: '/admin/roadmap/baru',
  ADMIN_ROADMAP_EDIT: '/admin/roadmap/:id',
  ADMIN_LEARNING_RESOURCES: '/admin/panduan-sumber-belajar',
  ADMIN_SOURCES: '/admin/sumber',
  ADMIN_REVIEW: '/admin/review',
  ADMIN_USERS: '/admin/pengguna',
  ADMIN_AUDIT: '/admin/audit',
  ADMIN_IMPORT: '/admin/import',
  ADMIN_IMPORT_PREVIEW: '/admin/import/:batchId/preview',
  ADMIN_IMPORT_RESULT: '/admin/import/:batchId/hasil',
  ADMIN_IMPORT_HISTORY: '/admin/import/riwayat',

  // Shared Access States
  FORBIDDEN: '/403',
} as const

export const buildPath = {
  exploreCategory: (kategori: string) => `/jelajahi/${encodeURIComponent(kategori)}`,
  professionDetail: (slug: string) => `/profesi/${encodeURIComponent(slug)}`,
  readiness: (occupationId: string | number) => `/app/readiness/${encodeURIComponent(String(occupationId))}`,
  matchingResults: (runId: string | number) => `/app/matching/hasil/${encodeURIComponent(String(runId))}`,
  workplace: (occupationId: string | number) => `/app/workplace/${encodeURIComponent(String(occupationId))}`,
  skillGap: (occupationId: string | number) => `/app/skill-gap/${encodeURIComponent(String(occupationId))}`,
  education: (occupationId: string | number) => `/app/pendidikan/${encodeURIComponent(String(occupationId))}`,
  skillDevelopment: (occupationId: string | number) =>
    `/app/pengembangan-skill/${encodeURIComponent(String(occupationId))}`,
  roadmap: (id: string | number) => `/app/roadmap/${encodeURIComponent(String(id))}`,
  adminOccupationEdit: (id: string | number) => `/admin/profesi/${encodeURIComponent(String(id))}`,
  adminOccupationRequirements: (id: string | number) =>
    `/admin/profesi/${encodeURIComponent(String(id))}/persyaratan`,
  adminRoadmapEdit: (id: string | number) => `/admin/roadmap/${encodeURIComponent(String(id))}`,
  adminImportPreview: (batchId: string | number) =>
    `/admin/import/${encodeURIComponent(String(batchId))}/preview`,
  adminImportResult: (batchId: string | number) =>
    `/admin/import/${encodeURIComponent(String(batchId))}/hasil`,
} as const

export function resolvePostAuthPath(
  role: UserRole,
  state?: unknown,
): string {
  const candidate =
    state && typeof state === 'object' && 'from' in state
      ? (state as { from?: unknown }).from
      : undefined

  if (
    typeof candidate === 'string' &&
    candidate.startsWith('/') &&
    !candidate.startsWith('//')
  ) {
    if (role === 'admin' && candidate.startsWith(ROUTES.ADMIN_HOME)) {
      return candidate
    }
    if (role === 'user' && candidate.startsWith(ROUTES.APP_HOME)) {
      return candidate
    }
  }

  return role === 'admin' ? ROUTES.ADMIN_HOME : ROUTES.APP_HOME
}

export type RouteArea = 'dev' | 'public' | 'user' | 'admin'
export type FrameOwner = 'FE-01' | 'FE-02'

export interface FrameMeta {
  code: string
  name: string
  path: string
  area: RouteArea
  owner: FrameOwner
  summary: string
}

export const FRAME_INVENTORY: readonly FrameMeta[] = [
  { code: 'P00', name: 'Design System Board', path: ROUTES.DESIGN_BOARD, area: 'dev', owner: 'FE-01', summary: 'Papan token visual, komponen UI, layout, dan state aplikasi khusus development.' },
  { code: 'P01', name: 'Landing Page', path: ROUTES.HOME, area: 'public', owner: 'FE-01', summary: 'Halaman utama yang memperkenalkan dua pintu eksplorasi dan pencocokan karier.' },
  { code: 'P02', name: 'Explore Career Fields', path: ROUTES.EXPLORE, area: 'public', owner: 'FE-01', summary: 'Daftar kategori bidang pekerjaan Published dari API.' },
  { code: 'P03', name: 'Career Field Explorer', path: ROUTES.EXPLORE_CATEGORY, area: 'public', owner: 'FE-01', summary: 'Eksplorasi hierarki kategori, subkategori, dan kelompok profesi.' },
  { code: 'P04', name: 'Profession Directory Results', path: ROUTES.PROFESSIONS, area: 'public', owner: 'FE-01', summary: 'Pencarian, filter, dan paginasi daftar profesi Published.' },
  { code: 'P05', name: 'Public Profession Detail', path: ROUTES.PROFESSION_DETAIL, area: 'public', owner: 'FE-01', summary: 'Profil detail profesi Published diakses lewat slug unik.' },
  { code: 'P06', name: 'Login', path: ROUTES.LOGIN, area: 'public', owner: 'FE-01', summary: 'Autentikasi pengguna dan admin dengan Sanctum Bearer token.' },
  { code: 'P07', name: 'Register', path: ROUTES.REGISTER, area: 'public', owner: 'FE-01', summary: 'Pendaftaran akun pengguna baru dengan field minimum.' },

  { code: 'U01', name: 'Initial Profile Onboarding', path: ROUTES.APP_ONBOARDING, area: 'user', owner: 'FE-02', summary: 'Pengumpulan profil dasar awal yang ringan dan dapat dilewati untuk field opsional.' },
  { code: 'U02', name: 'User Dashboard Overview', path: ROUTES.APP_HOME, area: 'user', owner: 'FE-02', summary: 'Ringkasan aktivitas pengguna dengan dua jalur eksplorasi dan pencocokan.' },
  { code: 'U03', name: 'Work Activity Preferences', path: ROUTES.APP_EXPLORATION_PREFERENCES, area: 'user', owner: 'FE-02', summary: 'Pemilihan preferensi aktivitas kerja dan opsi Belum Tahu.' },
  { code: 'U04', name: 'Hierarchical Career Filter', path: ROUTES.APP_EXPLORATION_FILTER, area: 'user', owner: 'FE-02', summary: 'Filter bertingkat kategori, subkategori, dan kelompok profesi.' },
  { code: 'U05', name: 'Profession Exploration Results', path: ROUTES.APP_EXPLORATION_RESULTS, area: 'user', owner: 'FE-02', summary: 'Hasil eksplorasi profesi tanpa skor kecocokan personal.' },
  { code: 'U06', name: 'Career Goal Readiness', path: ROUTES.APP_READINESS, area: 'user', owner: 'FE-02', summary: 'Ringkasan kesiapan terhadap satu profesi target dan status syarat wajib.' },
  { code: 'U07', name: 'Career Matching Profile Form', path: ROUTES.APP_MATCHING, area: 'user', owner: 'FE-02', summary: 'Form bertahap untuk menyusun snapshot profil matching.' },
  { code: 'U08', name: 'Career Matching Review', path: ROUTES.APP_MATCHING_REVIEW, area: 'user', owner: 'FE-02', summary: 'Tinjauan input dan kelengkapan sebelum menjalankan matching backend.' },
  { code: 'U09', name: 'Career Matching Results', path: ROUTES.APP_MATCHING_RESULTS, area: 'user', owner: 'FE-02', summary: 'Hasil profesi relevan dari backend lengkap dengan alasan dan versi algoritma.' },
  { code: 'U10', name: 'Workplace and Industry Recommendations', path: ROUTES.APP_WORKPLACE, area: 'user', owner: 'FE-02', summary: 'Informasi industri dan jenis lingkungan kerja (bukan informasi rekrutmen).' },
  { code: 'U11', name: 'Skill Gap Analysis', path: ROUTES.APP_SKILL_GAP, area: 'user', owner: 'FE-02', summary: 'Tabel perbandingan level skill saat ini dan target profesi.' },
  { code: 'U12', name: 'Education Path Finder', path: ROUTES.APP_EDUCATION, area: 'user', owner: 'FE-02', summary: 'Jalur pendidikan Formal, Relevan, dan Alternatif terkait profesi.' },
  { code: 'U13', name: 'Skill Development Recommendation', path: ROUTES.APP_SKILL_DEVELOPMENT, area: 'user', owner: 'FE-02', summary: 'Panduan latihan, praktik, proyek, dan sumber belajar terkurasi.' },
  { code: 'U14', name: 'Personalized Career Roadmap', path: ROUTES.APP_ROADMAP, area: 'user', owner: 'FE-02', summary: 'Tahapan berurutan pengembangan karier dan pelacakan status personal.' },
  { code: 'U15', name: 'Saved Careers', path: ROUTES.APP_SAVED, area: 'user', owner: 'FE-02', summary: 'Pengelolaan daftar profesi yang disimpan pengguna.' },
  { code: 'U16', name: 'Analysis History', path: ROUTES.APP_HISTORY, area: 'user', owner: 'FE-02', summary: 'Riwayat snapshot eksplorasi, readiness, matching, dan skill gap.' },
  { code: 'U17', name: 'My Profile', path: ROUTES.APP_PROFILE, area: 'user', owner: 'FE-02', summary: 'Pengelolaan profil, pendidikan, skill + sumber klaim, dan pengalaman.' },
  { code: 'U18', name: 'AI Career Assistant', path: ROUTES.APP_AI_ASSISTANT, area: 'user', owner: 'FE-02', summary: 'Asisten percakapan berbasis konteks data CareerPath dari backend.' },

  { code: 'A01', name: 'Admin Overview', path: ROUTES.ADMIN_HOME, area: 'admin', owner: 'FE-01', summary: 'Ringkasan kerja administrasi, antrean review, dan pintasan modul.' },
  { code: 'A02', name: 'Career Category Management', path: ROUTES.ADMIN_TAXONOMY, area: 'admin', owner: 'FE-01', summary: 'Pengelolaan hierarki kategori, subkategori, dan kelompok profesi.' },
  { code: 'A03', name: 'Occupation Management', path: ROUTES.ADMIN_OCCUPATIONS, area: 'admin', owner: 'FE-01', summary: 'Tabel master profesi, status publikasi, dan pintasan persyaratan.' },
  { code: 'A04', name: 'Occupation Form', path: ROUTES.ADMIN_OCCUPATION_NEW, area: 'admin', owner: 'FE-01', summary: 'Form tambah/ubah master profesi (Draft dan Kirim Review).' },
  { code: 'A05', name: 'Occupation Requirement Management', path: ROUTES.ADMIN_OCCUPATION_REQUIREMENTS, area: 'admin', owner: 'FE-01', summary: 'Pengelolaan syarat wajib vs disarankan untuk pendidikan, skill, dan pengalaman.' },
  { code: 'A06', name: 'Skill Management', path: ROUTES.ADMIN_SKILLS, area: 'admin', owner: 'FE-01', summary: 'Pengelolaan master skill dan kerangka level.' },
  { code: 'A07', name: 'Education and Program Management', path: ROUTES.ADMIN_EDUCATION, area: 'admin', owner: 'FE-01', summary: 'Pengelolaan master program pendidikan dan relasinya.' },
  { code: 'A08', name: 'Industry and Workplace Type Management', path: ROUTES.ADMIN_INDUSTRY_WORKPLACE, area: 'admin', owner: 'FE-01', summary: 'Pengelolaan master industri dan jenis lingkungan kerja.' },
  { code: 'A09', name: 'Occupation–Workplace Mapping', path: ROUTES.ADMIN_WORKPLACE_MAPPING, area: 'admin', owner: 'FE-01', summary: 'Pemetaan relasi profesi ke lingkungan kerja dan alasan relevansi.' },
  { code: 'A10', name: 'Roadmap Management', path: ROUTES.ADMIN_ROADMAPS, area: 'admin', owner: 'FE-01', summary: 'Pengelolaan daftar template roadmap referensi per profesi.' },
  { code: 'A11', name: 'Roadmap Form', path: ROUTES.ADMIN_ROADMAP_NEW, area: 'admin', owner: 'FE-02', summary: 'Penyusunan detail dan urutan tahap template roadmap.' },
  { code: 'A12', name: 'Learning Resources and Skill Development Guidance', path: ROUTES.ADMIN_LEARNING_RESOURCES, area: 'admin', owner: 'FE-02', summary: 'Pengelolaan panduan pengembangan skill dan sumber belajar.' },
  { code: 'A13', name: 'Data Sources and Verification', path: ROUTES.ADMIN_SOURCES, area: 'admin', owner: 'FE-02', summary: 'Pengelolaan sumber rujukan dan status verifikasi.' },
  { code: 'A14', name: 'Content Review and Publication', path: ROUTES.ADMIN_REVIEW, area: 'admin', owner: 'FE-02', summary: 'Antrean review, persetujuan, pengembalian revisi, dan publikasi.' },
  { code: 'A15', name: 'User Management', path: ROUTES.ADMIN_USERS, area: 'admin', owner: 'FE-02', summary: 'Daftar akun pengguna serta aktivasi/penonaktifan sesuai kebijakan.' },
  { code: 'A16', name: 'Activity Logs', path: ROUTES.ADMIN_AUDIT, area: 'admin', owner: 'FE-02', summary: 'Log aktivitas administratif read-only.' },
  { code: 'A17', name: 'Bulk Data Import', path: ROUTES.ADMIN_IMPORT, area: 'admin', owner: 'FE-02', summary: 'Unduh template resmi dan unggah file .xlsx master data.' },
  { code: 'A18', name: 'Import Preview and Validation', path: ROUTES.ADMIN_IMPORT_PREVIEW, area: 'admin', owner: 'FE-02', summary: 'Pratinjau hasil validasi per sheet/baris dan konfirmasi commit.' },
  { code: 'A19', name: 'Import Result', path: ROUTES.ADMIN_IMPORT_RESULT, area: 'admin', owner: 'FE-02', summary: 'Ringkasan hasil batch import dan laporan error.' },
  { code: 'A20', name: 'Import History', path: ROUTES.ADMIN_IMPORT_HISTORY, area: 'admin', owner: 'FE-02', summary: 'Riwayat batch import terdahulu.' },
] as const

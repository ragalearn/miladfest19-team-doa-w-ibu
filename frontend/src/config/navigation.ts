import { ROUTES } from './routes'

export type NavIconKey =
  | 'layout-dashboard'
  | 'compass'
  | 'sparkles'
  | 'bookmark'
  | 'history'
  | 'user'
  | 'message-square'
  | 'folder-tree'
  | 'briefcase'
  | 'layers'
  | 'graduation-cap'
  | 'building-2'
  | 'git-merge'
  | 'map'
  | 'book-open'
  | 'link-2'
  | 'check-square'
  | 'users'
  | 'clipboard-list'
  | 'upload'
  | 'file-clock'

export interface NavItem {
  label: string
  to: string
  icon: NavIconKey
  end?: boolean
}

export interface NavGroup {
  label: string
  items: readonly NavItem[]
}

export const PUBLIC_NAV_ITEMS: readonly Omit<NavItem, 'icon'>[] = [
  { label: 'Jelajahi Karier', to: ROUTES.EXPLORE },
  { label: 'Daftar Profesi', to: ROUTES.PROFESSIONS },
] as const

export const USER_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Ringkasan', to: ROUTES.APP_HOME, icon: 'layout-dashboard', end: true },
  {
    label: 'Kamu Mau Jadi Apa?',
    to: ROUTES.APP_EXPLORATION_PREFERENCES,
    icon: 'compass',
  },
  {
    label: 'Kamu Bisa Jadi Apa?',
    to: ROUTES.APP_MATCHING,
    icon: 'sparkles',
  },
  { label: 'Profesi Tersimpan', to: ROUTES.APP_SAVED, icon: 'bookmark' },
  { label: 'Riwayat Analisis', to: ROUTES.APP_HISTORY, icon: 'history' },
  { label: 'Profil Saya', to: ROUTES.APP_PROFILE, icon: 'user' },
  { label: 'AI Assistant', to: ROUTES.APP_AI_ASSISTANT, icon: 'message-square' },
] as const

/**
 * 5 Admin groups aligned with DOC-02 & frozen G1 scope.
 * IMPORTANT: "Analitik Produk" is explicitly OUT OF SCOPE and excluded.
 */
export const ADMIN_NAV_GROUPS: readonly NavGroup[] = [
  {
    label: 'Ringkasan',
    items: [
      { label: 'Ringkasan', to: ROUTES.ADMIN_HOME, icon: 'layout-dashboard', end: true },
    ],
  },
  {
    label: 'Master Data',
    items: [
      { label: 'Taksonomi', to: ROUTES.ADMIN_TAXONOMY, icon: 'folder-tree' },
      { label: 'Profesi', to: ROUTES.ADMIN_OCCUPATIONS, icon: 'briefcase' },
      { label: 'Skill', to: ROUTES.ADMIN_SKILLS, icon: 'layers' },
      { label: 'Pendidikan', to: ROUTES.ADMIN_EDUCATION, icon: 'graduation-cap' },
      {
        label: 'Industri dan Tempat Kerja',
        to: ROUTES.ADMIN_INDUSTRY_WORKPLACE,
        icon: 'building-2',
      },
      {
        label: 'Pemetaan Tempat Kerja',
        to: ROUTES.ADMIN_WORKPLACE_MAPPING,
        icon: 'git-merge',
      },
      { label: 'Roadmap', to: ROUTES.ADMIN_ROADMAPS, icon: 'map' },
      {
        label: 'Panduan dan Sumber Belajar',
        to: ROUTES.ADMIN_LEARNING_RESOURCES,
        icon: 'book-open',
      },
    ],
  },
  {
    label: 'Kurasi dan Publikasi',
    items: [
      { label: 'Sumber dan Verifikasi', to: ROUTES.ADMIN_SOURCES, icon: 'link-2' },
      { label: 'Review dan Publikasi', to: ROUTES.ADMIN_REVIEW, icon: 'check-square' },
    ],
  },
  {
    label: 'Pengguna',
    items: [
      { label: 'Pengguna', to: ROUTES.ADMIN_USERS, icon: 'users' },
      { label: 'Audit Log', to: ROUTES.ADMIN_AUDIT, icon: 'clipboard-list' },
    ],
  },
  {
    label: 'Import Data',
    items: [
      { label: 'Import Data', to: ROUTES.ADMIN_IMPORT, icon: 'upload', end: true },
      {
        label: 'Riwayat Import',
        to: ROUTES.ADMIN_IMPORT_HISTORY,
        icon: 'file-clock',
      },
    ],
  },
] as const

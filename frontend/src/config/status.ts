export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

export type StatusIconName =
  | 'check-circle-2'
  | 'alert-triangle'
  | 'x-circle'
  | 'help-circle'
  | 'clock'
  | 'file-edit'
  | 'eye'
  | 'globe'
  | 'archive'
  | 'circle'
  | 'play-circle'

export interface StatusDefinition {
  label: string
  tone: StatusTone
  icon: StatusIconName
  description: string
}

export const STATUS_DEFINITIONS = {
  // Syarat Wajib
  Terpenuhi: {
    label: 'Terpenuhi',
    tone: 'success',
    icon: 'check-circle-2',
    description: 'Persyaratan wajib telah terpenuhi berdasarkan data terisi.',
  },
  'Belum Terpenuhi': {
    label: 'Belum Terpenuhi',
    tone: 'danger',
    icon: 'x-circle',
    description: 'Persyaratan wajib belum terpenuhi.',
  },
  'Belum Ada Informasi': {
    label: 'Belum Ada Informasi',
    tone: 'warning',
    icon: 'help-circle',
    description: 'Data pengguna belum diisi (Unknown / NULL), bukan berarti level 0.',
  },

  // Skill Gap
  Sesuai: {
    label: 'Sesuai',
    tone: 'success',
    icon: 'check-circle-2',
    description: 'Level skill saat ini telah memenuhi atau melampaui target profesi.',
  },
  'Perlu Ditingkatkan': {
    label: 'Perlu Ditingkatkan',
    tone: 'warning',
    icon: 'alert-triangle',
    description: 'Skill sudah dimiliki, tetapi masih di bawah target profesi.',
  },
  'Belum Dimiliki': {
    label: 'Belum Dimiliki',
    tone: 'danger',
    icon: 'x-circle',
    description: 'Pengguna secara eksplisit menyatakan belum memiliki skill ini (level 0).',
  },

  // Publikasi Admin
  Draft: {
    label: 'Draft',
    tone: 'neutral',
    icon: 'file-edit',
    description: 'Masih disusun di panel admin dan belum siap ditinjau.',
  },
  Review: {
    label: 'Review',
    tone: 'info',
    icon: 'eye',
    description: 'Sedang menunggu pemeriksaan dan persetujuan kurator/admin.',
  },
  Published: {
    label: 'Published',
    tone: 'success',
    icon: 'globe',
    description: 'Aktif dan tampil di katalog publik serta kandidat matching baru.',
  },
  Approved: {
    label: 'Disetujui',
    tone: 'info',
    icon: 'check-circle-2',
    description: 'Telah disetujui kurator/admin dan siap dipublikasikan.',
  },
  Archived: {
    label: 'Archived',
    tone: 'neutral',
    icon: 'archive',
    description: 'Diarsipkan untuk menjaga histori tanpa dipakai pada matching baru.',
  },

  // Roadmap Stage
  'Belum Dimulai': {
    label: 'Belum Dimulai',
    tone: 'neutral',
    icon: 'circle',
    description: 'Tahap pengembangan belum dijalankan.',
  },
  'Sedang Berjalan': {
    label: 'Sedang Berjalan',
    tone: 'info',
    icon: 'play-circle',
    description: 'Tahap pengembangan sedang dikerjakan.',
  },
  Selesai: {
    label: 'Selesai',
    tone: 'success',
    icon: 'check-circle-2',
    description: 'Tahap pengembangan telah diselesaikan.',
  },
} as const satisfies Record<string, StatusDefinition>

export type CareerPathStatusKey = keyof typeof STATUS_DEFINITIONS

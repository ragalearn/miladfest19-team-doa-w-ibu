export interface WorkActivityOption {
  /**
   * TODO(API-OD-03): Align exact preference key/label strings with BE-02
   * once POST /api/career-exploration/sessions payload enum is ratified.
   */
  value: string
  title: string
  description: string
  isUnknown?: boolean
}

export const UNKNOWN_PREFERENCE_VALUE = 'Belum tahu'

export const WORK_ACTIVITY_OPTIONS: readonly WorkActivityOption[] = [
  {
    value: 'Analitis dan berpikir',
    title: 'Analitis dan berpikir',
    description: 'Menganalisis, meneliti, memecahkan masalah.',
  },
  {
    value: 'Praktik dan fisik',
    title: 'Praktik dan fisik',
    description: 'Bekerja dengan tangan, alat, atau mesin.',
  },
  {
    value: 'Sosial dan pelayanan',
    title: 'Sosial dan pelayanan',
    description: 'Membantu, mengajar, atau mendampingi orang.',
  },
  {
    value: 'Kreatif dan desain',
    title: 'Kreatif dan desain',
    description: 'Membuat karya visual, tulisan, atau produk.',
  },
  {
    value: 'Lapangan dan alam',
    title: 'Lapangan dan alam',
    description: 'Bekerja di luar ruangan atau dengan lingkungan.',
  },
  {
    value: 'Administratif dan pengelolaan',
    title: 'Administratif dan pengelolaan',
    description: 'Mengatur data, jadwal, dan operasional.',
  },
  {
    value: 'Kombinasi beberapa jenis',
    title: 'Kombinasi beberapa jenis',
    description: 'Aku suka lebih dari satu jenis sekaligus.',
  },
  {
    value: UNKNOWN_PREFERENCE_VALUE,
    title: 'Belum tahu',
    description: 'Bantu aku menjelajah dulu.',
    isUnknown: true,
  },
] as const

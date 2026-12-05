// TODO(API-OD-04): Replace temporary level metadata once Project Lead + BE-02 + FE-02
// ratify the final skill level framework range and labels.
// Frontend MUST keep "Unknown / NULL" distinct from explicit level 0 ("Belum Dimiliki").

export interface SkillLevelOption {
  value: number | null
  label: string
  short_label: string
  description: string
}

export const UNKNOWN_SKILL_LEVEL_OPTION: SkillLevelOption = {
  value: null,
  label: 'Belum Ada Informasi (Unknown)',
  short_label: 'Belum Ada Informasi',
  description: 'Data belum dikonfirmasi; tidak dianggap nol.',
}

export const CONFIGURED_SKILL_LEVELS: readonly SkillLevelOption[] = [
  {
    value: 0,
    label: 'Level 0 — Belum Dimiliki',
    short_label: 'Belum Dimiliki',
    description: 'Secara eksplisit belum memiliki skill ini.',
  },
  {
    value: 1,
    label: 'Level 1 — Dasar',
    short_label: 'Dasar',
    description: 'Memahami konsep dasar dengan arahan.',
  },
  {
    value: 2,
    label: 'Level 2 — Menengah',
    short_label: 'Menengah',
    description: 'Mampu menerapkan pada tugas rutin secara mandiri.',
  },
  {
    value: 3,
    label: 'Level 3 — Terampil',
    short_label: 'Terampil',
    description: 'Mampu menangani kasus kompleks secara konsisten.',
  },
  {
    value: 4,
    label: 'Level 4 — Mahir',
    short_label: 'Mahir',
    description: 'Mampu merancang solusi dan membimbing pihak lain.',
  },
] as const

export function formatSkillLevelLabel(level: number | null | undefined): string {
  if (level === null || level === undefined) {
    return UNKNOWN_SKILL_LEVEL_OPTION.short_label
  }
  const match = CONFIGURED_SKILL_LEVELS.find((item) => item.value === level)
  return match ? match.label : `Level ${level}`
}

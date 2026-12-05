export function formatDateWib(value: string | null | undefined): string {
  if (!value) {
    return 'Belum tersedia'
  }
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return 'Belum tersedia'
  }
  try {
    return (
      new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Jakarta',
      }).format(parsed) + ' WIB'
    )
  } catch {
    return value
  }
}

export function formatValueOrUnavailable(
  value: string | number | null | undefined,
): string {
  if (value === null || value === undefined || String(value).trim() === '') {
    return 'Belum tersedia'
  }
  return String(value)
}

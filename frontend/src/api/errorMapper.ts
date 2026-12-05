import type {
  ApiErrorKind,
  NormalizedApiError,
  ValidationErrors,
} from '@/types/api'

export class ApiClientError extends Error implements NormalizedApiError {
  readonly kind: ApiErrorKind
  readonly status: number | null
  readonly errors: ValidationErrors
  readonly request_id: string | null
  readonly retry_after?: number

  constructor(params: NormalizedApiError) {
    super(params.message)
    this.name = 'ApiClientError'
    this.kind = params.kind
    this.status = params.status
    this.errors = params.errors
    this.request_id = params.request_id
    this.retry_after = params.retry_after
  }
}

export function mapHttpStatusToErrorKind(status: number | null): ApiErrorKind {
  if (status === null) {
    return 'network'
  }
  switch (status) {
    case 401:
      return 'unauthenticated'
    case 403:
      return 'forbidden'
    case 404:
      return 'not_found'
    case 409:
      return 'conflict'
    case 422:
      return 'validation'
    case 429:
      return 'rate_limited'
    default:
      return status >= 500 ? 'server' : 'unexpected'
  }
}

export function defaultMessageForErrorKind(kind: ApiErrorKind): string {
  switch (kind) {
    case 'network':
      return 'Koneksi ke server terganggu. Periksa jaringan Anda lalu coba lagi.'
    case 'unauthenticated':
      return 'Sesi Anda telah berakhir atau belum masuk. Silakan masuk kembali.'
    case 'forbidden':
      return 'Anda tidak memiliki izin untuk mengakses halaman atau tindakan ini.'
    case 'not_found':
      return 'Data atau halaman yang diminta tidak ditemukan.'
    case 'conflict':
      return 'Terjadi benturan data atau status saat ini tidak mengizinkan perubahan.'
    case 'validation':
      return 'Beberapa data yang dikirim perlu diperiksa kembali.'
    case 'rate_limited':
      return 'Terlalu banyak permintaan dalam waktu singkat. Tunggu sebentar lalu coba lagi.'
    case 'server':
      return 'Terjadi gangguan pada layanan kami. Silakan coba beberapa saat lagi.'
    case 'unexpected':
    default:
      return 'Terjadi kesalahan yang tidak terduga. Silakan coba lagi.'
  }
}

export function sanitizeValidationErrors(raw: unknown): ValidationErrors {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {}
  }
  const normalized: ValidationErrors = {}
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.isArray(value)) {
      const messages = value.filter(
        (item): item is string => typeof item === 'string' && item.trim().length > 0,
      )
      if (messages.length > 0) {
        normalized[key] = messages
      }
    } else if (typeof value === 'string' && value.trim().length > 0) {
      normalized[key] = [value]
    }
  }
  return normalized
}

export function normalizeUnknownError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) {
    return error
  }
  if (error instanceof DOMException && error.name === 'AbortError') {
    return new ApiClientError({
      kind: 'network',
      status: null,
      message: 'Permintaan dibatalkan atau melebihi batas waktu.',
      errors: {},
      request_id: null,
    })
  }
  if (error instanceof TypeError) {
    return new ApiClientError({
      kind: 'network',
      status: null,
      message: defaultMessageForErrorKind('network'),
      errors: {},
      request_id: null,
    })
  }
  return new ApiClientError({
    kind: 'unexpected',
    status: null,
    message: defaultMessageForErrorKind('unexpected'),
    errors: {},
    request_id: null,
  })
}

export function getFieldError(
  errors: ValidationErrors | undefined,
  field: string,
): string | undefined {
  if (!errors) {
    return undefined
  }
  const list = errors[field]
  return list && list.length > 0 ? list[0] : undefined
}

export function flattenValidationErrors(errors: ValidationErrors | undefined): string[] {
  if (!errors) {
    return []
  }
  return Object.values(errors).flat()
}

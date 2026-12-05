export type OpaqueId = number | string

export interface PaginationMeta {
  current_page: number
  per_page: number
  total: number
  last_page: number
}

export interface ApiSuccessResponse<T, TMeta = Record<string, unknown>> {
  data: T
  message: string
  meta: TMeta
  request_id: string | null
}

export interface ApiPaginatedResponse<T> {
  data: T[]
  message: string
  meta: PaginationMeta
  request_id: string | null
}

export type ValidationErrors = Record<string, string[]>

export interface ApiErrorResponse {
  data: null
  message: string
  errors: ValidationErrors | Record<string, never>
  request_id: string | null
}

export type ApiErrorKind =
  | 'network'
  | 'unauthenticated'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'validation'
  | 'rate_limited'
  | 'server'
  | 'unexpected'

export interface NormalizedApiError {
  kind: ApiErrorKind
  status: number | null
  message: string
  errors: ValidationErrors
  request_id: string | null
  retry_after?: number
}

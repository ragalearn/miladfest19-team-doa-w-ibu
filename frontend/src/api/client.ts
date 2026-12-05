import { ENV } from '@/config/env'
import { clearAuthToken, getAuthToken } from '@/lib/storage'
import type { ApiErrorResponse, ApiSuccessResponse } from '@/types/api'
import {
  ApiClientError,
  defaultMessageForErrorKind,
  mapHttpStatusToErrorKind,
  normalizeUnknownError,
  sanitizeValidationErrors,
} from './errorMapper'

export type QueryParamValue = string | number | boolean | null | undefined

export interface ApiRequestOptions {
  params?: Record<string, QueryParamValue>
  headers?: Record<string, string>
  signal?: AbortSignal
  skipAuth?: boolean
  skipAuthErrorHandler?: boolean
}

type UnauthorizedListener = () => void

let unauthorizedListener: UnauthorizedListener | null = null

export function setUnauthorizedListener(listener: UnauthorizedListener | null): void {
  unauthorizedListener = listener
}

export function buildApiUrl(
  path: string,
  params?: Record<string, QueryParamValue>,
): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const url = new URL(`${ENV.API_BASE_URL}${normalizedPath}`)
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && String(value) !== '') {
        url.searchParams.set(key, String(value))
      }
    }
  }
  return url.toString()
}

function extractRequestId(
  parsedBody: Record<string, unknown> | null,
  response: Response,
): string | null {
  const bodyRequestId = parsedBody?.request_id
  if (typeof bodyRequestId === 'string' && bodyRequestId.trim().length > 0) {
    return bodyRequestId
  }
  const headerRequestId = response.headers.get('X-Request-ID')
  return headerRequestId && headerRequestId.trim().length > 0 ? headerRequestId : null
}

function parseRetryAfter(response: Response): number | undefined {
  const raw = response.headers.get('Retry-After')
  if (!raw) {
    return undefined
  }
  const parsed = Number(raw)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined
}

async function parseJsonSafe(response: Response): Promise<Record<string, unknown> | null> {
  if (response.status === 204) {
    return null
  }
  const contentType = response.headers.get('Content-Type') ?? ''
  if (!contentType.toLowerCase().includes('application/json')) {
    const text = await response.text().catch(() => '')
    if (!text) {
      return null
    }
    try {
      const parsed: unknown = JSON.parse(text)
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null
    } catch {
      return null
    }
  }
  const parsed: unknown = await response.json().catch(() => null)
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
    ? (parsed as Record<string, unknown>)
    : null
}

async function executeRequest<TData, TMeta = Record<string, unknown>>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
  options: ApiRequestOptions = {},
): Promise<ApiSuccessResponse<TData, TMeta>> {
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  const headers = new Headers({
    Accept: 'application/json',
  })

  if (!isFormData && body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }

  if (!options.skipAuth) {
    const token = getAuthToken()
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
  }

  if (options.headers) {
    for (const [key, value] of Object.entries(options.headers)) {
      headers.set(key, value)
    }
  }

  const targetUrl = buildApiUrl(path, options.params)

  let response: Response
  try {
    response = await fetch(targetUrl, {
      method,
      headers,
      // Frozen API-OD-01 / API-OD-10: Bearer Personal Access Token only, supports_credentials = false
      credentials: 'omit',
      body:
        body === undefined
          ? undefined
          : isFormData
            ? (body as FormData)
            : JSON.stringify(body),
      signal: options.signal,
    })
  } catch (error) {
    throw normalizeUnknownError(error)
  }

  const parsed = await parseJsonSafe(response)
  const requestId = extractRequestId(parsed, response)

  if (!response.ok) {
    const kind = mapHttpStatusToErrorKind(response.status)
    const errorBody = parsed as Partial<ApiErrorResponse> | null
    const rawMessage =
      typeof errorBody?.message === 'string' && errorBody.message.trim().length > 0
        ? errorBody.message
        : defaultMessageForErrorKind(kind)
    const errors = sanitizeValidationErrors(errorBody?.errors)

    if (response.status === 401 && !options.skipAuthErrorHandler) {
      clearAuthToken()
      unauthorizedListener?.()
    }

    throw new ApiClientError({
      kind,
      status: response.status,
      message: rawMessage,
      errors,
      request_id: requestId,
      retry_after: parseRetryAfter(response),
    })
  }

  if (response.status === 204 || parsed === null) {
    return {
      data: null as unknown as TData,
      message: '',
      meta: {} as TMeta,
      request_id: requestId,
    }
  }

  return {
    data: (parsed.data ?? null) as TData,
    message: typeof parsed.message === 'string' ? parsed.message : '',
    meta: ((parsed.meta as TMeta | undefined) ?? {}) as TMeta,
    request_id: requestId,
  }
}

export const apiClient = {
  get<TData, TMeta = Record<string, unknown>>(
    path: string,
    options?: ApiRequestOptions,
  ): Promise<ApiSuccessResponse<TData, TMeta>> {
    return executeRequest<TData, TMeta>('GET', path, undefined, options)
  },

  post<TData, TMeta = Record<string, unknown>>(
    path: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ): Promise<ApiSuccessResponse<TData, TMeta>> {
    return executeRequest<TData, TMeta>('POST', path, body, options)
  },

  put<TData, TMeta = Record<string, unknown>>(
    path: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ): Promise<ApiSuccessResponse<TData, TMeta>> {
    return executeRequest<TData, TMeta>('PUT', path, body, options)
  },

  patch<TData, TMeta = Record<string, unknown>>(
    path: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ): Promise<ApiSuccessResponse<TData, TMeta>> {
    return executeRequest<TData, TMeta>('PATCH', path, body, options)
  },

  delete<TData = null, TMeta = Record<string, unknown>>(
    path: string,
    options?: ApiRequestOptions,
  ): Promise<ApiSuccessResponse<TData, TMeta>> {
    return executeRequest<TData, TMeta>('DELETE', path, undefined, options)
  },

  upload<TData, TMeta = Record<string, unknown>>(
    path: string,
    formData: FormData,
    options?: ApiRequestOptions,
  ): Promise<ApiSuccessResponse<TData, TMeta>> {
    return executeRequest<TData, TMeta>('POST', path, formData, options)
  },
} as const

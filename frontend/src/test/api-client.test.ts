import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ApiClientError,
  apiClient,
  setUnauthorizedListener,
} from '@/api'
import { getAuthToken, setAuthToken } from '@/lib/storage'

describe('apiClient', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    setUnauthorizedListener(null)
  })

  it('attaches Bearer token from sessionStorage and uses credentials: omit', async () => {
    setAuthToken('tok_test_123')
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: { id: 12, name: 'Analis Data', slug: 'analis-data' },
          message: 'OK',
          meta: {},
          request_id: 'req_01TEST',
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    )

    const result = await apiClient.get<{ id: number; name: string }>(
      '/public/occupations/analis-data',
    )

    expect(result.data.name).toBe('Analis Data')
    expect(result.request_id).toBe('req_01TEST')
    expect(fetchMock).toHaveBeenCalledTimes(1)

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('http://127.0.0.1:8000/api/public/occupations/analis-data')
    expect(init?.credentials).toBe('omit')
    const headers = init?.headers as Headers
    expect(headers.get('Authorization')).toBe('Bearer tok_test_123')
    expect(headers.get('Accept')).toBe('application/json')
  })

  it('maps 422 validation envelope into ApiClientError with field errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: null,
          message: 'Data yang dikirim tidak valid',
          errors: {
            email: ['Email wajib diisi'],
          },
          request_id: 'req_422',
        }),
        {
          status: 422,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    )

    await expect(
      apiClient.post('/auth/login', { email: '' }, { skipAuth: true }),
    ).rejects.toMatchObject({
      name: 'ApiClientError',
      kind: 'validation',
      status: 422,
      request_id: 'req_422',
      errors: { email: ['Email wajib diisi'] },
    })
  })

  it('clears sessionStorage token and triggers listener on 401', async () => {
    setAuthToken('expired_tok')
    const listener = vi.fn()
    setUnauthorizedListener(listener)

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: null,
          message: 'Unauthenticated',
          errors: {},
          request_id: 'req_401',
        }),
        {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    )

    await expect(apiClient.get('/me')).rejects.toBeInstanceOf(ApiClientError)
    expect(getAuthToken()).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('normalizes network failures into ApiClientError without leaking stack traces', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new TypeError('Failed to fetch'),
    )

    await expect(apiClient.get('/public/categories')).rejects.toMatchObject({
      kind: 'network',
      status: null,
      request_id: null,
    })
  })
})

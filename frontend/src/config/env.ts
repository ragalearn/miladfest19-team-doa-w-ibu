const DEFAULT_API_BASE_URL = 'http://127.0.0.1:8000/api'

function normalizeBaseUrl(rawUrl: string | undefined): string {
  const value = (rawUrl ?? DEFAULT_API_BASE_URL).trim()
  return value.replace(/\/+$/, '')
}

export const ENV = {
  API_BASE_URL: normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL),
  APP_ORIGIN: 'http://localhost:5173',
  ENABLE_DESIGN_BOARD:
    import.meta.env.DEV || import.meta.env.VITE_ENABLE_DESIGN_BOARD === 'true',
  AUTH_TOKEN_STORAGE_KEY: 'careerpath.auth.token',
  AUTH_USER_STORAGE_KEY: 'careerpath.auth.user',
  AUTH_STORAGE_TYPE: 'sessionStorage',
  SUPPORTS_CREDENTIALS: false,
} as const

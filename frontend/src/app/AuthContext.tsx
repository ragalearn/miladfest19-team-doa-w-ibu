import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { ApiClientError, authApi, setUnauthorizedListener } from '@/api'
import {
  clearAuthToken,
  getAuthToken,
  getStoredUser,
  setAuthToken,
  setStoredUser,
} from '@/lib/storage'
import type {
  AuthUser,
  LoginRequest,
  RegisterRequest,
  UserRole,
} from '@/types/auth'
import { AuthContext, type AuthContextValue, type AuthStatus } from './useAuth'

const DEV_PREVIEW_TOKEN_PREFIX = 'dev_preview_'

function unwrapMeUser(payload: AuthUser | { user: AuthUser }): AuthUser {
  if (payload && typeof payload === 'object' && 'user' in payload) {
    return payload.user
  }
  return payload
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(() => {
    const token = getAuthToken()
    if (!token) {
      return 'guest'
    }
    if (import.meta.env.DEV && token.startsWith(DEV_PREVIEW_TOKEN_PREFIX) && getStoredUser()) {
      return 'authenticated'
    }
    return 'loading'
  })

  const [user, setUser] = useState<AuthUser | null>(() =>
    getAuthToken() ? getStoredUser() : null,
  )

  const [isDevPreviewSession, setIsDevPreviewSession] = useState<boolean>(() => {
    if (!import.meta.env.DEV) {
      return false
    }
    const token = getAuthToken()
    return Boolean(token && token.startsWith(DEV_PREVIEW_TOKEN_PREFIX) && getStoredUser())
  })

  const applyGuestState = useCallback(() => {
    clearAuthToken()
    setUser(null)
    setStatus('guest')
    setIsDevPreviewSession(false)
  }, [])

  const applyAuthenticatedState = useCallback(
    (nextUser: AuthUser, token?: string, devPreview = false) => {
      if (token) {
        setAuthToken(token)
      }
      setStoredUser(nextUser)
      setUser(nextUser)
      setStatus('authenticated')
      setIsDevPreviewSession(devPreview)
    },
    [],
  )

  useEffect(() => {
    setUnauthorizedListener(() => {
      applyGuestState()
    })
    return () => setUnauthorizedListener(null)
  }, [applyGuestState])

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    const token = getAuthToken()
    if (!token) {
      applyGuestState()
      return null
    }

    if (import.meta.env.DEV && token.startsWith(DEV_PREVIEW_TOKEN_PREFIX)) {
      const previewUser = getStoredUser()
      if (previewUser) {
        setUser(previewUser)
        setStatus('authenticated')
        setIsDevPreviewSession(true)
        return previewUser
      }
    }

    setStatus('loading')
    try {
      const response = await authApi.getMe()
      const resolvedUser = unwrapMeUser(response.data)
      applyAuthenticatedState(resolvedUser, undefined, false)
      return resolvedUser
    } catch {
      applyGuestState()
      return null
    }
  }, [applyAuthenticatedState, applyGuestState])

  useEffect(() => {
    const token = getAuthToken()
    if (!token) {
      return
    }

    if (import.meta.env.DEV && token.startsWith(DEV_PREVIEW_TOKEN_PREFIX)) {
      return
    }

    const controller = new AbortController()
    authApi
      .getMe(controller.signal)
      .then((response) => {
        applyAuthenticatedState(unwrapMeUser(response.data), undefined, false)
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          applyGuestState()
        }
      })

    return () => controller.abort()
  }, [applyAuthenticatedState, applyGuestState])

  const login = useCallback(
    async (payload: LoginRequest): Promise<AuthUser> => {
      const response = await authApi.login(payload)
      const resolvedToken = response.data.access_token ?? response.data.token
      if (!resolvedToken) {
        throw new ApiClientError({
          kind: 'unexpected',
          status: null,
          message: 'Token autentikasi tidak diterima dari server.',
          errors: {},
          request_id: response.request_id,
        })
      }
      applyAuthenticatedState(response.data.user, resolvedToken, false)
      return response.data.user
    },
    [applyAuthenticatedState],
  )

  const register = useCallback(
    async (payload: RegisterRequest): Promise<AuthUser> => {
      const response = await authApi.register(payload)
      const resolvedToken = response.data.access_token ?? response.data.token
      if (resolvedToken) {
        applyAuthenticatedState(response.data.user, resolvedToken, false)
      }
      return response.data.user
    },
    [applyAuthenticatedState],
  )

  const logout = useCallback(async () => {
    const token = getAuthToken()
    const isPreview = Boolean(
      import.meta.env.DEV && token?.startsWith(DEV_PREVIEW_TOKEN_PREFIX),
    )
    if (token && !isPreview) {
      try {
        await authApi.logout()
      } catch {
        // Always revoke client session even if network call fails
      }
    }
    applyGuestState()
  }, [applyGuestState])

  const setDevPreviewRole = useMemo(() => {
    if (!import.meta.env.DEV) {
      return undefined
    }
    return (role: UserRole | 'guest') => {
      if (role === 'guest') {
        applyGuestState()
        return
      }
      const previewUser: AuthUser =
        role === 'admin'
          ? {
              id: 'dev-admin-1',
              display_name: 'Admin CareerPath',
              email: 'admin@contoh.id',
              role: 'admin',
              status: 'active',
              onboarding_completed: true,
            }
          : {
              id: 'dev-user-1',
              display_name: 'Rina',
              email: 'rina@contoh.id',
              role: 'user',
              status: 'active',
              onboarding_completed: true,
            }
      applyAuthenticatedState(
        previewUser,
        `${DEV_PREVIEW_TOKEN_PREFIX}${role}`,
        true,
      )
    }
  }, [applyAuthenticatedState, applyGuestState])

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      isAuthenticated: status === 'authenticated' && user !== null,
      isDevPreviewSession,
      login,
      register,
      logout,
      refreshUser,
      setDevPreviewRole,
    }),
    [
      isDevPreviewSession,
      login,
      logout,
      refreshUser,
      register,
      setDevPreviewRole,
      status,
      user,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

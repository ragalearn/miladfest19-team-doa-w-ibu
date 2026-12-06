import { apiClient } from '@/api/client'
import { API_ENDPOINTS } from '@/api/endpoints'
import type {
  AuthUser,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
} from '@/types/auth'

export const authApi = {
  login(payload: LoginRequest) {
    return apiClient.post<LoginResponse>(API_ENDPOINTS.AUTH.LOGIN, payload, {
      skipAuth: true,
      skipAuthErrorHandler: true,
    })
  },

  register(payload: RegisterRequest) {
    return apiClient.post<RegisterResponse>(API_ENDPOINTS.AUTH.REGISTER, payload, {
      skipAuth: true,
      skipAuthErrorHandler: true,
    })
  },

  logout() {
    return apiClient.post<null>(API_ENDPOINTS.AUTH.LOGOUT, undefined, {
      skipAuthErrorHandler: true,
    })
  },

  getMe(signal?: AbortSignal) {
    return apiClient.get<AuthUser | { user: AuthUser }>(API_ENDPOINTS.AUTH.ME, {
      signal,
    })
  },
} as const

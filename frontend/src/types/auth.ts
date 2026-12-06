import type { OpaqueId } from './api'

export type UserRole = 'user' | 'admin'
export type AccountStatus = 'active' | 'inactive' | 'suspended'

export interface AuthUser {
  id: OpaqueId
  display_name: string
  email: string
  role: UserRole
  status?: AccountStatus
  onboarding_completed?: boolean
}

export interface LoginRequest {
  email: string
  password: string
  device_name: string
}

export interface LoginResponse {
  token?: string
  access_token?: string
  token_type?: string
  expires_at?: string | null
  user: AuthUser
}

export interface RegisterRequest {
  display_name: string
  email: string
  password: string
  password_confirmation: string
}

export interface RegisterResponse {
  token?: string
  access_token?: string
  token_type?: string
  user: AuthUser
}

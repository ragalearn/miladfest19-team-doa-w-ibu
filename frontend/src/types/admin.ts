import type { OpaqueId } from './api'
import type { AccountStatus, UserRole } from './auth'
import type { PublicationStatus } from './taxonomy'

export interface AdminDashboardSummaryDto {
  counts: {
    published_occupations: number
    pending_reviews: number
    draft_items: number
    active_skills: number
  }
  pending_reviews: ReviewQueueItemDto[]
}

export interface ReviewQueueItemDto {
  id: OpaqueId
  entity_type: string
  entity_id: OpaqueId
  entity_name: string
  status: PublicationStatus
  submitted_by: string | null
  submitted_at: string | null
  reviewer_note: string | null
}

export interface DataSourceDto {
  id: OpaqueId
  source_name: string
  source_type: string
  url: string | null
  verified_at: string | null
  notes: string | null
  usage_count?: number
}

export interface AdminUserDto {
  id: OpaqueId
  display_name: string
  email: string
  role: UserRole
  status: AccountStatus
  created_at: string
}

export interface AuditLogDto {
  id: OpaqueId
  occurred_at: string
  actor_name: string
  action: string
  target_type: string
  target_id: OpaqueId | null
  result: string
  summary: string | null
}

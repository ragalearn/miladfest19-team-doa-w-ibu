import type { OpaqueId } from './api'
import type { PublicationStatus } from './taxonomy'

export type SkillClaimSource = 'self_reported' | 'assessed' | 'verified'

export type SkillGapStatus =
  | 'Sesuai'
  | 'Perlu Ditingkatkan'
  | 'Belum Dimiliki'
  | 'Belum Ada Informasi'
  | 'Data target belum tersedia'

export interface SkillDto {
  id: OpaqueId
  code: string | null
  name: string
  category: string | null
  description: string | null
  level_framework_ref?: string | null
  publication_status?: PublicationStatus
}

export interface AdminSkillListQuery {
  search?: string
  category?: string
  status?: PublicationStatus
  page?: number
  per_page?: number
}

export interface AdminSkillFormPayload {
  code: string
  name: string
  category: string | null
  description: string | null
  level_framework_ref: string | null
  publication_status?: PublicationStatus
}

export interface UserSkillDto {
  id?: OpaqueId
  skill_id: OpaqueId
  skill_name?: string
  level: number | null
  source: SkillClaimSource
}

export interface SkillGapItemDto {
  skill: {
    id: OpaqueId
    name: string
  }
  current_level: number | null
  target_level: number | null
  status: SkillGapStatus
  priority: string | null
  first_action: string | null
}

export interface LearningResourceReferenceDto {
  id: OpaqueId
  title: string
  resource_type: string | null
  provider: string | null
  url: string | null
  source_name: string | null
  verified_at: string | null
}

export interface SkillDevelopmentGuideDto {
  id: OpaqueId
  skill_id: OpaqueId
  skill_name: string
  target_level: number | null
  priority: string | null
  rationale: string | null
  learning_objective: string | null
  suggested_activity: string | null
  practice_task: string | null
  resources: LearningResourceReferenceDto[]
}

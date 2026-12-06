import type { OpaqueId } from './api'
import type { LearningResourceReferenceDto } from './skill'
import type { PublicationStatus } from './taxonomy'

export type RoadmapStageStatus = 'Belum Dimulai' | 'Sedang Berjalan' | 'Selesai'

export interface RoadmapStageDto {
  id: OpaqueId
  sequence: number
  title: string
  objective: string | null
  related_skills: Array<{
    id: OpaqueId
    name: string
  }>
  practice_activities: string[]
  education_note: string | null
  resources: LearningResourceReferenceDto[]
  status: RoadmapStageStatus
  estimated_duration_note?: string | null
}

export interface UserRoadmapDto {
  id: OpaqueId
  occupation: {
    id: OpaqueId
    slug: string
    name: string
  }
  title: string
  progress_summary: string
  stages: RoadmapStageDto[]
  created_at: string
  updated_at: string
}

export interface AdminRoadmapDto {
  id: OpaqueId
  occupation_id: OpaqueId
  occupation_name?: string | null
  occupation?: {
    id: OpaqueId
    code?: string | null
    name: string
  } | null
  title: string
  description: string | null
  version?: string | null
  stages_count?: number | null
  stages?: Array<{ id: OpaqueId }>
  source_name?: string | null
  publication_status: PublicationStatus | string
}

export interface AdminRoadmapListQuery {
  search?: string
  occupation_id?: OpaqueId
  status?: string
  page?: number
  per_page?: number
}

export interface AdminRoadmapFormPayload {
  occupation_id: OpaqueId
  title: string
  description?: string | null
  version?: string | null
  source_name?: string | null
  publication_status?: PublicationStatus
}

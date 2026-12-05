import type { OpaqueId } from './api'
import type { PublicationStatus } from './taxonomy'

export interface IndustryDto {
  id: OpaqueId
  code: string
  name: string
  description: string | null
  publication_status?: PublicationStatus
}

export interface WorkplaceTypeDto {
  id: OpaqueId
  industry_id: OpaqueId
  code: string
  name: string
  description: string | null
  publication_status?: PublicationStatus
}

export interface WorkplaceRecommendationDto {
  id: OpaqueId
  industry: string
  workplace_type: string
  relevance_reason: string | null
  typical_activities: string[]
  source_name: string | null
}

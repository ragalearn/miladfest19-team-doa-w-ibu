import type { OpaqueId } from './api'
import type { PublicationStatus } from './taxonomy'

export interface IndustryDto {
  id: OpaqueId
  code: string
  name: string
  description: string | null
  publication_status?: PublicationStatus | string
}

export interface WorkplaceTypeDto {
  id: OpaqueId
  industry_id: OpaqueId
  industry_name?: string | null
  industry?: {
    id: OpaqueId
    code?: string
    name: string
  } | null
  code: string
  name: string
  description: string | null
  publication_status?: PublicationStatus | string
}

export interface AdminWorkplaceListQuery {
  search?: string
  status?: string
  industry_id?: OpaqueId
  page?: number
  per_page?: number
}

export interface AdminIndustryFormPayload {
  code: string
  name: string
  description?: string | null
  publication_status?: PublicationStatus
}

export interface AdminWorkplaceTypeFormPayload {
  industry_id: OpaqueId
  code: string
  name: string
  description?: string | null
  publication_status?: PublicationStatus
}

export interface OccupationWorkplaceMappingDto {
  id: OpaqueId
  occupation_id: OpaqueId
  workplace_type_id: OpaqueId
  occupation?: {
    id: OpaqueId
    code?: string | null
    name: string
  } | null
  occupation_name?: string | null
  workplace_type?: {
    id: OpaqueId
    code?: string | null
    name: string
    industry_name?: string | null
  } | null
  workplace_type_name?: string | null
  industry_name?: string | null
  relevance_reason: string
  activity_example?: string | null
  source_id?: OpaqueId | null
  source_name?: string | null
  source?: {
    id: OpaqueId
    source_name: string
    source_url?: string | null
  } | null
  publication_status?: PublicationStatus | string
}

export interface AdminWorkplaceMappingQuery {
  search?: string
  occupation_id?: OpaqueId
  workplace_type_id?: OpaqueId
  page?: number
  per_page?: number
}

export interface AdminWorkplaceMappingPayload {
  occupation_id: OpaqueId
  workplace_type_id: OpaqueId
  relevance_reason: string
  activity_example?: string | null
  source_id?: OpaqueId | null
  source_name?: string | null
}

export interface WorkplaceRecommendationDto {
  id: OpaqueId
  industry: string
  workplace_type: string
  relevance_reason: string | null
  typical_activities: string[]
  source_name: string | null
}

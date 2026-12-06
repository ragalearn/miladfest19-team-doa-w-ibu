import type { OpaqueId } from './api'
import type { PublicationStatus } from './taxonomy'

export type EducationRelationshipType = 'Formal' | 'Relevant' | 'Alternative'

export interface EducationOccupationRef {
  id: OpaqueId
  name: string
  relationship_type?: EducationRelationshipType
}

export interface EducationProgramDto {
  id: OpaqueId
  code: string | null
  level: string
  field: string
  program_name: string
  institution?: string | null
  description: string | null
  related_occupations?: EducationOccupationRef[]
  occupation_names?: string[]
  source_name?: string | null
  source_url?: string | null
  verified_at?: string | null
  publication_status?: PublicationStatus | string
}

export interface AdminEducationListQuery {
  search?: string
  level?: string
  status?: string
  page?: number
  per_page?: number
}

export interface AdminEducationFormPayload {
  code?: string | null
  level: string
  field: string
  program_name: string
  institution?: string | null
  description?: string | null
  occupation_ids?: OpaqueId[]
  source_name?: string | null
  source_url?: string | null
  verified_at?: string | null
  publication_status?: PublicationStatus
}

export interface EducationPathDto {
  id: OpaqueId
  education_program_id: OpaqueId
  program_name: string
  level: string
  relationship_type: EducationRelationshipType
  is_mandatory: boolean
  description: string | null
  rationale: string | null
  source_name: string | null
  verified_at: string | null
}

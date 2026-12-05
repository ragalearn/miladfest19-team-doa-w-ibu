import type { OpaqueId } from './api'
import type { PublicationStatus } from './taxonomy'

export type EducationRelationshipType = 'Formal' | 'Relevant' | 'Alternative'

export interface EducationProgramDto {
  id: OpaqueId
  code: string
  level: string
  field: string
  program_name: string
  description: string | null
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

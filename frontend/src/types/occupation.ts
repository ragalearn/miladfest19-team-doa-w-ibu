import type { OpaqueId } from './api'
import type { PublicationStatus } from './taxonomy'

export type RequirementKind = 'Required' | 'Recommended'
export type RequirementEvaluationStatus =
  | 'Terpenuhi'
  | 'Belum Terpenuhi'
  | 'Belum Ada Informasi'

export interface OccupationCategoryRef {
  id: OpaqueId
  name: string
  slug?: string
}

export interface OccupationSummaryDto {
  id: OpaqueId
  code?: string
  slug: string
  name: string
  category: OccupationCategoryRef | null
  subcategory?: OccupationCategoryRef | null
  group?: OccupationCategoryRef | null
  group_id?: OpaqueId
  short_description: string | null
  activity_summary: string | null
  workplace_summary: string | null
  source_name?: string | null
  sources?: OccupationSourceVerificationDto[]
  publication_status?: PublicationStatus
}

export interface OccupationSkillRequirementDto {
  id: OpaqueId
  skill_id: OpaqueId
  skill_name: string
  requirement_type: RequirementKind
  target_level: number | null
  priority: string | null
  rationale: string | null
  source_name?: string | null
  source_url?: string | null
  verified_at?: string | null
}

export interface OccupationEducationRequirementDto {
  id: OpaqueId
  education_program_id: OpaqueId
  program_name: string
  education_level: string | null
  relationship_type: 'Formal' | 'Relevant' | 'Alternative'
  is_mandatory: boolean
  requirement_type?: RequirementKind
  rationale: string | null
  source_name?: string | null
  source_url?: string | null
  verified_at?: string | null
}

export interface OccupationRegulationNoteDto {
  is_regulated: boolean
  summary: string | null
  source_name: string | null
  source_url: string | null
  verified_at: string | null
}

export interface OccupationSourceVerificationDto {
  source_name: string
  source_type: string | null
  source_url: string | null
  verified_at: string | null
}

export interface OccupationDetailDto {
  id: OpaqueId
  code: string | null
  slug: string
  name: string
  summary: string | null
  description: string | null
  category: OccupationCategoryRef | null
  subcategory: OccupationCategoryRef | null
  group: OccupationCategoryRef | null
  activities: string[]
  responsibilities: string[]
  workplace_summary: string | null
  education_requirements: OccupationEducationRequirementDto[]
  skill_requirements: OccupationSkillRequirementDto[]
  experience_notes: string | null
  development_summary: string | null
  regulation_note: OccupationRegulationNoteDto | null
  related_occupations: OccupationSummaryDto[]
  sources: OccupationSourceVerificationDto[]
  publication_status?: PublicationStatus
}

export interface ProfessionListQuery {
  search?: string
  category_id?: OpaqueId
  subcategory_id?: OpaqueId
  group_id?: OpaqueId
  page?: number
  per_page?: number
}

export interface AdminOccupationSourceInput {
  source_name: string
  source_type?: string | null
  source_url?: string | null
  verified_at?: string | null
}

export interface AdminOccupationFormPayload {
  code: string
  slug: string
  name: string
  summary: string | null
  description: string | null
  category_id: OpaqueId
  subcategory_id: OpaqueId
  group_id: OpaqueId
  activities: string[]
  responsibilities: string[]
  workplace_summary: string | null
  sources: AdminOccupationSourceInput[]
  publication_status: 'Draft' | 'Review'
}

export interface OccupationExperienceRequirementDto {
  id: OpaqueId
  description: string
  requirement_type: RequirementKind
  rationale?: string | null
  source_name: string | null
  source_url?: string | null
  verified_at?: string | null
}

export interface OccupationRequirementsDto {
  occupation?: {
    id: OpaqueId
    code?: string | null
    name: string
    publication_status?: PublicationStatus
  }
  education_requirements: OccupationEducationRequirementDto[]
  skill_requirements: OccupationSkillRequirementDto[]
  experience_requirements: OccupationExperienceRequirementDto[]
  experience_notes?: string | null
}

export interface AdminOccupationEducationRequirementInput {
  id?: OpaqueId
  education_program_id?: OpaqueId | null
  program_name: string
  education_level: string | null
  relationship_type: 'Formal' | 'Relevant' | 'Alternative'
  requirement_type: RequirementKind
  is_mandatory: boolean
  rationale: string | null
  source_name: string | null
  source_url?: string | null
  verified_at?: string | null
}

export interface AdminOccupationSkillRequirementInput {
  id?: OpaqueId
  skill_id?: OpaqueId | null
  skill_name: string
  requirement_type: RequirementKind
  target_level: number | null
  priority: string | null
  rationale: string | null
  source_name: string | null
  source_url?: string | null
  verified_at?: string | null
}

export interface AdminOccupationExperienceRequirementInput {
  id?: OpaqueId
  description: string
  requirement_type: RequirementKind
  rationale?: string | null
  source_name: string | null
  source_url?: string | null
  verified_at?: string | null
}

export interface AdminOccupationRequirementsPayload {
  education_requirements: AdminOccupationEducationRequirementInput[]
  skill_requirements: AdminOccupationSkillRequirementInput[]
  experience_requirements: AdminOccupationExperienceRequirementInput[]
  experience_notes?: string | null
}

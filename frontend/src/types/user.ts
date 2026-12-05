import type { OpaqueId } from './api'
import type { OccupationSummaryDto, RequirementEvaluationStatus } from './occupation'
import type { SkillGapItemDto, UserSkillDto } from './skill'

export interface UserEducationInput {
  id?: OpaqueId
  level: string
  field: string
  institution?: string | null
}

export interface UserExperienceDto {
  id?: OpaqueId
  experience_type: string
  title: string
  organization?: string | null
  description: string | null
  started_at?: string | null
  ended_at?: string | null
}

export interface UserProfileDto {
  display_name: string
  education_status: string | null
  field_of_study: string | null
  age_range: string | null
  location: string | null
  educations: UserEducationInput[]
  skills: UserSkillDto[]
  experiences: UserExperienceDto[]
  interests: string[]
  work_preferences: string[]
}

export interface ExplorationSessionRequest {
  activity_preferences: string[]
  category_id?: OpaqueId | null
  subcategory_id?: OpaqueId | null
  group_id?: OpaqueId | null
  search?: string | null
  explore_all?: boolean
  undecided?: boolean
}

export interface ExplorationSessionResponse {
  session_id: OpaqueId
  created_at: string
  filter_summary: Record<string, unknown>
  results: OccupationSummaryDto[]
}

export interface MatchingInputSnapshot {
  education: UserEducationInput[]
  skills: UserSkillDto[]
  experiences: UserExperienceDto[]
  interests: string[]
  work_preferences: string[]
  location?: string | null
}

export interface MatchingRequirementCheck {
  requirement_label: string
  status: RequirementEvaluationStatus
  note?: string | null
}

export interface MatchingResultItem {
  occupation: {
    id: OpaqueId
    slug?: string
    name: string
  }
  relevance_label: string
  relevance_score: number | null
  reasons: string[]
  supporting_skills: string[]
  gaps: string[]
  requirement_status: MatchingRequirementCheck[]
}

export interface MatchingRunResponse {
  run_id: OpaqueId
  algorithm_version: string
  created_at?: string
  completeness?: {
    is_sufficient: boolean
    warnings: string[]
  }
  results: MatchingResultItem[]
}

export interface ReadinessAnalysisResponse {
  readiness_id: OpaqueId
  occupation: {
    id: OpaqueId
    slug?: string
    name: string
  }
  summary: string
  supporting_education: string[]
  supporting_skills: string[]
  supporting_experience: string[]
  gaps: SkillGapItemDto[]
  requirement_status: MatchingRequirementCheck[]
  unknown_confirmations: string[]
}

export interface SkillGapAnalysisResponse {
  analysis_id: OpaqueId
  occupation: {
    id: OpaqueId
    slug?: string
    name: string
  }
  items: SkillGapItemDto[]
}

export interface SavedCareerDto {
  id: OpaqueId
  occupation: OccupationSummaryDto
  saved_at: string
}

export type AnalysisHistoryType = 'eksplorasi' | 'readiness' | 'matching' | 'skill_gap'

export interface AnalysisSnapshotDto {
  id: OpaqueId
  type: AnalysisHistoryType
  created_at: string
  input_summary: string
  algorithm_version: string | null
  target_route_id?: OpaqueId | null
}

export interface AiCitationRef {
  label: string
  route: string
}

export interface AiMessageDto {
  id: OpaqueId
  sender: 'user' | 'assistant'
  content: string
  citations?: AiCitationRef[]
  provider_status?: string | null
  created_at: string
}

export interface AiConversationDto {
  conversation_id: OpaqueId
  title: string
  context_type: string | null
  context_id: OpaqueId | null
  messages?: AiMessageDto[]
  created_at: string
}

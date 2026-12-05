import { apiClient } from '@/api/client'
import { API_ENDPOINTS } from '@/api/endpoints'
import type { OpaqueId, PaginationMeta } from '@/types/api'
import type { RoadmapStageStatus, UserRoadmapDto } from '@/types/roadmap'
import type { UserSkillDto } from '@/types/skill'
import type {
  AiConversationDto,
  AiMessageDto,
  AnalysisSnapshotDto,
  ExplorationSessionRequest,
  ExplorationSessionResponse,
  MatchingInputSnapshot,
  MatchingRunResponse,
  ReadinessAnalysisResponse,
  SavedCareerDto,
  SkillGapAnalysisResponse,
  UserExperienceDto,
  UserProfileDto,
} from '@/types/user'

export const userApi = {
  getProfile(signal?: AbortSignal) {
    return apiClient.get<UserProfileDto>(API_ENDPOINTS.USER.PROFILE, { signal })
  },

  updateProfile(payload: Partial<UserProfileDto>) {
    return apiClient.put<UserProfileDto>(API_ENDPOINTS.USER.PROFILE, payload)
  },

  getSkills(signal?: AbortSignal) {
    return apiClient.get<UserSkillDto[]>(API_ENDPOINTS.USER.SKILLS, { signal })
  },

  addSkill(payload: Omit<UserSkillDto, 'id' | 'skill_name'>) {
    return apiClient.post<UserSkillDto>(API_ENDPOINTS.USER.SKILLS, payload)
  },

  updateSkill(
    userSkillId: OpaqueId,
    payload: Pick<UserSkillDto, 'level' | 'source'>,
  ) {
    return apiClient.put<UserSkillDto>(
      API_ENDPOINTS.USER.SKILL_BY_ID(userSkillId),
      payload,
    )
  },

  deleteSkill(userSkillId: OpaqueId) {
    return apiClient.delete<null>(API_ENDPOINTS.USER.SKILL_BY_ID(userSkillId))
  },

  getExperiences(signal?: AbortSignal) {
    return apiClient.get<UserExperienceDto[]>(API_ENDPOINTS.USER.EXPERIENCES, {
      signal,
    })
  },

  createExperience(payload: Omit<UserExperienceDto, 'id'>) {
    return apiClient.post<UserExperienceDto>(
      API_ENDPOINTS.USER.EXPERIENCES,
      payload,
    )
  },

  createExplorationSession(payload: ExplorationSessionRequest) {
    return apiClient.post<ExplorationSessionResponse>(
      API_ENDPOINTS.USER.EXPLORATION_SESSIONS,
      payload,
    )
  },

  getExplorationResults(sessionId: OpaqueId, signal?: AbortSignal) {
    return apiClient.get<ExplorationSessionResponse>(
      API_ENDPOINTS.USER.EXPLORATION_RESULTS(sessionId),
      { signal },
    )
  },

  createMatchingRun(inputSnapshot: MatchingInputSnapshot) {
    return apiClient.post<MatchingRunResponse>(API_ENDPOINTS.USER.MATCHING_RUNS, {
      input_snapshot: inputSnapshot,
    })
  },

  getMatchingRun(runId: OpaqueId, signal?: AbortSignal) {
    return apiClient.get<MatchingRunResponse>(
      API_ENDPOINTS.USER.MATCHING_RUN_BY_ID(runId),
      { signal },
    )
  },

  createReadinessAnalysis(occupationId: OpaqueId, sourceRunId?: OpaqueId) {
    return apiClient.post<ReadinessAnalysisResponse>(
      API_ENDPOINTS.USER.READINESS_ANALYSES,
      {
        occupation_id: occupationId,
        source_run_id: sourceRunId,
      },
    )
  },

  createSkillGapAnalysis(occupationId: OpaqueId, sourceRunId?: OpaqueId) {
    return apiClient.post<SkillGapAnalysisResponse>(
      API_ENDPOINTS.USER.SKILL_GAP_ANALYSES,
      {
        occupation_id: occupationId,
        source_run_id: sourceRunId,
      },
    )
  },

  getRoadmaps(signal?: AbortSignal) {
    return apiClient.get<UserRoadmapDto[]>(API_ENDPOINTS.USER.ROADMAPS, { signal })
  },

  createRoadmap(occupationId: OpaqueId, sourceAnalysisId?: OpaqueId) {
    return apiClient.post<UserRoadmapDto>(API_ENDPOINTS.USER.ROADMAPS, {
      occupation_id: occupationId,
      source_analysis_id: sourceAnalysisId,
    })
  },

  getRoadmapDetail(roadmapId: OpaqueId, signal?: AbortSignal) {
    return apiClient.get<UserRoadmapDto>(
      API_ENDPOINTS.USER.ROADMAP_BY_ID(roadmapId),
      { signal },
    )
  },

  updateRoadmapStageStatus(
    roadmapId: OpaqueId,
    stageId: OpaqueId,
    status: RoadmapStageStatus,
  ) {
    return apiClient.patch<{
      roadmap_id: OpaqueId
      stage_id: OpaqueId
      status: RoadmapStageStatus
      updated_at: string
    }>(API_ENDPOINTS.USER.ROADMAP_STAGE(roadmapId, stageId), { status })
  },

  getSavedCareers(page = 1, perPage = 20, signal?: AbortSignal) {
    return apiClient.get<SavedCareerDto[], PaginationMeta>(
      API_ENDPOINTS.USER.SAVED_CAREERS,
      {
        params: { page, per_page: perPage },
        signal,
      },
    )
  },

  saveCareer(occupationId: OpaqueId) {
    return apiClient.post<SavedCareerDto>(API_ENDPOINTS.USER.SAVED_CAREERS, {
      occupation_id: occupationId,
    })
  },

  removeSavedCareer(occupationId: OpaqueId) {
    return apiClient.delete<null>(
      API_ENDPOINTS.USER.SAVED_CAREER_BY_OCCUPATION(occupationId),
    )
  },

  getAnalysisHistory(
    params?: {
      type?: string
      date_from?: string
      date_to?: string
      page?: number
      per_page?: number
    },
    signal?: AbortSignal,
  ) {
    return apiClient.get<AnalysisSnapshotDto[], PaginationMeta>(
      API_ENDPOINTS.USER.ANALYSIS_HISTORY,
      { params, signal },
    )
  },

  getAnalysisSnapshot(snapshotId: OpaqueId, signal?: AbortSignal) {
    return apiClient.get<AnalysisSnapshotDto>(
      API_ENDPOINTS.USER.ANALYSIS_HISTORY_DETAIL(snapshotId),
      { signal },
    )
  },

  createAiConversation(payload?: {
    context_type?: string
    context_id?: OpaqueId
    title?: string
  }) {
    return apiClient.post<AiConversationDto>(
      API_ENDPOINTS.USER.AI_CONVERSATIONS,
      payload ?? {},
    )
  },

  getAiConversations(signal?: AbortSignal) {
    return apiClient.get<AiConversationDto[]>(API_ENDPOINTS.USER.AI_CONVERSATIONS, {
      signal,
    })
  },

  getAiConversation(conversationId: OpaqueId, signal?: AbortSignal) {
    return apiClient.get<AiConversationDto>(
      API_ENDPOINTS.USER.AI_CONVERSATION_BY_ID(conversationId),
      { signal },
    )
  },

  sendAiMessage(conversationId: OpaqueId, message: string) {
    return apiClient.post<{
      user_message: AiMessageDto
      assistant_answer: AiMessageDto
    }>(API_ENDPOINTS.USER.AI_CONVERSATION_MESSAGES(conversationId), { message })
  },
} as const

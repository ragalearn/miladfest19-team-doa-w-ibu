import { apiClient } from '@/api/client'
import { API_ENDPOINTS } from '@/api/endpoints'
import type {
  AdminDashboardSummaryDto,
  AdminUserDto,
  AuditLogDto,
  DataSourceDto,
  ReviewQueueItemDto,
} from '@/types/admin'
import type { OpaqueId, PaginationMeta } from '@/types/api'
import type { AccountStatus } from '@/types/auth'
import type {
  AdminEducationFormPayload,
  AdminEducationListQuery,
  EducationProgramDto,
} from '@/types/education'
import type {
  AdminOccupationFormPayload,
  AdminOccupationRequirementsPayload,
  OccupationDetailDto,
  OccupationRequirementsDto,
  OccupationSummaryDto,
} from '@/types/occupation'
import type {
  AdminRoadmapDto,
  AdminRoadmapFormPayload,
  AdminRoadmapListQuery,
} from '@/types/roadmap'
import type {
  AdminSkillFormPayload,
  AdminSkillListQuery,
  SkillDto,
} from '@/types/skill'
import type {
  AdminCategoryPayload,
  AdminOccupationGroupPayload,
  AdminSubcategoryPayload,
  CategoryDto,
  OccupationGroupDto,
  SubcategoryDto,
} from '@/types/taxonomy'
import type {
  AdminIndustryFormPayload,
  AdminWorkplaceListQuery,
  AdminWorkplaceMappingPayload,
  AdminWorkplaceMappingQuery,
  AdminWorkplaceTypeFormPayload,
  IndustryDto,
  OccupationWorkplaceMappingDto,
  WorkplaceTypeDto,
} from '@/types/workplace'

export const adminApi = {
  getDashboard(signal?: AbortSignal) {
    return apiClient.get<AdminDashboardSummaryDto>(API_ENDPOINTS.ADMIN.DASHBOARD, {
      signal,
    })
  },

  getCategories(
    params?:
      | string
      | {
          search?: string
          publication_status?: string
          page?: number
          per_page?: number
        },
    signal?: AbortSignal,
  ) {
    const normalizedParams =
      typeof params === 'string'
        ? { search: params, per_page: 20 }
        : { per_page: 20, ...params }

    return apiClient.get<CategoryDto[], PaginationMeta>(
      API_ENDPOINTS.ADMIN.CATEGORIES,
      {
        params: normalizedParams,
        signal,
      },
    )
  },

  createCategory(payload: AdminCategoryPayload) {
    return apiClient.post<CategoryDto>(API_ENDPOINTS.ADMIN.CATEGORIES, payload)
  },

  updateCategory(id: OpaqueId, payload: Partial<AdminCategoryPayload>) {
    return apiClient.put<CategoryDto>(
      API_ENDPOINTS.ADMIN.CATEGORY_BY_ID(id),
      payload,
    )
  },

  archiveCategory(id: OpaqueId) {
    return apiClient.post<CategoryDto>(API_ENDPOINTS.ADMIN.CATEGORY_ARCHIVE(id))
  },

  getSubcategories(
    params?: {
      search?: string
      category_id?: OpaqueId
      parent_id?: OpaqueId
      publication_status?: string
      page?: number
      per_page?: number
    },
    signal?: AbortSignal,
  ) {
    return apiClient.get<SubcategoryDto[], PaginationMeta>(
      API_ENDPOINTS.ADMIN.SUBCATEGORIES,
      {
        params: { per_page: 20, ...params },
        signal,
      },
    )
  },

  createSubcategory(payload: AdminSubcategoryPayload) {
    return apiClient.post<SubcategoryDto>(
      API_ENDPOINTS.ADMIN.SUBCATEGORIES,
      payload,
    )
  },

  updateSubcategory(id: OpaqueId, payload: Partial<AdminSubcategoryPayload>) {
    return apiClient.put<SubcategoryDto>(
      API_ENDPOINTS.ADMIN.SUBCATEGORY_BY_ID(id),
      payload,
    )
  },

  getOccupationGroups(
    params?: {
      search?: string
      subcategory_id?: OpaqueId
      category_id?: OpaqueId
      publication_status?: string
      page?: number
      per_page?: number
    },
    signal?: AbortSignal,
  ) {
    return apiClient.get<OccupationGroupDto[], PaginationMeta>(
      API_ENDPOINTS.ADMIN.OCCUPATION_GROUPS,
      {
        params: { per_page: 20, ...params },
        signal,
      },
    )
  },

  createOccupationGroup(payload: AdminOccupationGroupPayload) {
    return apiClient.post<OccupationGroupDto>(
      API_ENDPOINTS.ADMIN.OCCUPATION_GROUPS,
      payload,
    )
  },

  updateOccupationGroup(
    id: OpaqueId,
    payload: Partial<AdminOccupationGroupPayload>,
  ) {
    return apiClient.put<OccupationGroupDto>(
      API_ENDPOINTS.ADMIN.OCCUPATION_GROUP_BY_ID(id),
      payload,
    )
  },

  getOccupations(
    params?: { search?: string; status?: string; page?: number; per_page?: number },
    signal?: AbortSignal,
  ) {
    return apiClient.get<OccupationSummaryDto[], PaginationMeta>(
      API_ENDPOINTS.ADMIN.OCCUPATIONS,
      { params: { per_page: 20, ...params }, signal },
    )
  },

  getOccupationDetail(id: OpaqueId, signal?: AbortSignal) {
    return apiClient.get<OccupationDetailDto>(
      API_ENDPOINTS.ADMIN.OCCUPATION_BY_ID(id),
      { signal },
    )
  },

  createOccupation(payload: AdminOccupationFormPayload) {
    return apiClient.post<OccupationDetailDto>(
      API_ENDPOINTS.ADMIN.OCCUPATIONS,
      payload,
    )
  },

  updateOccupation(id: OpaqueId, payload: AdminOccupationFormPayload) {
    return apiClient.put<OccupationDetailDto>(
      API_ENDPOINTS.ADMIN.OCCUPATION_BY_ID(id),
      payload,
    )
  },

  archiveOccupation(id: OpaqueId) {
    return apiClient.post<OccupationDetailDto>(
      API_ENDPOINTS.ADMIN.OCCUPATION_ARCHIVE(id),
    )
  },

  getOccupationRequirements(id: OpaqueId, signal?: AbortSignal) {
    return apiClient.get<OccupationRequirementsDto>(
      API_ENDPOINTS.ADMIN.OCCUPATION_REQUIREMENTS(id),
      { signal },
    )
  },

  updateOccupationRequirements(
    id: OpaqueId,
    payload: AdminOccupationRequirementsPayload,
  ) {
    return apiClient.put<OccupationRequirementsDto>(
      API_ENDPOINTS.ADMIN.OCCUPATION_REQUIREMENTS(id),
      payload,
    )
  },

  getSkills(params?: AdminSkillListQuery, signal?: AbortSignal) {
    return apiClient.get<SkillDto[], PaginationMeta>(API_ENDPOINTS.ADMIN.SKILLS, {
      params: { per_page: 20, ...params },
      signal,
    })
  },

  getSkillDetail(id: OpaqueId, signal?: AbortSignal) {
    return apiClient.get<SkillDto>(API_ENDPOINTS.ADMIN.SKILL_BY_ID(id), {
      signal,
    })
  },

  createSkill(payload: AdminSkillFormPayload) {
    return apiClient.post<SkillDto>(API_ENDPOINTS.ADMIN.SKILLS, payload)
  },

  updateSkill(id: OpaqueId, payload: AdminSkillFormPayload) {
    return apiClient.put<SkillDto>(API_ENDPOINTS.ADMIN.SKILL_BY_ID(id), payload)
  },

  getEducationPrograms(params?: AdminEducationListQuery, signal?: AbortSignal) {
    return apiClient.get<EducationProgramDto[], PaginationMeta>(
      API_ENDPOINTS.ADMIN.EDUCATION_PROGRAMS,
      {
        params: { per_page: 20, ...params },
        signal,
      },
    )
  },

  getEducationProgramDetail(id: OpaqueId, signal?: AbortSignal) {
    return apiClient.get<EducationProgramDto>(
      API_ENDPOINTS.ADMIN.EDUCATION_PROGRAM_BY_ID(id),
      { signal },
    )
  },

  createEducationProgram(payload: AdminEducationFormPayload) {
    return apiClient.post<EducationProgramDto>(
      API_ENDPOINTS.ADMIN.EDUCATION_PROGRAMS,
      payload,
    )
  },

  updateEducationProgram(
    id: OpaqueId,
    payload: Partial<AdminEducationFormPayload>,
  ) {
    return apiClient.put<EducationProgramDto>(
      API_ENDPOINTS.ADMIN.EDUCATION_PROGRAM_BY_ID(id),
      payload,
    )
  },

  getIndustries(params?: AdminWorkplaceListQuery, signal?: AbortSignal) {
    return apiClient.get<IndustryDto[], PaginationMeta>(
      API_ENDPOINTS.ADMIN.INDUSTRIES,
      { params: { per_page: 20, ...params }, signal },
    )
  },

  createIndustry(payload: AdminIndustryFormPayload) {
    return apiClient.post<IndustryDto>(API_ENDPOINTS.ADMIN.INDUSTRIES, payload)
  },

  updateIndustry(id: OpaqueId, payload: Partial<AdminIndustryFormPayload>) {
    return apiClient.put<IndustryDto>(
      API_ENDPOINTS.ADMIN.INDUSTRY_BY_ID(id),
      payload,
    )
  },

  getWorkplaceTypes(params?: AdminWorkplaceListQuery, signal?: AbortSignal) {
    return apiClient.get<WorkplaceTypeDto[], PaginationMeta>(
      API_ENDPOINTS.ADMIN.WORKPLACE_TYPES,
      { params: { per_page: 20, ...params }, signal },
    )
  },

  createWorkplaceType(payload: AdminWorkplaceTypeFormPayload) {
    return apiClient.post<WorkplaceTypeDto>(
      API_ENDPOINTS.ADMIN.WORKPLACE_TYPES,
      payload,
    )
  },

  updateWorkplaceType(
    id: OpaqueId,
    payload: Partial<AdminWorkplaceTypeFormPayload>,
  ) {
    return apiClient.put<WorkplaceTypeDto>(
      API_ENDPOINTS.ADMIN.WORKPLACE_TYPE_BY_ID(id),
      payload,
    )
  },

  getWorkplaceMappings(
    params?: AdminWorkplaceMappingQuery,
    signal?: AbortSignal,
  ) {
    return apiClient.get<OccupationWorkplaceMappingDto[], PaginationMeta>(
      API_ENDPOINTS.ADMIN.OCCUPATION_WORKPLACE_MAPPINGS,
      { params: { per_page: 20, ...params }, signal },
    )
  },

  createWorkplaceMapping(payload: AdminWorkplaceMappingPayload) {
    return apiClient.post<OccupationWorkplaceMappingDto>(
      API_ENDPOINTS.ADMIN.OCCUPATION_WORKPLACE_MAPPINGS,
      payload,
    )
  },

  updateWorkplaceMapping(
    id: OpaqueId,
    payload: Partial<AdminWorkplaceMappingPayload>,
  ) {
    return apiClient.put<OccupationWorkplaceMappingDto>(
      API_ENDPOINTS.ADMIN.OCCUPATION_WORKPLACE_MAPPING_BY_ID(id),
      payload,
    )
  },

  deleteWorkplaceMapping(id: OpaqueId) {
    return apiClient.delete<null>(
      API_ENDPOINTS.ADMIN.OCCUPATION_WORKPLACE_MAPPING_BY_ID(id),
    )
  },

  getRoadmaps(params?: AdminRoadmapListQuery, signal?: AbortSignal) {
    return apiClient.get<AdminRoadmapDto[], PaginationMeta>(
      API_ENDPOINTS.ADMIN.ROADMAPS,
      { params: { per_page: 20, ...params }, signal },
    )
  },

  getRoadmapDetail(id: OpaqueId, signal?: AbortSignal) {
    return apiClient.get<AdminRoadmapDto>(API_ENDPOINTS.ADMIN.ROADMAP_BY_ID(id), {
      signal,
    })
  },

  createRoadmap(payload: AdminRoadmapFormPayload) {
    return apiClient.post<AdminRoadmapDto>(API_ENDPOINTS.ADMIN.ROADMAPS, payload)
  },

  updateRoadmap(id: OpaqueId, payload: Partial<AdminRoadmapFormPayload>) {
    return apiClient.put<AdminRoadmapDto>(
      API_ENDPOINTS.ADMIN.ROADMAP_BY_ID(id),
      payload,
    )
  },

  getDataSources(signal?: AbortSignal) {
    return apiClient.get<DataSourceDto[], PaginationMeta>(
      API_ENDPOINTS.ADMIN.DATA_SOURCES,
      { signal },
    )
  },

  getReviews(signal?: AbortSignal) {
    return apiClient.get<ReviewQueueItemDto[], PaginationMeta>(
      API_ENDPOINTS.ADMIN.REVIEWS,
      { signal },
    )
  },

  submitReview(entityType: string, reviewId: OpaqueId, note?: string) {
    return apiClient.post<ReviewQueueItemDto>(
      API_ENDPOINTS.ADMIN.REVIEW_SUBMIT(entityType, reviewId),
      { note },
    )
  },

  approveReview(reviewId: OpaqueId, note?: string) {
    return apiClient.post<ReviewQueueItemDto>(
      API_ENDPOINTS.ADMIN.REVIEW_APPROVE(reviewId),
      { note },
    )
  },

  publishReview(entityType: string, reviewId: OpaqueId, note?: string) {
    return apiClient.post<ReviewQueueItemDto>(
      API_ENDPOINTS.ADMIN.REVIEW_PUBLISH(entityType, reviewId),
      { note },
    )
  },

  returnReview(reviewId: OpaqueId, note: string) {
    return apiClient.post<ReviewQueueItemDto>(
      API_ENDPOINTS.ADMIN.REVIEW_RETURN(reviewId),
      { note },
    )
  },

  archiveReview(reviewId: OpaqueId, note?: string) {
    return apiClient.post<ReviewQueueItemDto>(
      API_ENDPOINTS.ADMIN.REVIEW_ARCHIVE(reviewId),
      { note },
    )
  },

  getUsers(params?: { search?: string; page?: number }, signal?: AbortSignal) {
    return apiClient.get<AdminUserDto[], PaginationMeta>(
      API_ENDPOINTS.ADMIN.USERS,
      { params: { per_page: 20, ...params }, signal },
    )
  },

  updateUserStatus(userId: OpaqueId, status: AccountStatus, reason?: string) {
    return apiClient.put<AdminUserDto>(API_ENDPOINTS.ADMIN.USER_STATUS(userId), {
      status,
      reason,
    })
  },

  getAuditLogs(params?: { page?: number }, signal?: AbortSignal) {
    return apiClient.get<AuditLogDto[], PaginationMeta>(
      API_ENDPOINTS.ADMIN.AUDIT_LOGS,
      { params: { per_page: 20, ...params }, signal },
    )
  },
} as const

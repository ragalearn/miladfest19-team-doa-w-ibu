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
import type { OccupationDetailDto, OccupationSummaryDto } from '@/types/occupation'
import type {
  AdminRoadmapDto,
  AdminRoadmapFormPayload,
  AdminRoadmapListQuery,
} from '@/types/roadmap'
import type { SkillDto } from '@/types/skill'
import type { CategoryDto } from '@/types/taxonomy'

export const adminApi = {
  getDashboard(signal?: AbortSignal) {
    return apiClient.get<AdminDashboardSummaryDto>(API_ENDPOINTS.ADMIN.DASHBOARD, {
      signal,
    })
  },

  getCategories(search?: string, signal?: AbortSignal) {
    return apiClient.get<CategoryDto[], PaginationMeta>(
      API_ENDPOINTS.ADMIN.CATEGORIES,
      {
        params: { search, per_page: 20 },
        signal,
      },
    )
  },

  createCategory(payload: Partial<CategoryDto>) {
    return apiClient.post<CategoryDto>(API_ENDPOINTS.ADMIN.CATEGORIES, payload)
  },

  updateCategory(id: OpaqueId, payload: Partial<CategoryDto>) {
    return apiClient.put<CategoryDto>(
      API_ENDPOINTS.ADMIN.CATEGORY_BY_ID(id),
      payload,
    )
  },

  archiveCategory(id: OpaqueId) {
    return apiClient.post<CategoryDto>(API_ENDPOINTS.ADMIN.CATEGORY_ARCHIVE(id))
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

  archiveOccupation(id: OpaqueId) {
    return apiClient.post<OccupationDetailDto>(
      API_ENDPOINTS.ADMIN.OCCUPATION_ARCHIVE(id),
    )
  },

  getSkills(params?: { search?: string; page?: number }, signal?: AbortSignal) {
    return apiClient.get<SkillDto[], PaginationMeta>(API_ENDPOINTS.ADMIN.SKILLS, {
      params: { per_page: 20, ...params },
      signal,
    })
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

  approveReview(reviewId: OpaqueId, note?: string) {
    return apiClient.post<ReviewQueueItemDto>(
      API_ENDPOINTS.ADMIN.REVIEW_APPROVE(reviewId),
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
    return apiClient.patch<AdminUserDto>(API_ENDPOINTS.ADMIN.USER_STATUS(userId), {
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

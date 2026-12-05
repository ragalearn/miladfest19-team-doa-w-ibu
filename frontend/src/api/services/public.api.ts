import { apiClient } from '@/api/client'
import { API_ENDPOINTS } from '@/api/endpoints'
import type { OpaqueId, PaginationMeta } from '@/types/api'
import type { EducationPathDto } from '@/types/education'
import type {
  OccupationDetailDto,
  OccupationSummaryDto,
  ProfessionListQuery,
} from '@/types/occupation'
import type { SkillDevelopmentGuideDto } from '@/types/skill'
import type {
  CategoryDto,
  OccupationGroupDto,
  SubcategoryDto,
} from '@/types/taxonomy'
import type { WorkplaceRecommendationDto } from '@/types/workplace'

export const publicApi = {
  getCategories(search?: string, signal?: AbortSignal) {
    return apiClient.get<CategoryDto[]>(API_ENDPOINTS.PUBLIC.CATEGORIES, {
      params: { search },
      skipAuth: true,
      signal,
    })
  },

  getSubcategories(categoryId: OpaqueId, signal?: AbortSignal) {
    return apiClient.get<SubcategoryDto[]>(
      API_ENDPOINTS.PUBLIC.CATEGORY_CHILDREN(categoryId),
      {
        skipAuth: true,
        signal,
      },
    )
  },

  getOccupationGroups(subcategoryId: OpaqueId, signal?: AbortSignal) {
    return apiClient.get<OccupationGroupDto[]>(
      API_ENDPOINTS.PUBLIC.SUBCATEGORY_GROUPS(subcategoryId),
      {
        skipAuth: true,
        signal,
      },
    )
  },

  /**
   * Frozen API-OD-03 defaults: per_page = 20, alphabetical A-Z ordering on backend.
   */
  getOccupations(query: ProfessionListQuery = {}, signal?: AbortSignal) {
    return apiClient.get<OccupationSummaryDto[], PaginationMeta>(
      API_ENDPOINTS.PUBLIC.OCCUPATIONS,
      {
        params: {
          search: query.search,
          category_id: query.category_id,
          subcategory_id: query.subcategory_id,
          group_id: query.group_id,
          page: query.page ?? 1,
          per_page: query.per_page ?? 20,
        },
        skipAuth: true,
        signal,
      },
    )
  },

  /**
   * Frozen API-OD-03: P05 uses GET /api/public/occupations/{slug}.
   * Response still carries occupation `id` for relational endpoints.
   */
  getOccupationBySlug(slug: string, signal?: AbortSignal) {
    return apiClient.get<OccupationDetailDto>(
      API_ENDPOINTS.PUBLIC.OCCUPATION_BY_SLUG(slug),
      {
        skipAuth: true,
        signal,
      },
    )
  },

  getEducationPaths(occupationId: OpaqueId, signal?: AbortSignal) {
    return apiClient.get<EducationPathDto[]>(
      API_ENDPOINTS.SUPPORTING.EDUCATION_PATHS(occupationId),
      { signal },
    )
  },

  getSkillDevelopmentGuides(occupationId: OpaqueId, signal?: AbortSignal) {
    return apiClient.get<SkillDevelopmentGuideDto[]>(
      API_ENDPOINTS.SUPPORTING.SKILL_DEVELOPMENT_GUIDES(occupationId),
      { signal },
    )
  },

  getWorkplaces(occupationId: OpaqueId, signal?: AbortSignal) {
    return apiClient.get<WorkplaceRecommendationDto[]>(
      API_ENDPOINTS.SUPPORTING.WORKPLACES(occupationId),
      { signal },
    )
  },
} as const

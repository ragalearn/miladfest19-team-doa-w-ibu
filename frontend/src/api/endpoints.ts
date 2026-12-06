import type { OpaqueId } from '@/types/api'

function seg(value: OpaqueId): string {
  return encodeURIComponent(String(value))
}

export const API_ENDPOINTS = {
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    ME: '/me',
  },
  PUBLIC: {
    CATEGORIES: '/public/categories',
    CATEGORY_CHILDREN: (categoryId: OpaqueId) => `/public/categories/${seg(categoryId)}/children`,
    SUBCATEGORY_GROUPS: (subcategoryId: OpaqueId) =>
      `/public/subcategories/${seg(subcategoryId)}/groups`,
    OCCUPATIONS: '/public/occupations',
    OCCUPATION_BY_SLUG: (slug: string) => `/public/occupations/${encodeURIComponent(slug)}`,
  },
  SUPPORTING: {
    EDUCATION_PATHS: (occupationId: OpaqueId) =>
      `/occupations/${seg(occupationId)}/education-paths`,
    SKILL_DEVELOPMENT_GUIDES: (occupationId: OpaqueId) =>
      `/occupations/${seg(occupationId)}/skill-development-guides`,
    WORKPLACES: (occupationId: OpaqueId) => `/occupations/${seg(occupationId)}/workplaces`,
    SKILLS: '/skills',
    SKILL_DETAIL: (skillId: OpaqueId) => `/skills/${seg(skillId)}`,
  },
  USER: {
    PROFILE: '/me/profile',
    SKILLS: '/me/skills',
    SKILL_BY_ID: (userSkillId: OpaqueId) => `/me/skills/${seg(userSkillId)}`,
    EXPERIENCES: '/me/experiences',
    EXPERIENCE_BY_ID: (experienceId: OpaqueId) => `/me/experiences/${seg(experienceId)}`,
    EXPLORATION_SESSIONS: '/exploration-sessions',
    EXPLORATION_RESULTS: (sessionId: OpaqueId) =>
      `/exploration-sessions/${seg(sessionId)}`,
    MATCHING_RUNS: '/matching/runs',
    MATCHING_RUN_BY_ID: (runId: OpaqueId) => `/matching/runs/${seg(runId)}`,
    READINESS_ANALYSES: '/readiness/analyses',
    SKILL_GAP_ANALYSES: '/skill-gap',
    ROADMAPS: '/me/roadmaps',
    ROADMAP_BY_ID: (roadmapId: OpaqueId) => `/me/roadmaps/${seg(roadmapId)}`,
    ROADMAP_STAGE: (roadmapId: OpaqueId, stageId: OpaqueId) =>
      `/me/roadmaps/${seg(roadmapId)}/stages/${seg(stageId)}`,
    SAVED_CAREERS: '/saved-careers',
    SAVED_CAREER_BY_OCCUPATION: (occupationId: OpaqueId) =>
      `/saved-careers/${seg(occupationId)}`,
    ANALYSIS_HISTORY: '/me/analysis-history',
    ANALYSIS_HISTORY_DETAIL: (snapshotId: OpaqueId) =>
      `/me/analysis-history/${seg(snapshotId)}`,
    AI_CONVERSATIONS: '/ai/conversations',
    AI_CONVERSATION_BY_ID: (conversationId: OpaqueId) =>
      `/ai/conversations/${seg(conversationId)}`,
    AI_CONVERSATION_MESSAGES: (conversationId: OpaqueId) =>
      `/ai/conversations/${seg(conversationId)}/messages`,
  },
  ADMIN: {
    DASHBOARD: '/admin/dashboard',
    CATEGORIES: '/admin/master-data/categories',
    CATEGORY_BY_ID: (id: OpaqueId) => `/admin/master-data/categories/${seg(id)}`,
    CATEGORY_ARCHIVE: (id: OpaqueId) => `/admin/master-data/categories/${seg(id)}/archive`,
    SUBCATEGORIES: '/admin/master-data/subcategories',
    SUBCATEGORY_BY_ID: (id: OpaqueId) => `/admin/master-data/subcategories/${seg(id)}`,
    OCCUPATION_GROUPS: '/admin/master-data/groups',
    OCCUPATION_GROUP_BY_ID: (id: OpaqueId) => `/admin/master-data/groups/${seg(id)}`,
    OCCUPATIONS: '/admin/master-data/occupations',
    OCCUPATION_BY_ID: (id: OpaqueId) => `/admin/master-data/occupations/${seg(id)}`,
    OCCUPATION_ARCHIVE: (id: OpaqueId) => `/admin/master-data/occupations/${seg(id)}/archive`,
    OCCUPATION_REQUIREMENTS: (id: OpaqueId) => `/admin/master-data/occupations/${seg(id)}/requirements`,
    SKILLS: '/admin/master-data/skills',
    SKILL_BY_ID: (id: OpaqueId) => `/admin/master-data/skills/${seg(id)}`,
    EDUCATION_PROGRAMS: '/admin/education-programs',
    EDUCATION_PROGRAM_BY_ID: (id: OpaqueId) => `/admin/education-programs/${seg(id)}`,
    INDUSTRIES: '/admin/industries',
    INDUSTRY_BY_ID: (id: OpaqueId) => `/admin/industries/${seg(id)}`,
    WORKPLACE_TYPES: '/admin/workplace-types',
    WORKPLACE_TYPE_BY_ID: (id: OpaqueId) => `/admin/workplace-types/${seg(id)}`,
    OCCUPATION_WORKPLACE_MAPPINGS: '/admin/occupation-workplace-mappings',
    OCCUPATION_WORKPLACE_MAPPING_BY_ID: (id: OpaqueId) =>
      `/admin/occupation-workplace-mappings/${seg(id)}`,
    ROADMAPS: '/admin/roadmaps',
    ROADMAP_BY_ID: (id: OpaqueId) => `/admin/roadmaps/${seg(id)}`,
    ROADMAP_STAGES: (id: OpaqueId) => `/admin/roadmaps/${seg(id)}/stages`,
    ROADMAP_STAGE_BY_ID: (stageId: OpaqueId) => `/admin/roadmap-stages/${seg(stageId)}`,
    SKILL_DEVELOPMENT_GUIDES: '/admin/skill-guides',
    LEARNING_RESOURCES: '/admin/learning-resources',
    DATA_SOURCES: '/admin/data-sources',
    REVIEWS: '/admin/review',
    REVIEW_SUBMIT: (entityType: string, reviewId: OpaqueId) => `/admin/review/${seg(entityType)}/${seg(reviewId)}/submit`,
    REVIEW_APPROVE: (reviewId: OpaqueId) => `/admin/review/${seg(reviewId)}/approve`,
    REVIEW_PUBLISH: (entityType: string, reviewId: OpaqueId) => `/admin/review/${seg(entityType)}/${seg(reviewId)}/publish`,
    REVIEW_RETURN: (reviewId: OpaqueId) => `/admin/review/${seg(reviewId)}/return`,
    REVIEW_ARCHIVE: (reviewId: OpaqueId) => `/admin/review/${seg(reviewId)}/archive`,
    PUBLICATION_HISTORY: '/admin/publication-history',
    USERS: '/admin/users',
    USER_STATUS: (userId: OpaqueId) => `/admin/users/${seg(userId)}/status`,
    AUDIT_LOGS: '/admin/audit-logs',
    AUDIT_LOG_BY_ID: (logId: OpaqueId) => `/admin/audit-logs/${seg(logId)}`,
    IMPORTS: '/admin/imports',
    IMPORT_TEMPLATE: '/admin/imports/template',
    IMPORT_VALIDATE: (batchId: OpaqueId) => `/admin/imports/${seg(batchId)}/validate`,
    IMPORT_PREVIEW: (batchId: OpaqueId) => `/admin/imports/${seg(batchId)}/preview`,
    IMPORT_COMMIT: (batchId: OpaqueId) => `/admin/imports/${seg(batchId)}/commit`,
    IMPORT_BY_ID: (batchId: OpaqueId) => `/admin/imports/${seg(batchId)}`,
    IMPORT_ERROR_REPORT: (batchId: OpaqueId) =>
      `/admin/imports/${seg(batchId)}/error-report`,
  },
} as const

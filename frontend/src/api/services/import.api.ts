import { apiClient, buildApiUrl } from '@/api/client'
import { API_ENDPOINTS } from '@/api/endpoints'
import type { OpaqueId, PaginationMeta } from '@/types/api'
import type {
  ImportBatchSummaryDto,
  ImportValidationPreviewDto,
} from '@/types/import'

export const importApi = {
  getTemplateDownloadUrl(): string {
    return buildApiUrl(API_ENDPOINTS.ADMIN.IMPORT_TEMPLATE)
  },

  getErrorReportDownloadUrl(batchId: OpaqueId): string {
    return buildApiUrl(API_ENDPOINTS.ADMIN.IMPORT_ERROR_REPORT(batchId))
  },

  uploadBatch(file: File) {
    const formData = new FormData()
    formData.append('file', file)
    return apiClient.upload<ImportBatchSummaryDto>(
      API_ENDPOINTS.ADMIN.IMPORTS,
      formData,
    )
  },

  validateBatch(batchId: OpaqueId) {
    return apiClient.post<ImportBatchSummaryDto>(
      API_ENDPOINTS.ADMIN.IMPORT_VALIDATE(batchId),
    )
  },

  getBatchPreview(batchId: OpaqueId, signal?: AbortSignal) {
    return apiClient.get<ImportValidationPreviewDto>(
      API_ENDPOINTS.ADMIN.IMPORT_PREVIEW(batchId),
      { signal },
    )
  },

  commitBatch(batchId: OpaqueId, mode: 'create_only' | 'create_and_update') {
    return apiClient.post<ImportBatchSummaryDto>(
      API_ENDPOINTS.ADMIN.IMPORT_COMMIT(batchId),
      { mode },
    )
  },

  getBatchDetail(batchId: OpaqueId, signal?: AbortSignal) {
    return apiClient.get<ImportBatchSummaryDto>(
      API_ENDPOINTS.ADMIN.IMPORT_BY_ID(batchId),
      { signal },
    )
  },

  getImportHistory(params?: { page?: number; per_page?: number }, signal?: AbortSignal) {
    return apiClient.get<ImportBatchSummaryDto[], PaginationMeta>(
      API_ENDPOINTS.ADMIN.IMPORTS,
      { params: { per_page: 20, ...params }, signal },
    )
  },
} as const

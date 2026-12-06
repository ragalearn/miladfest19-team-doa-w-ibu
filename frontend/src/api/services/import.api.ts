import { apiClient, buildApiUrl } from '@/api/client'
import { getAuthToken } from '@/lib/storage'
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

  async downloadTemplate(): Promise<Blob> {
    const url = this.getTemplateDownloadUrl()
    const token = getAuthToken()

    const headers: HeadersInit = {
      Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }

    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    let response: Response
    try {
      response = await fetch(url, {
        method: 'GET',
        headers,
        credentials: 'omit',
      })
    } catch {
      throw new Error('Gagal terhubung ke server saat mengunduh template.')
    }

    if (!response.ok) {
      const message = await response.text().catch(() => '')
      switch (response.status) {
        case 401:
          throw new Error('Sesi tidak valid. Silakan login kembali untuk mengunduh template.')
        case 403:
          throw new Error('Anda tidak memiliki izin untuk mengunduh template impor. Hanya admin yang diperbolehkan.')
        case 404:
          throw new Error('Template tidak ditemukan di server.')
        case 500:
          throw new Error('Server gagal menghasilkan template. Silakan coba lagi nanti.')
        default:
          throw new Error(`Gagal mengunduh template (${response.status}). ${message || ''}`)
      }
    }

    const contentType = response.headers.get('Content-Type') ?? ''
    if (!contentType.includes('spreadsheetml') && !contentType.includes('octet-stream')) {
      throw new Error('Respon server bukan berkas Excel yang valid.')
    }

    return await response.blob()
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

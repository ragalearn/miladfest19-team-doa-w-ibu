import type { OpaqueId } from './api'

export type ImportBatchStatus =
  | 'Uploaded'
  | 'Validating'
  | 'Validated'
  | 'ValidationFailed'
  | 'Committed'
  | 'Failed'

export interface ImportSheetSummaryDto {
  sheet_name: string
  valid_count: number
  error_count: number
  warning_count: number
  duplicate_count: number
}

export interface ImportValidationIssueDto {
  sheet_name: string
  row_number: number
  column_name: string
  severity: 'error' | 'warning'
  raw_value: string | null
  message: string
}

export interface ImportBatchSummaryDto {
  batch_id: OpaqueId
  file_name: string
  template_version: string | null
  uploader_name: string | null
  status: ImportBatchStatus
  can_commit: boolean
  summary: {
    valid: number
    warning: number
    error: number
    duplicate: number
  }
  created_count?: number
  updated_count?: number
  created_at: string
}

export interface ImportValidationPreviewDto {
  batch_id: OpaqueId
  status: ImportBatchStatus
  can_commit: boolean
  sheets: ImportSheetSummaryDto[]
  issues: ImportValidationIssueDto[]
}

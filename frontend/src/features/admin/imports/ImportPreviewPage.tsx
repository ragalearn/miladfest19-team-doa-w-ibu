import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useToast } from '@/app/useToast'
import {
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  ErrorState,
  LoadingState,
  NoticeBanner,
  RadioGroup,
  ResponsiveDataTable,
  type DataColumn,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import type {
  ImportBatchStatus,
  ImportSheetSummaryDto,
  ImportValidationIssueDto,
  ImportValidationPreviewDto,
} from '@/types'
import { ApiIntegrationHoldBanner } from '../components/ApiIntegrationHoldBanner'

export interface ImportComparisonRow {
  id: string
  sheet_name: string
  record_key: string
  field_name: string
  old_value: string | null
  new_value: string | null
}

export interface ImportPreviewPageProps {
  preview?: ImportValidationPreviewDto | null
  comparisonRows?: ImportComparisonRow[]
  isLoading?: boolean
  errorMessage?: string | null
  onRetry?: () => void
}

const IMPORT_MODE_OPTIONS = [
  {
    value: 'create_only',
    label: 'Hanya tambah data baru (create_only)',
    description:
      'Baris dengan kode yang sudah terdaftar di master akan ditandai sebagai duplikat.',
  },
  {
    value: 'create_and_update',
    label: 'Tambah dan perbarui data yang ada (create_and_update)',
    description:
      'Menampilkan perbandingan nilai lama dan nilai baru untuk data yang akan diperbarui.',
  },
] as const

const BATCH_STATUS_LABEL: Record<ImportBatchStatus, string> = {
  Uploaded: 'Diunggah',
  Validating: 'Sedang Validasi',
  Validated: 'Tervalidasi',
  ValidationFailed: 'Gagal Validasi',
  Committed: 'Selesai Commit',
  Failed: 'Gagal',
}

export function ImportPreviewPage({
  preview = null,
  comparisonRows = [],
  isLoading = false,
  errorMessage = null,
  onRetry,
}: ImportPreviewPageProps) {
  const { batchId } = useParams<{ batchId: string }>()
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()

  const resolvedBatchId = preview?.batch_id ?? batchId ?? '—'
  const [importMode, setImportMode] = useState<'create_only' | 'create_and_update'>(
    'create_only',
  )
  const [commitDialogOpen, setCommitDialogOpen] = useState(false)
  const [holdMessage, setHoldMessage] = useState<string | null>(null)

  const criticalErrorCount = useMemo(() => {
    if (!preview) return 0
    const sheetErrors = preview.sheets.reduce(
      (sum, sheet) => sum + sheet.error_count,
      0,
    )
    const issueErrors = preview.issues.filter(
      (issue) => issue.severity === 'error',
    ).length
    return Math.max(sheetErrors, issueErrors)
  }, [preview])

  const validRecordCount = useMemo(() => {
    if (!preview) return 0
    return preview.sheets.reduce((sum, sheet) => sum + sheet.valid_count, 0)
  }, [preview])

  const canAttemptCommit = Boolean(
    preview && preview.can_commit && criticalErrorCount === 0,
  )

  const notifyApiPending = () => {
    const msg = `Konfirmasi Commit Import (mode: ${importMode}) belum dikirim ke backend karena integrasi A18 (POST /api/admin/import/${resolvedBatchId}/commit) berstatus HOLD.`
    setHoldMessage(msg)
    showToast({
      variant: 'info',
      title: 'API integration pending',
      description: msg,
    })
  }

  const sheetColumns: DataColumn<ImportSheetSummaryDto>[] = [
    {
      key: 'sheet',
      header: 'Sheet',
      cell: (row) => (
        <span className="font-mono text-xs font-medium text-navy">
          {row.sheet_name}
        </span>
      ),
    },
    {
      key: 'valid',
      header: 'Valid',
      cell: (row) => <Badge tone="success">{row.valid_count}</Badge>,
    },
    {
      key: 'error',
      header: 'Error',
      cell: (row) => (
        <Badge tone={row.error_count > 0 ? 'danger' : 'neutral'}>
          {row.error_count}
        </Badge>
      ),
    },
    {
      key: 'warning',
      header: 'Warning',
      cell: (row) => (
        <Badge tone={row.warning_count > 0 ? 'warning' : 'neutral'}>
          {row.warning_count}
        </Badge>
      ),
    },
    {
      key: 'duplicate',
      header: 'Duplikat',
      cell: (row) => (
        <span className="text-sm text-text">{row.duplicate_count}</span>
      ),
    },
  ]

  const issueColumns: DataColumn<ImportValidationIssueDto>[] = [
    {
      key: 'sheet',
      header: 'Sheet',
      cell: (row) => (
        <span className="font-mono text-xs text-navy">{row.sheet_name}</span>
      ),
    },
    {
      key: 'row',
      header: 'Baris',
      cell: (row) => <span className="text-sm text-text">{row.row_number}</span>,
    },
    {
      key: 'column',
      header: 'Kolom',
      cell: (row) => (
        <span className="font-mono text-xs text-text">{row.column_name}</span>
      ),
    },
    {
      key: 'severity',
      header: 'Tingkat',
      cell: (row) => (
        <Badge tone={row.severity === 'error' ? 'danger' : 'warning'}>
          {row.severity === 'error' ? 'Error kritis' : 'Warning'}
        </Badge>
      ),
    },
    {
      key: 'raw',
      header: 'Nilai mentah',
      cell: (row) => (
        <span className="break-all font-mono text-xs text-text-muted">
          {row.raw_value ?? '—'}
        </span>
      ),
    },
    {
      key: 'message',
      header: 'Pesan',
      cell: (row) => <span className="text-xs text-text">{row.message}</span>,
    },
  ]

  const comparisonColumns: DataColumn<ImportComparisonRow>[] = [
    {
      key: 'sheet',
      header: 'Sheet & Record',
      cell: (row) => (
        <div className="min-w-0">
          <p className="font-mono text-xs font-medium text-navy">
            {row.sheet_name}
          </p>
          <p className="text-xs text-text-muted">{row.record_key}</p>
        </div>
      ),
    },
    {
      key: 'field',
      header: 'Kolom',
      cell: (row) => (
        <span className="font-mono text-xs text-navy">{row.field_name}</span>
      ),
    },
    {
      key: 'old',
      header: 'Nilai lama',
      cell: (row) => (
        <span className="text-xs text-text-muted">{row.old_value ?? '—'}</span>
      ),
    },
    {
      key: 'new',
      header: 'Nilai baru',
      cell: (row) => (
        <span className="text-xs font-medium text-navy">
          {row.new_value ?? '—'}
        </span>
      ),
    },
  ]

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
      className="space-y-6"
    >
      <div className="space-y-2">
        <Breadcrumb
          items={[
            { label: 'Admin', to: ROUTES.ADMIN_HOME },
            { label: 'Import Data', to: ROUTES.ADMIN_IMPORT },
            { label: 'Preview & Validasi' },
          ]}
        />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-navy">
              Preview dan Validasi Import
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Batch ID: <span className="font-mono">{resolvedBatchId}</span> •
              Periksa hasil validasi per sheet dan tangani error kritis sebelum
              melakukan commit.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">A18 • Preview Validasi</Badge>
            {preview ? (
              <Badge
                tone={
                  preview.status === 'ValidationFailed' ||
                  preview.status === 'Failed'
                    ? 'danger'
                    : preview.status === 'Validated' ||
                        preview.status === 'Committed'
                      ? 'success'
                      : 'blue'
                }
                className="whitespace-nowrap"
              >
                {BATCH_STATUS_LABEL[preview.status]}
              </Badge>
            ) : null}
          </div>
        </div>
      </div>

      <ApiIntegrationHoldBanner
        frameCode="A18"
        holdSummary="Pratinjau batch (/api/admin/import/{batchId}/preview) dan aksi Commit Import masih berstatus HOLD."
        contractNotes="DTO ImportValidationPreviewDto saat ini juga belum menyertakan file_name dan array perbandingan Nilai lama/Nilai baru."
      />

      {holdMessage ? (
        <NoticeBanner
          tone="info"
          title="API integration pending"
          description={holdMessage}
        />
      ) : null}

      {isLoading ? (
        <LoadingState title="Memuat pratinjau validasi import..." />
      ) : errorMessage ? (
        <ErrorState
          title="Gagal memuat pratinjau validasi"
          message={errorMessage}
          onRetry={onRetry}
        />
      ) : (
        <>
          <Card>
            <CardContent className="flex flex-col gap-4 pt-5 md:flex-row md:items-center md:justify-between">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-navy">
                  {canAttemptCommit
                    ? `${validRecordCount} record valid siap di-commit sebagai Draft/Review`
                    : criticalErrorCount > 0
                      ? `Terdapat ${criticalErrorCount} error kritis — perbaiki file sebelum Commit`
                      : 'Menunggu hasil validasi batch dari backend'}
                </p>
                <p className="text-xs text-text-muted">
                  Data yang di-commit tidak otomatis dipublikasikan ke pengguna
                  akhir (masuk ke antrean Review & Publikasi).
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="secondary">
                  <Link to={ROUTES.ADMIN_IMPORT}>Unggah File Ulang</Link>
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  disabled={!canAttemptCommit}
                  onClick={() => setCommitDialogOpen(true)}
                >
                  Commit Import
                </Button>
              </div>
            </CardContent>
          </Card>

          {preview && !canAttemptCommit ? (
            <NoticeBanner
              tone="warning"
              title="Commit Import Dinonaktifkan"
              description="Tombol Commit Import tetap dinonaktifkan selama masih ada error kritis atau status can_commit dari backend bernilai false."
            />
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Mode Import</CardTitle>
              <CardDescription>
                Pilih apakah batch hanya menambahkan data baru atau juga
                memperbarui record yang sudah ada.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup
                value={importMode}
                onValueChange={(value) =>
                  setImportMode(value as 'create_only' | 'create_and_update')
                }
                options={IMPORT_MODE_OPTIONS}
                variant="card"
                ariaLabel="Pilih mode import data"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ringkasan per Sheet</CardTitle>
              <CardDescription>
                Jumlah baris valid, error, warning, dan duplikat untuk setiap
                sheet pada workbook.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveDataTable
                columns={sheetColumns}
                data={preview?.sheets ?? []}
                getRowKey={(row) => row.sheet_name}
                caption="Ringkasan validasi per sheet"
                emptyMessage="Belum ada ringkasan sheet (menunggu endpoint preview aktif)."
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Rincian Error dan Warning</CardTitle>
              <CardDescription>
                Detail baris dan kolom yang memerlukan perbaikan pada file
                sumber.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveDataTable
                columns={issueColumns}
                data={preview?.issues ?? []}
                getRowKey={(row, ) =>
                  `${row.sheet_name}-${row.row_number}-${row.column_name}`
                }
                caption="Rincian error dan warning import"
                emptyMessage="Tidak ada error atau warning yang tercatat pada pratinjau saat ini."
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="min-w-0 break-words">
                Perbandingan (mode Tambah dan Perbarui)
              </CardTitle>
              <CardDescription>
                Menampilkan selisih Nilai lama dan Nilai baru saat mode{' '}
                <code>create_and_update</code> dipilih.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {importMode !== 'create_and_update' ? (
                <p className="rounded-lg border border-dashed border-border p-4 text-xs text-text-muted">
                  Pilih mode{' '}
                  <strong>Tambah dan perbarui data yang ada</strong> untuk
                  melihat tabel perbandingan Nilai lama vs Nilai baru.
                </p>
              ) : (
                <ResponsiveDataTable
                  columns={comparisonColumns}
                  data={comparisonRows}
                  getRowKey={(row) => row.id}
                  caption="Perbandingan nilai lama dan nilai baru"
                  emptyMessage="Data perbandingan Nilai lama dan Nilai baru masih berstatus OPEN pada kontrak ImportValidationPreviewDto."
                />
              )}
            </CardContent>
          </Card>
        </>
      )}

      <ConfirmDialog
        open={commitDialogOpen}
        onOpenChange={setCommitDialogOpen}
        title="Konfirmasi Commit Import"
        description={`Commit ${validRecordCount} record sebagai Draft/Review? Tidak ada data yang langsung Published. Aksi ini tidak dapat dibatalkan satu per satu.`}
        confirmLabel="Ya, Commit Sekarang"
        cancelLabel="Batal"
        tone="primary"
        onConfirm={() => {
          setCommitDialogOpen(false)
          notifyApiPending()
        }}
      />
    </motion.div>
  )
}

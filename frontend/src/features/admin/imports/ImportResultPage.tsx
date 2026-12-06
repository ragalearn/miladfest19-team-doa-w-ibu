import { motion } from 'motion/react'
import { useState } from 'react'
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
  ErrorState,
  LoadingState,
  NoticeBanner,
  ResponsiveDataTable,
  type DataColumn,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import { formatDateWib } from '@/lib/formatDate'
import type { ImportBatchSummaryDto } from '@/types'
import { ApiIntegrationHoldBanner } from '../components/ApiIntegrationHoldBanner'

export interface ImportResultSheetRow {
  sheet_name: string
  created_count?: number
  updated_count?: number
  skipped_count?: number
}

export interface ImportResultPageProps {
  result?: ImportBatchSummaryDto | null
  sheetBreakdowns?: ImportResultSheetRow[]
  isLoading?: boolean
  errorMessage?: string | null
  onRetry?: () => void
}

export function ImportResultPage({
  result = null,
  sheetBreakdowns = [],
  isLoading = false,
  errorMessage = null,
  onRetry,
}: ImportResultPageProps) {
  const { batchId } = useParams<{ batchId: string }>()
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()

  const resolvedBatchId = result?.batch_id ?? batchId ?? '—'
  const [holdMessage, setHoldMessage] = useState<string | null>(null)

  const notifyCsvDownloadPending = () => {
    const msg = `Unduh laporan error (CSV) untuk batch ${resolvedBatchId} berstatus HOLD menunggu finalisasi endpoint hasil batch & ekspor CSV.`
    setHoldMessage(msg)
    showToast({
      variant: 'info',
      title: 'API integration pending',
      description: msg,
    })
  }

  const sheetColumns: DataColumn<ImportResultSheetRow>[] = [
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
      key: 'created',
      header: 'Dibuat',
      cell: (row) => (
        <span className="text-sm text-text">
          {row.created_count !== undefined ? row.created_count : '—'}
        </span>
      ),
    },
    {
      key: 'updated',
      header: 'Diubah',
      cell: (row) => (
        <span className="text-sm text-text">
          {row.updated_count !== undefined ? row.updated_count : '—'}
        </span>
      ),
    },
    {
      key: 'skipped',
      header: 'Dilewati',
      cell: (row) => (
        <span className="text-sm text-text">
          {row.skipped_count !== undefined ? row.skipped_count : '—'}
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
            { label: 'Riwayat Import', to: ROUTES.ADMIN_IMPORT_HISTORY },
            { label: 'Hasil Import' },
          ]}
        />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-navy">
              Hasil Batch Import
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Batch ID: <span className="font-mono">{resolvedBatchId}</span>
              {result?.file_name ? ` • ${result.file_name}` : ''}
              {result?.created_at ? ` • ${formatDateWib(result.created_at)}` : ''}
            </p>
          </div>
          <Badge tone="neutral">A19 • Import Result</Badge>
        </div>
      </div>

      <ApiIntegrationHoldBanner
        frameCode="A19"
        holdSummary="Ringkasan hasil batch (/api/admin/import/{batchId}/result) dan unduh laporan error CSV masih berstatus HOLD."
        contractNotes="Field skipped_count serta rincian Dibuat/Diubah/Dilewati per sheet belum tersedia pada ImportBatchSummaryDto."
      />

      <NoticeBanner
        tone="warning"
        title="Status Publikasi Hasil Import"
        description="Semua data hasil import masuk sebagai Draft/Review, bukan Published. Lanjutkan ke Review dan Publikasi untuk menyetujuinya."
      />

      {holdMessage ? (
        <NoticeBanner
          tone="info"
          title="API integration pending"
          description={holdMessage}
        />
      ) : null}

      {isLoading ? (
        <LoadingState title="Memuat hasil batch import..." />
      ) : errorMessage ? (
        <ErrorState
          title="Gagal memuat hasil batch import"
          message={errorMessage}
          onRetry={onRetry}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader>
                <CardDescription>Dibuat</CardDescription>
                <CardTitle className="text-2xl">
                  {result?.created_count !== undefined
                    ? result.created_count
                    : '—'}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-2 text-xs text-text-muted">
                Record baru masuk sebagai Draft/Review.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardDescription>Diubah</CardDescription>
                <CardTitle className="text-2xl">
                  {result?.updated_count !== undefined
                    ? result.updated_count
                    : '—'}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-2 text-xs text-text-muted">
                Record lama yang diperbarui.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardDescription>Dilewati</CardDescription>
                <CardTitle className="text-2xl">—</CardTitle>
              </CardHeader>
              <CardContent className="pt-2 text-xs text-text-muted">
                Menunggu field <code>skipped_count</code> dari kontrak backend.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardDescription>Error / Duplikat</CardDescription>
                <CardTitle className="text-2xl">
                  {result
                    ? `${result.summary.error} / ${result.summary.duplicate}`
                    : '—'}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-2 text-xs text-text-muted">
                Baris bermasalah atau duplikat terdeteksi.
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Ringkasan per Sheet</CardTitle>
              <CardDescription>
                Rincian hasil per sheet apabila disediakan oleh kontrak backend.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveDataTable
                columns={sheetColumns}
                data={sheetBreakdowns}
                getRowKey={(row) => row.sheet_name}
                caption="Ringkasan hasil import per sheet"
                emptyMessage="Rincian Dibuat/Diubah/Dilewati per sheet belum tersedia karena kontrak array breakdown masih berstatus OPEN."
              />
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="primary">
                <Link to={ROUTES.ADMIN_REVIEW}>Lanjut ke Review</Link>
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={notifyCsvDownloadPending}
              >
                Unduh laporan error (CSV)
              </Button>
            </div>
            <Button asChild variant="ghost">
              <Link to={ROUTES.ADMIN_IMPORT_HISTORY}>Kembali ke Riwayat</Link>
            </Button>
          </div>
        </>
      )}
    </motion.div>
  )
}

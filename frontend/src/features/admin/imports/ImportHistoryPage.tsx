import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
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
  FormField,
  LoadingState,
  ResponsiveDataTable,
  SearchInput,
  Select,
  type BadgeProps,
  type DataColumn,
} from '@/components/ui'
import { buildPath, ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import { formatDateWib } from '@/lib/formatDate'
import type { ImportBatchStatus, ImportBatchSummaryDto } from '@/types'
import { ApiIntegrationHoldBanner } from '../components/ApiIntegrationHoldBanner'

export interface ImportHistoryPageProps {
  initialBatches?: ImportBatchSummaryDto[]
  isLoading?: boolean
  errorMessage?: string | null
  onRetry?: () => void
}

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'Semua status' },
  { value: 'Uploaded', label: 'Diunggah' },
  { value: 'Validating', label: 'Sedang Validasi' },
  { value: 'Validated', label: 'Tervalidasi' },
  { value: 'ValidationFailed', label: 'Gagal Validasi' },
  { value: 'Committed', label: 'Selesai' },
  { value: 'Failed', label: 'Gagal' },
]

type BadgeTone = NonNullable<BadgeProps['tone']>

const IMPORT_STATUS_META: Record<
  ImportBatchStatus,
  { label: string; tone: BadgeTone }
> = {
  Uploaded: { label: 'Diunggah', tone: 'neutral' },
  Validating: { label: 'Validasi', tone: 'blue' },
  Validated: { label: 'Tervalidasi', tone: 'teal' },
  ValidationFailed: { label: 'Gagal Validasi', tone: 'danger' },
  Committed: { label: 'Selesai', tone: 'success' },
  Failed: { label: 'Gagal', tone: 'danger' },
}

export function ImportHistoryPage({
  initialBatches = [],
  isLoading = false,
  errorMessage = null,
  onRetry,
}: ImportHistoryPageProps) {
  const prefersReducedMotion = useReducedMotionPreference()

  const [batches] = useState<ImportBatchSummaryDto[]>(initialBatches)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const filteredBatches = useMemo(() => {
    const query = search.trim().toLowerCase()
    return batches.filter((item) => {
      const matchSearch =
        !query ||
        String(item.batch_id).toLowerCase().includes(query) ||
        item.file_name.toLowerCase().includes(query) ||
        (item.uploader_name ?? '').toLowerCase().includes(query)
      const matchStatus =
        statusFilter === 'all' || item.status === statusFilter
      return matchSearch && matchStatus
    })
  }, [batches, search, statusFilter])

  const columns: DataColumn<ImportBatchSummaryDto>[] = [
    {
      key: 'batch_id',
      header: 'Batch ID',
      cell: (row) => (
        <span className="font-mono text-xs font-semibold text-navy">
          {row.batch_id}
        </span>
      ),
    },
    {
      key: 'file_name',
      header: 'Nama file',
      cell: (row) => (
        <span className="font-medium text-navy">{row.file_name}</span>
      ),
    },
    {
      key: 'template_version',
      header: 'Versi template',
      headerClassName: 'hidden xl:table-cell',
      cellClassName: 'hidden xl:table-cell',
      cell: (row) => (
        <span className="text-xs text-text-muted">
          {row.template_version ?? '—'}
        </span>
      ),
    },
    {
      key: 'uploader',
      header: 'Pengunggah',
      headerClassName: 'hidden lg:table-cell',
      cellClassName: 'hidden lg:table-cell',
      cell: (row) => (
        <span className="text-sm text-text">{row.uploader_name ?? '—'}</span>
      ),
    },
    {
      key: 'created_at',
      header: 'Waktu',
      headerClassName: 'hidden md:table-cell',
      cellClassName: 'hidden md:table-cell',
      cell: (row) => (
        <span className="whitespace-nowrap text-xs text-text-muted">
          {formatDateWib(row.created_at)}
        </span>
      ),
    },
    {
      key: 'summary',
      header: 'Ringkasan',
      cell: (row) => (
        <span className="text-xs text-text">
          {row.summary.valid} valid • {row.summary.error} err •{' '}
          {row.summary.warning} warn
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => {
        const meta = IMPORT_STATUS_META[row.status]
        return (
          <Badge tone={meta.tone} className="whitespace-nowrap">
            {meta.label}
          </Badge>
        )
      },
    },
    {
      key: 'action',
      header: 'Aksi',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: (row) => {
        const targetHref =
          row.status === 'Committed' || row.status === 'Failed'
            ? buildPath.adminImportResult(row.batch_id)
            : buildPath.adminImportPreview(row.batch_id)
        return (
          <Button asChild size="sm" variant="secondary">
            <Link to={targetHref}>Buka detail</Link>
          </Button>
        )
      },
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
            { label: 'Riwayat Import' },
          ]}
        />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-navy">
              Riwayat Import Data
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Telusuri riwayat seluruh batch unggahan template master data dan
              buka detail validasi atau hasil commit masing-masing batch.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">A20 • Import History</Badge>
            <Button asChild variant="primary" size="sm">
              <Link to={ROUTES.ADMIN_IMPORT}>Import Data Baru</Link>
            </Button>
          </div>
        </div>
      </div>

      <ApiIntegrationHoldBanner
        frameCode="A20"
        holdSummary="Daftar riwayat batch (/api/admin/import/history) dan dukungan parameter query search/status masih berstatus HOLD."
      />

      {isLoading ? (
        <LoadingState title="Memuat riwayat batch import..." />
      ) : errorMessage ? (
        <ErrorState
          title="Gagal memuat riwayat import"
          message={errorMessage}
          onRetry={onRetry}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Daftar Batch Import</CardTitle>
            <CardDescription>
              Klik Buka detail untuk melihat pratinjau validasi (A18) atau
              ringkasan hasil commit (A19) sesuai status batch.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
              <div className="md:col-span-8">
                <SearchInput
                  id="import-history-search"
                  label="Cari batch atau nama file"
                  value={search}
                  onChange={setSearch}
                  placeholder="Cari Batch ID, nama file, atau pengunggah..."
                />
              </div>
              <div className="md:col-span-4">
                <FormField id="import-history-status" label="Status batch">
                  <Select
                    id="import-history-status"
                    value={statusFilter}
                    onValueChange={setStatusFilter}
                    options={STATUS_FILTER_OPTIONS}
                    ariaLabel="Filter status batch import"
                  />
                </FormField>
              </div>
            </div>

            <ResponsiveDataTable
              columns={columns}
              data={filteredBatches}
              getRowKey={(row) => String(row.batch_id)}
              caption="Riwayat batch import master data"
              emptyMessage="Belum ada riwayat batch import. Daftar batch akan muncul setelah endpoint GET /api/admin/import/history diaktifkan."
            />
          </CardContent>
        </Card>
      )}
    </motion.div>
  )
}

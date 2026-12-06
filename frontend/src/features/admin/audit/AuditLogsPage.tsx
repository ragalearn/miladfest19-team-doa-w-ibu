import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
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
  Dialog,
  ErrorState,
  FormField,
  Input,
  LoadingState,
  NoticeBanner,
  ResponsiveDataTable,
  SearchInput,
  Select,
  type DataColumn,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import { formatDateWib } from '@/lib/formatDate'
import type { AuditLogDto } from '@/types'
import { ApiIntegrationHoldBanner } from '../components/ApiIntegrationHoldBanner'

export interface AuditLogsPageProps {
  initialLogs?: AuditLogDto[]
  isLoading?: boolean
  errorMessage?: string | null
  onRetry?: () => void
}

const ACTION_TYPE_OPTIONS = [
  { value: 'all', label: 'Semua jenis aksi' },
  { value: 'CREATE', label: 'Buat data' },
  { value: 'UPDATE', label: 'Ubah data' },
  { value: 'APPROVE', label: 'Approve' },
  { value: 'RETURN', label: 'Return' },
  { value: 'ARCHIVE', label: 'Archive' },
  { value: 'IMPORT_COMMIT', label: 'Commit Import' },
  { value: 'STATUS_CHANGE', label: 'Ubah Status Akun' },
]

function getResultTone(result: string) {
  const normalized = result.toLowerCase()
  if (normalized.includes('fail') || normalized.includes('gagal')) {
    return 'danger' as const
  }
  if (
    normalized.includes('success') ||
    normalized.includes('ok') ||
    normalized.includes('berhasil')
  ) {
    return 'success' as const
  }
  return 'neutral' as const
}

export function AuditLogsPage({
  initialLogs = [],
  isLoading = false,
  errorMessage = null,
  onRetry,
}: AuditLogsPageProps) {
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()

  const [logs] = useState<AuditLogDto[]>(initialLogs)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [actionFilter, setActionFilter] = useState('all')
  const [actorSearch, setActorSearch] = useState('')
  const [appliedFilters, setAppliedFilters] = useState({
    dateFrom: '',
    dateTo: '',
    action: 'all',
    actor: '',
  })
  const [selectedLog, setSelectedLog] = useState<AuditLogDto | null>(null)
  const [holdMessage, setHoldMessage] = useState<string | null>(null)

  const filteredLogs = useMemo(() => {
    const query = appliedFilters.actor.trim().toLowerCase()
    return logs.filter((log) => {
      const matchActor =
        !query ||
        log.actor_name.toLowerCase().includes(query) ||
        log.target_type.toLowerCase().includes(query)
      const matchAction =
        appliedFilters.action === 'all' ||
        log.action.toUpperCase() === appliedFilters.action.toUpperCase()
      const logDay = log.occurred_at.slice(0, 10)
      const matchFrom =
        !appliedFilters.dateFrom || logDay >= appliedFilters.dateFrom
      const matchTo = !appliedFilters.dateTo || logDay <= appliedFilters.dateTo
      return matchActor && matchAction && matchFrom && matchTo
    })
  }, [appliedFilters, logs])

  const handleApplyFilter = () => {
    setAppliedFilters({
      dateFrom,
      dateTo,
      action: actionFilter,
      actor: actorSearch,
    })

    if (logs.length === 0) {
      const msg =
        'Filter lokal diterapkan. Pengambilan data audit dari server (/api/admin/audit-logs) masih berstatus HOLD menunggu parameter filter query backend.'
      setHoldMessage(msg)
      showToast({
        variant: 'info',
        title: 'API integration pending',
        description: msg,
      })
    }
  }

  const columns: DataColumn<AuditLogDto>[] = [
    {
      key: 'occurred_at',
      header: 'Waktu',
      cell: (row) => (
        <span className="whitespace-nowrap text-xs text-text-muted">
          {formatDateWib(row.occurred_at)}
        </span>
      ),
    },
    {
      key: 'actor',
      header: 'Aktor',
      cell: (row) => (
        <span className="font-medium text-navy">{row.actor_name}</span>
      ),
    },
    {
      key: 'action',
      header: 'Aksi',
      cell: (row) => <Badge tone="blue">{row.action}</Badge>,
    },
    {
      key: 'target',
      header: 'Target',
      cell: (row) => (
        <span className="text-sm text-text">
          {row.target_type}
          {row.target_id ? ` #${row.target_id}` : ''}
        </span>
      ),
    },
    {
      key: 'result',
      header: 'Hasil',
      cell: (row) => (
        <div className="flex items-center justify-between gap-2">
          <Badge tone={getResultTone(row.result)}>{row.result}</Badge>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setSelectedLog(row)}
          >
            Lihat
          </Button>
        </div>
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
            { label: 'Log Aktivitas' },
          ]}
        />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-navy">
              Log Aktivitas Administrasi
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Pantau jejak aktivitas kurasi konten, impor data, dan pengelolaan
              status akun secara kronologis.
            </p>
          </div>
          <Badge tone="neutral">A16 • Read-Only Audit</Badge>
        </div>
      </div>

      <ApiIntegrationHoldBanner
        frameCode="A16"
        holdSummary="Kueri log aktivitas dengan parameter rentang tanggal, jenis aksi, dan aktor (/api/admin/audit-logs) masih berstatus HOLD."
      />

      <NoticeBanner
        tone="info"
        title="Catatan audit bersifat read-only"
        description="Log aktivitas tidak dapat diubah, diedit, ataupun dihapus dari panel administrasi demi menjaga integritas jejak audit."
      />

      {holdMessage ? (
        <NoticeBanner
          tone="info"
          title="API integration pending"
          description={holdMessage}
        />
      ) : null}

      {isLoading ? (
        <LoadingState title="Memuat log aktivitas..." />
      ) : errorMessage ? (
        <ErrorState
          title="Gagal memuat log aktivitas"
          message={errorMessage}
          onRetry={onRetry}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Riwayat Aktivitas Admin</CardTitle>
            <CardDescription>
              Saring jejak aktivitas berdasarkan rentang tanggal, jenis aksi, atau
              nama aktor.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
              <div className="md:col-span-2">
                <FormField id="audit-date-from" label="Dari tanggal">
                  <Input
                    id="audit-date-from"
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                  />
                </FormField>
              </div>
              <div className="md:col-span-2">
                <FormField id="audit-date-to" label="Sampai tanggal">
                  <Input
                    id="audit-date-to"
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                  />
                </FormField>
              </div>
              <div className="md:col-span-3">
                <FormField id="audit-action-filter" label="Jenis aksi">
                  <Select
                    id="audit-action-filter"
                    value={actionFilter}
                    onValueChange={setActionFilter}
                    options={ACTION_TYPE_OPTIONS}
                    ariaLabel="Filter jenis aksi audit"
                  />
                </FormField>
              </div>
              <div className="md:col-span-3">
                <SearchInput
                  id="audit-actor-search"
                  label="Aktor atau target"
                  value={actorSearch}
                  onChange={setActorSearch}
                  placeholder="Cari aktor atau target..."
                />
              </div>
              <div className="md:col-span-2">
                <Button
                  type="button"
                  variant="primary"
                  className="w-full"
                  onClick={handleApplyFilter}
                >
                  Terapkan Filter
                </Button>
              </div>
            </div>

            <ResponsiveDataTable
              columns={columns}
              data={filteredLogs}
              getRowKey={(row) => String(row.id)}
              caption="Log aktivitas administrasi read-only"
              emptyMessage="Belum ada catatan log aktivitas. Log audit akan ditampilkan setelah integrasi endpoint GET /api/admin/audit-logs aktif."
            />
          </CardContent>
        </Card>
      )}

      <Dialog
        open={selectedLog !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedLog(null)
        }}
        title="Detail Log Aktivitas (Read-Only)"
        description="Informasi lengkap entri log audit tanpa opsi ubah atau hapus."
        footer={
          <Button
            type="button"
            variant="secondary"
            onClick={() => setSelectedLog(null)}
          >
            Tutup
          </Button>
        }
      >
        {selectedLog ? (
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-text-muted">Waktu (WIB)</dt>
              <dd className="font-medium text-navy">
                {formatDateWib(selectedLog.occurred_at)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Aktor</dt>
              <dd className="font-medium text-navy">{selectedLog.actor_name}</dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Aksi</dt>
              <dd className="font-medium text-navy">{selectedLog.action}</dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Hasil</dt>
              <dd>
                <Badge tone={getResultTone(selectedLog.result)}>
                  {selectedLog.result}
                </Badge>
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-text-muted">Target</dt>
              <dd className="font-medium text-navy">
                {selectedLog.target_type}
                {selectedLog.target_id ? ` (#${selectedLog.target_id})` : ''}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-text-muted">Ringkasan</dt>
              <dd className="rounded-md border border-border bg-surface-muted p-3 text-xs text-text">
                {selectedLog.summary ?? 'Tidak ada catatan tambahan.'}
              </dd>
            </div>
          </dl>
        ) : null}
      </Dialog>
    </motion.div>
  )
}

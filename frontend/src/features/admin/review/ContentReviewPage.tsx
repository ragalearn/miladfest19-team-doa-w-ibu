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
  ConfirmDialog,
  ErrorState,
  FormField,
  LoadingState,
  NoticeBanner,
  ResponsiveDataTable,
  SearchInput,
  Select,
  StatusLabel,
  Textarea,
  ValidationSummary,
  type DataColumn,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import { formatDateWib } from '@/lib/formatDate'
import type { PublicationStatus, ReviewQueueItemDto } from '@/types'
import { ApiIntegrationHoldBanner } from '../components/ApiIntegrationHoldBanner'

export interface ReviewProposedChangeItem {
  field: string
  before: string | null
  after: string | null
}

export interface ReviewStatusHistoryItem {
  id: string
  status: PublicationStatus
  actor: string
  timestamp: string
  note?: string | null
}

export interface ContentReviewPageProps {
  initialItems?: ReviewQueueItemDto[]
  initialSelectedId?: string | number | null
  proposedChanges?: ReviewProposedChangeItem[]
  statusHistory?: ReviewStatusHistoryItem[]
  isLoading?: boolean
  errorMessage?: string | null
  onRetry?: () => void
}

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'Semua status' },
  { value: 'Review', label: 'Review' },
  { value: 'Draft', label: 'Draft' },
  { value: 'Published', label: 'Published' },
  { value: 'Archived', label: 'Archived' },
]

export function ContentReviewPage({
  initialItems = [],
  initialSelectedId = null,
  proposedChanges = [],
  statusHistory = [],
  isLoading = false,
  errorMessage = null,
  onRetry,
}: ContentReviewPageProps) {
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()

  const [items] = useState<ReviewQueueItemDto[]>(initialItems)
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | number | null>(
    initialSelectedId ?? initialItems[0]?.id ?? null,
  )
  const [reviewerNote, setReviewerNote] = useState('')
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const [holdMessage, setHoldMessage] = useState<string | null>(null)
  const [archiveConfirmOpen, setArchiveConfirmOpen] = useState(false)

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase()
    return items.filter((item) => {
      const matchStatus =
        statusFilter === 'all' || item.status === statusFilter
      const matchSearch =
        !query ||
        item.entity_name.toLowerCase().includes(query) ||
        item.entity_type.toLowerCase().includes(query)
      return matchStatus && matchSearch
    })
  }, [items, search, statusFilter])

  const selectedItem = useMemo(() => {
    if (selectedId == null) {
      return filteredItems[0] ?? null
    }
    return (
      items.find((item) => String(item.id) === String(selectedId)) ??
      filteredItems[0] ??
      null
    )
  }, [filteredItems, items, selectedId])

  const notifyApiPending = (actionLabel: string) => {
    const msg = `Aksi "${actionLabel}" belum mengirim perubahan ke backend karena integrasi A14 (/api/admin/reviews/*) berstatus HOLD menunggu finalisasi kontrak Approve vs Publish serta endpoint riwayat status.`
    setHoldMessage(msg)
    showToast({
      variant: 'info',
      title: 'API integration pending',
      description: msg,
    })
  }

  const handleApprove = () => {
    if (!selectedItem) return
    setValidationErrors([])
    notifyApiPending('Approve konten')
  }

  const handleReturn = () => {
    if (!selectedItem) return
    if (!reviewerNote.trim()) {
      setValidationErrors([
        'Catatan reviewer wajib diisi saat mengembalikan konten untuk revisi (Return).',
      ])
      return
    }
    setValidationErrors([])
    notifyApiPending('Return untuk revisi')
  }

  const handleArchiveConfirm = () => {
    setArchiveConfirmOpen(false)
    if (!selectedItem) return
    setValidationErrors([])
    notifyApiPending('Archive konten')
  }

  const columns: DataColumn<ReviewQueueItemDto>[] = [
    {
      key: 'entity',
      header: 'Entitas',
      cell: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-navy">{row.entity_name}</p>
          <p className="text-xs text-text-muted">{row.entity_type}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => <StatusLabel status={row.status} />,
    },
    {
      key: 'submitted_by',
      header: 'Pengaju',
      headerClassName: 'hidden md:table-cell',
      cellClassName: 'hidden md:table-cell',
      cell: (row) => (
        <span className="text-sm text-text">{row.submitted_by ?? '—'}</span>
      ),
    },
    {
      key: 'submitted_at',
      header: 'Diajukan',
      headerClassName: 'hidden lg:table-cell',
      cellClassName: 'hidden lg:table-cell',
      cell: (row) => (
        <span className="text-xs text-text-muted">
          {row.submitted_at ? formatDateWib(row.submitted_at) : '—'}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Aksi',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: (row) => (
        <Button
          type="button"
          size="sm"
          variant={
            selectedItem && String(selectedItem.id) === String(row.id)
              ? 'primary'
              : 'secondary'
          }
          onClick={() => {
            setSelectedId(row.id)
            setReviewerNote(row.reviewer_note ?? '')
            setValidationErrors([])
          }}
        >
          Tinjau
        </Button>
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
            { label: 'Review & Publikasi' },
          ]}
        />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-navy">
              Review dan Publikasi Konten
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Periksa antrean perubahan konten, verifikasi kelengkapan, lalu
              setujui atau kembalikan ke kurator dengan catatan tertulis.
            </p>
          </div>
          <Badge tone="neutral">A14 • Review Queue</Badge>
        </div>
      </div>

      <ApiIntegrationHoldBanner
        frameCode="A14"
        holdSummary="Antrean review dan aksi mutasi (Approve, Return, Archive, Publish) berstatus HOLD menunggu finalisasi backend."
        contractNotes="Catatan OPEN: Figma memisahkan Approve dan Publish secara terpisah, sedangkan DOC-04 Table 32 baru mendefinisikan endpoint /approve serta belum menyediakan endpoint riwayat status."
      />

      {holdMessage ? (
        <NoticeBanner
          tone="info"
          title="API integration pending"
          description={holdMessage}
        />
      ) : null}

      {isLoading ? (
        <LoadingState title="Memuat antrean review konten..." />
      ) : errorMessage ? (
        <ErrorState
          title="Gagal memuat antrean review"
          message={errorMessage}
          onRetry={onRetry}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <Card className="xl:col-span-7">
            <CardHeader>
              <CardTitle>Antrean Review</CardTitle>
              <CardDescription>
                Pilih item untuk melihat detail perubahan dan menentukan keputusan
                review.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
                <div className="sm:col-span-7">
                  <SearchInput
                    id="review-queue-search"
                    label="Cari entitas"
                    value={search}
                    onChange={setSearch}
                    placeholder="Cari nama entitas atau tipe..."
                  />
                </div>
                <div className="sm:col-span-5">
                  <FormField id="review-status-filter" label="Filter status">
                    <Select
                      id="review-status-filter"
                      value={statusFilter}
                      onValueChange={setStatusFilter}
                      options={STATUS_FILTER_OPTIONS}
                      ariaLabel="Filter status review"
                    />
                  </FormField>
                </div>
              </div>

              <ResponsiveDataTable
                columns={columns}
                data={filteredItems}
                getRowKey={(row) => String(row.id)}
                caption="Daftar antrean review konten"
                emptyMessage="Belum ada antrean review. Data akan tampil setelah integrasi endpoint GET /api/admin/reviews diaktifkan."
              />
            </CardContent>
          </Card>

          <Card className="xl:col-span-5">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>Panel Pemeriksaan</CardTitle>
                {selectedItem ? <StatusLabel status={selectedItem.status} /> : null}
              </div>
              <CardDescription>
                {selectedItem
                  ? `${selectedItem.entity_type} • ${selectedItem.entity_name}`
                  : 'Pilih salah satu item dari antrean review.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {!selectedItem ? (
                <p className="text-sm text-text-muted">
                  Belum ada item dipilih. Setelah daftar review tersedia dari
                  backend, klik tombol Tinjau untuk memeriksa perubahan.
                </p>
              ) : (
                <>
                  <dl className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-surface-muted p-3 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-text-muted">Pengaju</dt>
                      <dd className="font-medium text-navy">
                        {selectedItem.submitted_by ?? '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-text-muted">Waktu pengajuan</dt>
                      <dd className="font-medium text-navy">
                        {selectedItem.submitted_at
                          ? formatDateWib(selectedItem.submitted_at)
                          : '—'}
                      </dd>
                    </div>
                  </dl>

                  <section className="space-y-2">
                    <h2 className="text-sm font-semibold text-navy">
                      Perubahan yang diajukan
                    </h2>
                    {proposedChanges.length > 0 ? (
                      <div className="space-y-2">
                        {proposedChanges.map((change) => (
                          <div
                            key={change.field}
                            className="rounded-md border border-border bg-white p-3 text-xs"
                          >
                            <p className="font-semibold text-navy">
                              {change.field}
                            </p>
                            <p className="mt-1 text-text-muted">
                              Sebelum: {change.before ?? '—'}
                            </p>
                            <p className="text-text">
                              Sesudah: {change.after ?? '—'}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="rounded-md border border-dashed border-border p-3 text-xs text-text-muted">
                        Rincian perbandingan nilai sebelum dan sesudah menunggu
                        payload detail dari backend.
                      </p>
                    )}
                  </section>

                  <section className="space-y-2">
                    <h2 className="text-sm font-semibold text-navy">
                      Riwayat status
                    </h2>
                    {statusHistory.length > 0 ? (
                      <ul className="space-y-2">
                        {statusHistory.map((entry) => (
                          <li
                            key={entry.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-white p-2.5 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <StatusLabel status={entry.status} />
                              <span className="font-medium text-navy">
                                {entry.actor}
                              </span>
                            </div>
                            <span className="text-text-muted">
                              {formatDateWib(entry.timestamp)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="rounded-md border border-dashed border-border p-3 text-xs text-text-muted">
                        Riwayat transisi status belum tersedia karena endpoint
                        publication history masih dalam status OPEN.
                      </p>
                    )}
                  </section>

                  <ValidationSummary errors={validationErrors} />

                  <FormField
                    id="reviewer-note"
                    label="Catatan reviewer"
                    helperText="Wajib diisi jika memilih Return agar kurator mengetahui bagian yang perlu diperbaiki."
                  >
                    <Textarea
                      id="reviewer-note"
                      value={reviewerNote}
                      onChange={(e) => setReviewerNote(e.target.value)}
                      placeholder="Tulis catatan untuk kurator..."
                      rows={3}
                    />
                  </FormField>

                  <div className="space-y-2 border-t border-border pt-4">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="primary"
                        onClick={handleApprove}
                      >
                        Approve
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={handleReturn}
                      >
                        Return
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        onClick={() => setArchiveConfirmOpen(true)}
                      >
                        Archive
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled
                        title="Menunggu persetujuan Approve serta klarifikasi kontrak Publish vs Approve"
                      >
                        Publish
                      </Button>
                    </div>
                    <p className="text-xs text-text-muted">
                      Publish aktif hanya setelah Approve. (Status kontrak
                      pemisahan endpoint Approve dan Publish masih OPEN di
                      DOC-04).
                    </p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={archiveConfirmOpen}
        onOpenChange={setArchiveConfirmOpen}
        title="Arsipkan konten ini?"
        description="Konten yang diarsipkan tidak akan tampil di katalog publik maupun matching baru, namun histori snapshot tetap terjaga."
        confirmLabel="Ya, Arsipkan"
        cancelLabel="Batal"
        tone="danger"
        onConfirm={handleArchiveConfirm}
      />
    </motion.div>
  )
}

import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useToast } from '@/app/useToast'
import {
  Breadcrumb,
  Button,
  Card,
  CardContent,
  Dialog,
  ErrorState,
  FormField,
  Input,
  LoadingState,
  ResponsiveDataTable,
  SearchInput,
  Select,
  Textarea,
  ValidationSummary,
  type DataColumn,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import { formatDateWib } from '@/lib/formatDate'
import type { DataSourceDto } from '@/types'
import { ApiIntegrationHoldBanner } from '../components/ApiIntegrationHoldBanner'

export interface DataSourcesPageProps {
  initialSources?: DataSourceDto[]
  isLoading?: boolean
  errorMessage?: string | null
  onRetry?: () => void
}

const SOURCE_TYPE_OPTIONS = [
  { value: 'all', label: 'Semua tipe' },
  { value: 'Dokumen resmi', label: 'Dokumen resmi' },
  { value: 'Publikasi', label: 'Publikasi' },
  { value: 'Regulasi', label: 'Regulasi' },
]

function isValidHttpUrl(raw: string): boolean {
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

export function DataSourcesPage({
  initialSources = [],
  isLoading = false,
  errorMessage = null,
  onRetry,
}: DataSourcesPageProps) {
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()

  const [sources] = useState<DataSourceDto[]>(initialSources)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [selectedSource, setSelectedSource] = useState<DataSourceDto | null>(
    null,
  )
  const [holdMessage, setHoldMessage] = useState<string | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [sourceName, setSourceName] = useState('')
  const [sourceType, setSourceType] = useState('Dokumen resmi')
  const [sourceUrl, setSourceUrl] = useState('')
  const [verifiedAt, setVerifiedAt] = useState('')
  const [notes, setNotes] = useState('')
  const [formErrors, setFormErrors] = useState<string[]>([])

  const filteredSources = useMemo(() => {
    return sources.filter((item) => {
      const matchSearch =
        !search.trim() ||
        item.source_name.toLowerCase().includes(search.trim().toLowerCase())
      const matchType =
        typeFilter === 'all' || item.source_type === typeFilter
      return matchSearch && matchType
    })
  }, [search, sources, typeFilter])

  const notifyApiPending = (actionLabel: string) => {
    const msg = `Aksi "${actionLabel}" belum dijalankan ke backend karena integrasi A13 (/api/admin/data-sources) berstatus HOLD menunggu kontrak update verifikasi dan daftar record pemakai dari BE-01.`
    setHoldMessage(msg)
    showToast({
      variant: 'info',
      title: 'API integration pending',
      description: msg,
    })
  }

  const openFormDialog = (existing?: DataSourceDto) => {
    setFormErrors([])
    setSourceName(existing?.source_name ?? '')
    setSourceType(existing?.source_type ?? 'Dokumen resmi')
    setSourceUrl(existing?.url ?? '')
    // Never fabricate verified_at when null
    setVerifiedAt(existing?.verified_at ? existing.verified_at.slice(0, 10) : '')
    setNotes(existing?.notes ?? '')
    setFormOpen(true)
  }

  const handleSubmitForm = () => {
    const errs: string[] = []
    if (!sourceName.trim()) {
      errs.push('Nama sumber wajib diisi.')
    }
    if (!sourceType.trim()) {
      errs.push('Tipe sumber wajib dipilih.')
    }
    if (sourceUrl.trim() && !isValidHttpUrl(sourceUrl.trim())) {
      errs.push('URL sumber harus berformat http:// atau https:// yang valid.')
    }
    setFormErrors(errs)
    if (errs.length > 0) {
      return
    }
    setFormOpen(false)
    notifyApiPending('Simpan Sumber & Verifikasi')
  }

  const columns: DataColumn<DataSourceDto>[] = [
    {
      key: 'name',
      header: 'Nama sumber',
      cell: (row) => (
        <span className="font-medium text-navy">{row.source_name}</span>
      ),
    },
    {
      key: 'type',
      header: 'Tipe',
      cell: (row) => <span className="text-sm text-text">{row.source_type}</span>,
    },
    {
      key: 'url',
      header: 'URL',
      cell: (row) => (
        <span className="break-all text-xs text-text-muted">
          {row.url ?? 'Belum tersedia'}
        </span>
      ),
    },
    {
      key: 'verified_at',
      header: 'Diperiksa',
      cell: (row) => (
        <span className="text-sm text-text">
          {row.verified_at ? formatDateWib(row.verified_at) : 'Belum diperiksa'}
        </span>
      ),
    },
    {
      key: 'usage_count',
      header: 'Dipakai oleh',
      cell: (row) => (
        <span className="text-sm text-text">
          {typeof row.usage_count === 'number'
            ? `${row.usage_count} record`
            : 'Belum tersedia'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      cell: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={() => setSelectedSource(row)}
          >
            Lihat record
          </Button>
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={() => openFormDialog(row)}
          >
            Ubah
          </Button>
        </div>
      ),
    },
  ]

  if (isLoading) {
    return (
      <LoadingState
        title="Memuat sumber dan verifikasi..."
        description="Menyiapkan daftar sumber rujukan master data."
      />
    )
  }

  if (errorMessage) {
    return (
      <ErrorState
        title="Daftar sumber belum dapat dimuat"
        message={errorMessage}
        onRetry={onRetry}
      />
    )
  }

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: 'easeOut' }}
      className="space-y-6"
    >
      <Breadcrumb
        items={[
          { label: 'Admin', to: ROUTES.ADMIN_HOME },
          { label: 'Kurasi dan Publikasi', to: ROUTES.ADMIN_REVIEW },
          { label: 'Sumber dan Verifikasi' },
        ]}
      />

      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
            Sumber dan verifikasi
          </h1>
          <p className="text-sm text-text-muted sm:text-base">
            Setiap data publik harus punya sumber dan tanggal diperiksa.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          className="w-full shrink-0 sm:w-auto"
          onClick={() => openFormDialog()}
        >
          Tambah Sumber
        </Button>
      </header>

      <ApiIntegrationHoldBanner
        frameCode="A13"
        holdSummary="Integrasi backend /api/admin/data-sources masih HOLD menunggu kejelasan kontrak PUT update verifikasi dan endpoint daftar record pemakai."
      />

      {holdMessage && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-blue/30 bg-blue-bg px-4 py-3 text-sm text-blue-strong"
        >
          {holdMessage}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-[1fr_220px] sm:items-end">
        <SearchInput
          id="search-data-source"
          label="Cari nama sumber"
          value={search}
          onChange={setSearch}
          placeholder="Cari nama sumber"
        />
        <FormField id="filter-source-type" label="Tipe sumber">
          <Select
            id="filter-source-type"
            ariaLabel="Semua tipe"
            options={SOURCE_TYPE_OPTIONS}
            value={typeFilter}
            onValueChange={setTypeFilter}
          />
        </FormField>
      </div>

      <ResponsiveDataTable
        data={filteredSources}
        columns={columns}
        getRowKey={(row) => String(row.id)}
        caption="Tabel sumber rujukan dan status verifikasi"
        emptyMessage={
          sources.length === 0
            ? 'Belum ada data sumber dimuat (API integration pending).'
            : 'Tidak ada sumber yang sesuai filter pencarian.'
        }
      />

      {selectedSource && (
        <Card>
          <CardContent className="space-y-2 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-navy">
                Record yang memakai: {selectedSource.source_name}
              </h2>
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={() => setSelectedSource(null)}
              >
                Tutup
              </Button>
            </div>
            <p className="text-sm text-text-muted">
              Daftar detail entitas pemakai sumber belum dimuat karena endpoint
              relasi record belum tersedia pada kontrak DOC-04 (API integration
              pending).
            </p>
          </CardContent>
        </Card>
      )}

      <Dialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Form Sumber dan Verifikasi"
        description="Jangan mengisi tanggal verifikasi apabila sumber belum benar-benar diperiksa."
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setFormOpen(false)}
            >
              Batal
            </Button>
            <Button type="button" variant="primary" onClick={handleSubmitForm}>
              Validasi Lokal
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <ValidationSummary errors={formErrors} />
          <FormField id="src-name" label="Nama sumber" required>
            <Input
              id="src-name"
              value={sourceName}
              onChange={(e) => setSourceName(e.target.value)}
              placeholder="Nama dokumen atau lembaga rujukan"
            />
          </FormField>
          <FormField id="src-type" label="Tipe" required>
            <Select
              id="src-type"
              value={sourceType}
              onValueChange={setSourceType}
              options={SOURCE_TYPE_OPTIONS.filter((o) => o.value !== 'all')}
            />
          </FormField>
          <FormField id="src-url" label="URL" optional>
            <Input
              id="src-url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://..."
            />
          </FormField>
          <FormField id="src-verified" label="Tanggal diperiksa" optional>
            <Input
              id="src-verified"
              type="date"
              value={verifiedAt}
              onChange={(e) => setVerifiedAt(e.target.value)}
            />
          </FormField>
          <FormField id="src-notes" label="Catatan" optional>
            <Textarea
              id="src-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan pemeriksaan sumber"
            />
          </FormField>
        </div>
      </Dialog>
    </motion.div>
  )
}

import { FileSpreadsheet, Upload, Loader2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useRef, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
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
  NoticeBanner,
  ValidationSummary,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import { ApiIntegrationHoldBanner } from '../components/ApiIntegrationHoldBanner'
import { importApi } from '@/api/services/import.api'

const TEMPLATE_FILENAME = 'CareerPath_Master_Data_Template_V3.xlsx'

const TEMPLATE_SHEETS = [
  { name: 'Categories', columns: ['code', 'name', 'description'] },
  { name: 'Subcategories', columns: ['code', 'category_code', 'name', 'description'] },
  { name: 'Groups', columns: ['code', 'subcategory_code', 'name', 'description'] },
  { name: 'Occupations', columns: ['code', 'group_code', 'name', 'slug', 'summary'] },
  { name: 'Skills', columns: ['code', 'name', 'description'] },
  { name: 'Occupation Skills', columns: ['occupation_code', 'skill_code', 'requirement_type', 'target_level', 'priority'] },
  { name: 'Education Programs', columns: ['code', 'level', 'field', 'program_name', 'description'] },
  { name: 'Industries', columns: ['code', 'name', 'description'] },
  { name: 'Workplace Types', columns: ['code', 'industry_code', 'name', 'description'] },
  { name: 'Occupation Educations', columns: ['occupation_code', 'education_program_code', 'relationship_type', 'is_mandatory', 'rationale', 'source_code'] },
  { name: 'Occupation Workplaces', columns: ['occupation_code', 'workplace_type_code', 'relevance_reason', 'activity_example', 'source_code'] },
] as const

const TEMPLATE_LIMITS = {
  format: '.xlsx',
  maxFileSizeMB: 10,
  maxSheets: 12,
  maxRowsPerSheet: 5000,
  maxTotalRows: 20000,
  importMode: 'create_only' as const,
} as const

function isSupportedXlsxFile(file: File): boolean {
  const lower = file.name.toLowerCase()
  return lower.endsWith('.xlsx') && !lower.endsWith('.xlsm')
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  return `${(kb / 1024).toFixed(2)} MB`
}

export function BulkImportPage() {
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const [holdMessage, setHoldMessage] = useState<string | null>(null)
  const [isDownloading, setIsDownloading] = useState(false)

  const notifyApiPending = (actionLabel: string) => {
    const msg = `Aksi "${actionLabel}" belum mengirim atau mengunduh berkas dari backend karena integrasi A17 (/api/admin/import/*) berstatus HOLD menunggu finalisasi autentikasi unduh template serta konfirmasi batas ukuran file (API-OD-08).`
    setHoldMessage(msg)
    showToast({
      variant: 'info',
      title: 'API integration pending',
      description: msg,
    })
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null
    setHoldMessage(null)

    if (!file) {
      setSelectedFile(null)
      setValidationErrors([])
      return
    }

    if (!isSupportedXlsxFile(file)) {
      setSelectedFile(null)
      setValidationErrors([
        `Format file "${file.name}" tidak didukung. Hanya file .xlsx tanpa makro (.xlsm dan format lain ditolak) yang diperbolehkan.`,
      ])
      return
    }

    setValidationErrors([])
    setSelectedFile(file)
  }

  const handleDownloadTemplate = async () => {
    setHoldMessage(null)
    setIsDownloading(true)

    try {
      const blob = await importApi.downloadTemplate()

      const contentDisposition = (blob as unknown as { [key: string]: string })['_contentDisposition'] as string | undefined
      const filenameFromHeader = contentDisposition
        ? contentDisposition.replace(/^attachment;\s*filename=["']?([^"']+)["']?$/, '$1')
        : null
      const downloadFilename = filenameFromHeader ?? TEMPLATE_FILENAME

      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = downloadFilename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      showToast({
        variant: 'success',
        title: 'Template berhasil diunduh',
        description: `Berkas ${downloadFilename} telah disimpan ke komputer Anda.`,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal mengunduh template.'
      setHoldMessage(message)
      showToast({
        variant: 'error',
        title: 'Unduh template gagal',
        description: message,
      })
    } finally {
      setIsDownloading(false)
    }
  }

  const handleValidateSubmit = () => {
    if (!selectedFile) {
      setValidationErrors([
        'Pilih file Excel .xlsx terlebih dahulu sebelum menjalankan pemeriksaan dan validasi.',
      ])
      return
    }

    if (!isSupportedXlsxFile(selectedFile)) {
      setSelectedFile(null)
      setValidationErrors([
        `Format file "${selectedFile.name}" tidak didukung. Hanya file .xlsx tanpa makro yang diperbolehkan.`,
      ])
      return
    }

    setValidationErrors([])
    notifyApiPending(`Periksa dan Validasi (${selectedFile.name})`)
  }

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
            { label: 'Import Data Massal' },
          ]}
        />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-navy">
              Import Data Massal (.xlsx)
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Unduh template resmi V3, lengkapi data master, lalu unggah untuk
              divalidasi sebelum masuk ke antrean review.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">A17 • Bulk Import</Badge>
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.ADMIN_IMPORT_HISTORY}>Riwayat Import</Link>
            </Button>
          </div>
        </div>
      </div>

      <ApiIntegrationHoldBanner
        frameCode="A17"
        holdSummary="Unggah dan validasi berkas (.xlsx) masih berstatus HOLD. Pengunduhan template sudah tersedia."
        contractNotes="Template V3: 11 sheet, maksimal 10 MB, 12 sheet, 5.000 baris per sheet, 20.000 baris total, mode create_only."
      />

      {holdMessage ? (
        <NoticeBanner
          tone="info"
          title="Informasi"
          description={holdMessage}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>1. Unduh Template Resmi</CardTitle>
            <CardDescription>
              Template V3 berisi {TEMPLATE_SHEETS.length} sheet dengan struktur kolom baku
              yang disepakati dengan backend.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border border-border bg-surface-muted p-3 text-xs text-text">
              <p className="font-semibold text-navy">
                Daftar {TEMPLATE_SHEETS.length} sheet pada workbook template V3:
              </p>
              <ul className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">
                {TEMPLATE_SHEETS.map((sheet) => (
                  <li key={sheet.name} className="font-mono text-[11px]">
                    {sheet.name}
                  </li>
                ))}
              </ul>
            </div>

            <Button
              type="button"
              variant="secondary"
              className="w-full"
              disabled={isDownloading}
              onClick={handleDownloadTemplate}
            >
              {isDownloading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Mengunduh…
                </>
              ) : (
                <>
                  <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                  Unduh template resmi (.xlsx)
                </>
              )}
            </Button>

            <div className="space-y-2 border-t border-border pt-4">
              <h2 className="text-sm font-semibold text-navy">
                2. Petunjuk Pengisian
              </h2>
              <ul className="list-disc space-y-1.5 pl-4 text-xs text-text-muted">
                <li>
                  Gunakan format berkesan <strong>.xlsx</strong> tanpa makro
                  (berkas <code>.xlsm</code> ditolak secara otomatis).
                </li>
                <li>
                  Semua data hasil import masuk sebagai{' '}
                  <strong>Draft/Review</strong>, bukan langsung Published.
                </li>
                <li>
                  Template dihasilkan langsung dari backend dan selalu sinkron
                  dengan struktur V3 terbaru.
                </li>
              </ul>
            </div>

            <div className="rounded-lg border border-border bg-surface-muted p-3 text-xs text-text-muted">
              <p className="font-semibold text-navy mb-1">Batas template V3:</p>
              <ul className="list-disc space-y-1 pl-4">
                <li>Format berkas: {TEMPLATE_LIMITS.format}</li>
                <li>Maksimal ukuran berkas: {TEMPLATE_LIMITS.maxFileSizeMB} MB</li>
                <li>Maksimal jumlah sheet: {TEMPLATE_LIMITS.maxSheets}</li>
                <li>Maksimal baris data per sheet: {TEMPLATE_LIMITS.maxRowsPerSheet.toLocaleString('id-ID')}</li>
                <li>Maksimal total baris data: {TEMPLATE_LIMITS.maxTotalRows.toLocaleString('id-ID')}</li>
                <li>Mode impor: <strong>{TEMPLATE_LIMITS.importMode}</strong> (hanya membuat data baru)</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>3. Unggah File Import</CardTitle>
            <CardDescription>
              Pilih file .xlsx yang telah diisi untuk pemeriksaan struktur dan
              validasi nilai.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ValidationSummary errors={validationErrors} />

            <div className="rounded-xl border-2 border-dashed border-border-strong bg-surface-muted/40 p-6 text-center">
              <Upload
                className="mx-auto mb-3 h-8 w-8 text-teal-strong"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-navy">
                Pilih berkas Excel (.xlsx) dari komputer Anda
              </p>
              <p className="mt-1 text-xs text-text-muted">
                Format diterima: .xlsx • Format ditolak: .xlsm, .csv, .xls
              </p>

              <input
                ref={fileInputRef}
                id="bulk-import-file-input"
                type="file"
                accept=".xlsx"
                aria-label="Pilih file .xlsx"
                className="sr-only"
                onChange={handleFileChange}
              />

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Pilih File .xlsx
                </Button>
                {selectedFile ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedFile(null)
                      setValidationErrors([])
                      if (fileInputRef.current) {
                        fileInputRef.current.value = ''
                      }
                    }}
                  >
                    Hapus Pilihan
                  </Button>
                ) : null}
              </div>
            </div>

            {selectedFile ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-teal/30 bg-teal-bg/35 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-navy">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-text-muted">
                    Ukuran: {formatFileSize(selectedFile.size)} • Format .xlsx
                    tervalidasi lokal
                  </p>
                </div>
                <Badge tone="teal">Siap diperiksa</Badge>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
              <Button
                type="button"
                variant="primary"
                onClick={handleValidateSubmit}
              >
                Periksa dan Validasi
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  )
}

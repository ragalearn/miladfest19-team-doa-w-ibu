import { FileSpreadsheet, Upload } from 'lucide-react'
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

const TEMPLATE_SHEET_GROUPS = [
  '00_README',
  '01_categories',
  '02_subcategories',
  '03_occupation_groups',
  '04_data_sources',
  '05_occupations',
  '06_skills',
  '07_skill_level_descriptors',
  '08_occupation_skill_requirements',
  '09_education_programs',
  '10_occupation_education_paths',
  '11_industries',
  '12_workplace_types',
  '13_occupation_workplaces',
  '14_roadmap_templates',
  '15_roadmap_stages',
  '16_learning_resources',
] as const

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

  const handleValidateSubmit = () => {
    if (!selectedFile) {
      setValidationErrors([
        'Pilih file Excel .xlsx terlebih dahulu sebelum menjalankan pemeriksaan dan validasi.',
      ])
      return
    }

    if (!isSupportedXlsxFile(selectedFile)) {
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
              Unduh template resmi multi-sheet, lengkapi data master, lalu
              unggah untuk divalidasi sebelum masuk ke antrean review.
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
        holdSummary="Pengunduhan template berotorisasi (/api/admin/import/template) dan unggah validasi (/api/admin/import/upload) masih berstatus HOLD."
        contractNotes="Batas maksimum ukuran file dan jumlah baris masih berstatus [PLACEHOLDER — API-OD-08 OPEN]."
      />

      {holdMessage ? (
        <NoticeBanner
          tone="info"
          title="API integration pending"
          description={holdMessage}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>1. Unduh Template Resmi</CardTitle>
            <CardDescription>
              Template berisi 17 sheet (00 sampai 16) dengan struktur kolom baku.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border border-border bg-surface-muted p-3 text-xs text-text">
              <p className="font-semibold text-navy">
                Daftar 17 sheet pada workbook template:
              </p>
              <ul className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">
                {TEMPLATE_SHEET_GROUPS.map((sheetName) => (
                  <li key={sheetName} className="font-mono text-[11px]">
                    {sheetName}
                  </li>
                ))}
              </ul>
            </div>

            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={() => notifyApiPending('Unduh template resmi (.xlsx)')}
            >
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              Unduh template resmi (.xlsx)
            </Button>

            <div className="space-y-2 border-t border-border pt-4">
              <h2 className="text-sm font-semibold text-navy">
                2. Petunjuk Pengisian
              </h2>
              <ul className="list-disc space-y-1.5 pl-4 text-xs text-text-muted">
                <li>
                  Gunakan format berkas <strong>.xlsx</strong> tanpa makro
                  (berkas <code>.xlsm</code> ditolak secara otomatis).
                </li>
                <li>
                  Batas ukuran unggahan dan jumlah baris per batch:{' '}
                  <strong>[PLACEHOLDER — menunggu keputusan API-OD-08]</strong>.
                </li>
                <li>
                  Semua data hasil import masuk sebagai{' '}
                  <strong>Draft/Review</strong>, bukan langsung Published.
                </li>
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

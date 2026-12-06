import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/api'
import { AppProviders } from '@/app/Providers'
import { ROUTES } from '@/config/routes'
import {
  AdminUsersPage,
  AuditLogsPage,
  BulkImportPage,
  ContentReviewPage,
  DataSourcesPage,
  ImportHistoryPage,
  ImportPreviewPage,
  ImportResultPage,
  LearningResourcesPage,
  RoadmapFormPage,
} from '@/features/admin'
import type {
  AdminUserDto,
  AuditLogDto,
  DataSourceDto,
  ImportBatchSummaryDto,
  ImportValidationPreviewDto,
  ReviewQueueItemDto,
} from '@/types'

function renderInAdminRouter(
  ui: React.ReactElement,
  initialEntry = '/admin',
  routePath = '*',
) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path={routePath} element={ui} />
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  )
}

describe('FE-02 Admin A11-A20 (UI-First, API HOLD)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('A11 RoadmapFormPage: reorders stages via keyboard, validates required fields, and triggers HOLD without API calls', async () => {
    const getSpy = vi.spyOn(apiClient, 'get')
    const postSpy = vi.spyOn(apiClient, 'post')
    const user = userEvent.setup()

    renderInAdminRouter(
      <RoadmapFormPage
        initialTitle="Template Analis Data"
        initialOccupationId="occ-1"
        occupationOptions={[{ value: 'occ-1', label: 'Analis Data' }]}
        initialStages={[
          {
            localId: 's-1',
            sequence: 1,
            title: 'Dasar SQL',
            objective: 'Menguasai SELECT dan JOIN',
            relatedSkillId: 'SQL',
            practiceActivity: 'Latihan query 10 tabel',
            sourceId: '',
          },
          {
            localId: 's-2',
            sequence: 2,
            title: 'Visualisasi Data',
            objective: 'Menyusun dashboard analitik',
            relatedSkillId: 'BI',
            practiceActivity: 'Studi kasus KPI',
            sourceId: '',
          },
        ]}
      />,
      ROUTES.ADMIN_ROADMAP_NEW,
    )

    expect(
      screen.getByText(/API Integration Pending \(A11 — HOLD\)/i),
    ).toBeInTheDocument()

    const moveDownBtn = screen.getByRole('button', {
      name: /Pindahkan tahap 1 turun/i,
    })
    await user.click(moveDownBtn)

    const inputsAfterMove = screen.getAllByPlaceholderText(/Nama tahap/i)
    expect((inputsAfterMove[0] as HTMLInputElement).value).toBe(
      'Visualisasi Data',
    )
    expect((inputsAfterMove[1] as HTMLInputElement).value).toBe('Dasar SQL')

    await user.click(screen.getByRole('button', { name: /Hapus tahap 1/i }))
    expect(screen.getByText(/Hapus tahap dari draft\?/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^Batal$/i }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })

    await user.click(screen.getByRole('button', { name: /Kirim Review/i }))
    expect(
      screen.getAllByText(/API integration pending/i).length,
    ).toBeGreaterThan(0)
    expect(getSpy).not.toHaveBeenCalled()
    expect(postSpy).not.toHaveBeenCalled()
  })

  it('A12 LearningResourcesPage: renders both tables cleanly without price/checkout fields and validates modal URL', async () => {
    const user = userEvent.setup()
    renderInAdminRouter(
      <LearningResourcesPage />,
      ROUTES.ADMIN_LEARNING_RESOURCES,
    )

    expect(
      screen.getByText(/API Integration Pending \(A12 — HOLD\)/i),
    ).toBeInTheDocument()
    expect(screen.getByText('Panduan per skill')).toBeInTheDocument()
    expect(screen.getByText('Sumber belajar')).toBeInTheDocument()
    expect(screen.queryByLabelText(/harga|checkout|sertifikat/i)).toBeNull()

    await user.click(
      screen.getByRole('button', { name: /Tambah sumber belajar/i }),
    )
    await user.type(screen.getByLabelText(/Nama sumber belajar/i), 'Modul SQL')
    await user.type(screen.getByLabelText(/URL rujukan/i), 'ftp://bukan-http')
    await user.click(screen.getByRole('button', { name: /Validasi Lokal/i }))

    expect(
      screen.getByText(/URL harus berformat http:\/\/ atau https:\/\//i),
    ).toBeInTheDocument()

    await user.clear(screen.getByLabelText(/URL rujukan/i))
    await user.type(
      screen.getByLabelText(/URL rujukan/i),
      'https://example.org/modul-sql',
    )
    await user.click(screen.getByRole('button', { name: /Validasi Lokal/i }))

    expect(
      screen.getAllByText(/API integration pending/i).length,
    ).toBeGreaterThan(0)
  })

  it('A13 DataSourcesPage: filters sources, avoids fabricating verified_at, and exposes HOLD usage panel', async () => {
    const user = userEvent.setup()
    const fixtureSources: DataSourceDto[] = [
      {
        id: 'src-1',
        source_name: 'Kamus Kompetensi SKKNI',
        source_type: 'Dokumen resmi',
        url: 'https://example.org/skkni',
        verified_at: null,
        notes: 'Rujukan nasional',
      },
    ]

    renderInAdminRouter(
      <DataSourcesPage initialSources={fixtureSources} />,
      ROUTES.ADMIN_SOURCES,
    )

    expect(screen.getAllByText('Kamus Kompetensi SKKNI').length).toBeGreaterThan(
      0,
    )
    expect(screen.getAllByText('Belum diperiksa').length).toBeGreaterThan(0)

    await user.click(
      screen.getAllByRole('button', { name: /Lihat record/i })[0],
    )
    expect(
      screen.getByText(/Record yang memakai: Kamus Kompetensi SKKNI/i),
    ).toBeInTheDocument()
    expect(
      screen.getAllByText(/HOLD|belum tersedia/i).length,
    ).toBeGreaterThan(0)
  })

  it('A14 ContentReviewPage: separates Approve/Return/Archive/Publish, requires note on Return, and handles Archive confirm', async () => {
    const user = userEvent.setup()
    const fixtureQueue: ReviewQueueItemDto[] = [
      {
        id: 'rev-1',
        entity_type: 'Occupation',
        entity_id: 'occ-10',
        entity_name: 'Analis Keamanan Informasi',
        status: 'Review',
        submitted_by: 'Kurator Data',
        submitted_at: '2026-12-01T08:00:00Z',
        reviewer_note: null,
      },
    ]

    renderInAdminRouter(
      <ContentReviewPage initialItems={fixtureQueue} />,
      ROUTES.ADMIN_REVIEW,
    )

    expect(
      screen.getByRole('button', { name: /^Publish$/i }),
    ).toBeDisabled()
    expect(
      screen.getByText(/Publish aktif hanya setelah Approve\./i),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^Return$/i }))
    expect(
      screen.getByText(/Catatan reviewer wajib diisi saat mengembalikan konten/i),
    ).toBeInTheDocument()

    await user.type(
      screen.getByPlaceholderText(/Tulis catatan untuk kurator\.\.\./i),
      'Lengkapi sumber SKKNI pada deskripsi profesi.',
    )
    await user.click(screen.getByRole('button', { name: /^Return$/i }))
    expect(
      screen.getAllByText(/API integration pending/i).length,
    ).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: /^Archive$/i }))
    expect(screen.getByText(/Arsipkan konten ini\?/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Ya, Arsipkan/i }))
    expect(
      screen.getAllByText(/API integration pending/i).length,
    ).toBeGreaterThan(0)
  })

  it('A15 AdminUsersPage: renders empty HOLD state without fake rows by default, and filters without role change UI when provided fixture', async () => {
    const user = userEvent.setup()

    const { unmount } = renderInAdminRouter(
      <AdminUsersPage />,
      ROUTES.ADMIN_USERS,
    )
    expect(
      screen.getByText(/Belum ada data pengguna ditampilkan/i),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Ubah Role/i })).toBeNull()
    unmount()

    const usersFixture: AdminUserDto[] = [
      {
        id: 'usr-1',
        display_name: 'Sari Wulandari',
        email: 'sari@example.org',
        role: 'user',
        status: 'active',
        created_at: '2026-11-10T04:00:00Z',
      },
      {
        id: 'usr-2',
        display_name: 'Budi Santoso',
        email: 'budi@example.org',
        role: 'admin',
        status: 'inactive',
        created_at: '2026-11-11T04:00:00Z',
      },
    ]

    renderInAdminRouter(
      <AdminUsersPage initialUsers={usersFixture} />,
      ROUTES.ADMIN_USERS,
    )

    expect(screen.getAllByText('Sari Wulandari').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Budi Santoso').length).toBeGreaterThan(0)

    await user.type(
      screen.getByPlaceholderText(/Cari nama atau email\.\.\./i),
      'Sari',
    )
    expect(screen.getAllByText('Sari Wulandari').length).toBeGreaterThan(0)
    expect(screen.queryByText('Budi Santoso')).toBeNull()

    await user.click(
      screen.getAllByRole('button', { name: /Nonaktifkan/i })[0],
    )
    expect(screen.getByText(/Nonaktifkan akun ini\?/i)).toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: /Konfirmasi Nonaktifkan/i }),
    )
    expect(
      screen.getAllByText(/API integration pending/i).length,
    ).toBeGreaterThan(0)
  })

  it('A16 AuditLogsPage: renders read-only notice without edit/delete controls and filters log entries', async () => {
    const user = userEvent.setup()
    const fixtureLogs: AuditLogDto[] = [
      {
        id: 'log-1',
        occurred_at: '2026-12-01T09:15:00Z',
        actor_name: 'Admin Kurator',
        action: 'APPROVE',
        target_type: 'Occupation',
        target_id: 'occ-1',
        result: 'Success',
        summary: 'Persetujuan akhir publikasi profesi.',
      },
      {
        id: 'log-2',
        occurred_at: '2026-12-02T10:30:00Z',
        actor_name: 'Operator Import',
        action: 'IMPORT_COMMIT',
        target_type: 'ImportBatch',
        target_id: 'batch-22',
        result: 'Success',
        summary: 'Commit batch template 00-16.',
      },
    ]

    renderInAdminRouter(
      <AuditLogsPage initialLogs={fixtureLogs} />,
      ROUTES.ADMIN_AUDIT,
    )

    expect(
      screen.getByText(/Catatan audit bersifat read-only/i),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Hapus|Edit|Ubah/i })).toBeNull()

    await user.type(
      screen.getByPlaceholderText(/Cari aktor atau target\.\.\./i),
      'Operator',
    )
    await user.click(screen.getByRole('button', { name: /Terapkan Filter/i }))

    expect(screen.getAllByText('Operator Import').length).toBeGreaterThan(0)
    expect(screen.queryByText('Admin Kurator')).toBeNull()
  })

  it('A17 BulkImportPage: displays V3 11-sheet template info, enables real download, rejects .xlsm, and allows valid .xlsx check (upload HOLD)', async () => {
    const user = userEvent.setup()
    renderInAdminRouter(<BulkImportPage />, ROUTES.ADMIN_IMPORT)

    // V3 template sheet names
    expect(screen.getByText('Categories')).toBeInTheDocument()
    expect(screen.getByText('Occupation Skills')).toBeInTheDocument()
    expect(screen.getByText('Occupation Workplaces')).toBeInTheDocument()
    expect(
      screen.queryByText('00_README'),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText('16_learning_resources'),
    ).not.toBeInTheDocument()

    // Download button is active (not HOLD)
    const downloadBtn = screen.getByRole('button', {
      name: /Unduh template resmi/i,
    })
    expect(downloadBtn).not.toBeDisabled()

    // No old HOLD message for download
    expect(
      screen.queryByText(/Unduh template resmi \(.xlsx\) berstatus HOLD/i),
    ).not.toBeInTheDocument()

    // V3 limits displayed
    expect(screen.getAllByText(/10 MB/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/5\.000/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/20\.000/).length).toBeGreaterThan(0)

    const fileInput = screen.getByLabelText(/Pilih file \.xlsx/i) as HTMLInputElement
    const invalidMacroFile = new File(['macro-data'], 'master-data.xlsm', {
      type: 'application/vnd.ms-excel.sheet.macroEnabled.12',
    })
    fireEvent.change(fileInput, { target: { files: [invalidMacroFile] } })

    await waitFor(() => {
      expect(
        screen.getByText(/\.xlsm dan format lain ditolak/i),
      ).toBeInTheDocument()
    })

    const validFile = new File(['xlsx-bytes'], 'master-careerpath.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    fireEvent.change(fileInput, { target: { files: [validFile] } })

    expect(screen.getByText('master-careerpath.xlsx')).toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: /Periksa dan Validasi/i }),
    )
    expect(
      screen.getAllByText(/API integration pending/i).length,
    ).toBeGreaterThan(0)
  })

  it('A18 ImportPreviewPage: disables Commit Import on critical errors and opens confirm modal when valid', async () => {
    const user = userEvent.setup()
    const blockedPreview: ImportValidationPreviewDto = {
      batch_id: 'batch-err-1',
      status: 'ValidationFailed',
      can_commit: false,
      sheets: [
        {
          sheet_name: '05_occupations',
          valid_count: 10,
          error_count: 2,
          warning_count: 1,
          duplicate_count: 0,
        },
      ],
      issues: [
        {
          sheet_name: '05_occupations',
          row_number: 4,
          column_name: 'code',
          severity: 'error',
          raw_value: null,
          message: 'Kode profesi wajib diisi.',
        },
      ],
    }

    const { unmount } = renderInAdminRouter(
      <ImportPreviewPage preview={blockedPreview} />,
      '/admin/import/batch-err-1/preview',
      ROUTES.ADMIN_IMPORT_PREVIEW,
    )

    expect(
      screen.getByRole('button', { name: /Commit Import/i }),
    ).toBeDisabled()
    expect(
      screen.getByText(/Commit Import Dinonaktifkan/i),
    ).toBeInTheDocument()
    unmount()

    const validPreview: ImportValidationPreviewDto = {
      batch_id: 'batch-ok-1',
      status: 'Validated',
      can_commit: true,
      sheets: [
        {
          sheet_name: '05_occupations',
          valid_count: 12,
          error_count: 0,
          warning_count: 0,
          duplicate_count: 0,
        },
      ],
      issues: [],
    }

    renderInAdminRouter(
      <ImportPreviewPage preview={validPreview} />,
      '/admin/import/batch-ok-1/preview',
      ROUTES.ADMIN_IMPORT_PREVIEW,
    )

    await user.click(
      screen.getByRole('radio', {
        name: /Tambah dan perbarui data yang ada/i,
      }),
    )
    expect(
      screen.getByText(/Data perbandingan Nilai lama dan Nilai baru masih berstatus OPEN/i),
    ).toBeInTheDocument()

    const commitBtn = screen.getByRole('button', { name: /Commit Import/i })
    expect(commitBtn).toBeEnabled()
    await user.click(commitBtn)

    expect(
      screen.getByText(/Commit 12 record sebagai Draft\/Review\?/i),
    ).toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: /Ya, Commit Sekarang/i }),
    )
    expect(
      screen.getAllByText(/API integration pending/i).length,
    ).toBeGreaterThan(0)
  })

  it('A19 ImportResultPage: shows Draft/Review notice, renders dash for omitted skipped_count, and links to Review', async () => {
    const user = userEvent.setup()
    const batchResult: ImportBatchSummaryDto = {
      batch_id: 'batch-res-9',
      file_name: 'update-profesi.xlsx',
      template_version: 'v1.0',
      uploader_name: 'Admin Kurator',
      status: 'Committed',
      can_commit: false,
      summary: {
        valid: 18,
        warning: 2,
        error: 0,
        duplicate: 1,
      },
      created_count: 15,
      updated_count: 3,
      created_at: '2026-12-03T10:00:00Z',
    }

    renderInAdminRouter(
      <ImportResultPage result={batchResult} />,
      '/admin/import/batch-res-9/hasil',
      ROUTES.ADMIN_IMPORT_RESULT,
    )

    expect(
      screen.getByText(
        /Semua data hasil import masuk sebagai Draft\/Review, bukan Published\./i,
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('15')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getAllByText('—').length).toBeGreaterThan(0)

    const reviewLink = screen.getByRole('link', { name: /Lanjut ke Review/i })
    expect(reviewLink).toHaveAttribute('href', ROUTES.ADMIN_REVIEW)

    await user.click(
      screen.getByRole('button', { name: /Unduh laporan error \(CSV\)/i }),
    )
    expect(
      screen.getAllByText(/API integration pending/i).length,
    ).toBeGreaterThan(0)
  })

  it('A20 ImportHistoryPage: routes Buka detail conditionally to preview vs result and omits cancel/retry buttons', () => {
    const batches: ImportBatchSummaryDto[] = [
      {
        batch_id: 'b-valfail',
        file_name: 'batch-validasi-gagal.xlsx',
        template_version: 'v1.0',
        uploader_name: 'Kurator A',
        status: 'ValidationFailed',
        can_commit: false,
        summary: { valid: 4, warning: 0, error: 3, duplicate: 0 },
        created_at: '2026-12-01T07:00:00Z',
      },
      {
        batch_id: 'b-done',
        file_name: 'batch-sukses.xlsx',
        template_version: 'v1.0',
        uploader_name: 'Kurator B',
        status: 'Committed',
        can_commit: false,
        summary: { valid: 20, warning: 1, error: 0, duplicate: 0 },
        created_count: 20,
        updated_count: 0,
        created_at: '2026-12-02T07:00:00Z',
      },
    ]

    renderInAdminRouter(
      <ImportHistoryPage initialBatches={batches} />,
      ROUTES.ADMIN_IMPORT_HISTORY,
    )

    expect(screen.getAllByText('Gagal Validasi').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Selesai').length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: /Batalkan|Retry|Ulangi/i })).toBeNull()

    const detailLinks = screen.getAllByRole('link', { name: /Buka detail/i })
    const hrefs = detailLinks.map((link) => link.getAttribute('href'))
    expect(hrefs).toContain('/admin/import/b-valfail/preview')
    expect(hrefs).toContain('/admin/import/b-done/hasil')
  })
})

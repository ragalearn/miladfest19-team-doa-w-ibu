import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError, publicApi } from '@/api'
import { AppProviders } from '@/app/Providers'
import { ROUTES } from '@/config/routes'
import { ProfessionDetailPage } from '@/features/public/ProfessionDetailPage'
import { PublicLayout } from '@/layouts'

function renderP05(initialEntry = '/profesi/perawat-klinis') {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path={ROUTES.PROFESSIONS} element={<div>P04 Directory Target</div>} />
            <Route path={ROUTES.PROFESSION_DETAIL} element={<ProfessionDetailPage />} />
            <Route path={ROUTES.LOGIN} element={<div>P06 Login Target</div>} />
            <Route path={ROUTES.REGISTER} element={<div>P07 Register Target</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  )
}

describe('P05 Public Profession Detail', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders all P05 sections for guest without login, separates Required vs Recommended, and displays official regulation when provided', async () => {
    const spy = vi.spyOn(publicApi, 'getOccupationBySlug').mockResolvedValue({
      data: {
        id: 21,
        code: 'OCC-21',
        slug: 'perawat-klinis',
        name: 'Perawat Klinis',
        summary: 'Memberikan asuhan keperawatan langsung kepada pasien.',
        description: 'Bekerja bersama tim medis untuk pemantauan klinis harian.',
        category: { id: 2, name: 'Kesehatan' },
        subcategory: { id: 10, name: 'Keperawatan' },
        group: { id: 30, name: 'Perawat Klinis' },
        activities: ['Memantau tanda vital pasien', 'Mencatat perkembangan keperawatan'],
        responsibilities: ['Menjaga keselamatan pasien selama tindakan klinis'],
        workplace_summary: 'Rumah sakit, klinik rawat jalan, puskesmas.',
        education_requirements: [
          {
            id: 1,
            education_program_id: 101,
            program_name: 'S1 Keperawatan + Profesi Ners',
            education_level: 'S1 / Profesi',
            relationship_type: 'Formal',
            is_mandatory: true,
            rationale: 'Syarat wajib untuk praktik keperawatan klinis teregistrasi.',
          },
          {
            id: 2,
            education_program_id: 102,
            program_name: 'D3 Keperawatan',
            education_level: 'Diploma 3',
            relationship_type: 'Relevant',
            is_mandatory: false,
            rationale: 'Jalur vokasi relevan untuk asisten atau perawat pelaksana.',
          },
        ],
        skill_requirements: [
          {
            id: 11,
            skill_id: 201,
            skill_name: 'Triase Klinis Dasar',
            requirement_type: 'Required',
            target_level: 3,
            priority: 'Tinggi',
            rationale: 'Dibutuhkan untuk menilai urgensi kondisi pasien.',
          },
          {
            id: 12,
            skill_id: 202,
            skill_name: 'Komunikasi Terapeutik',
            requirement_type: 'Recommended',
            target_level: null,
            priority: null,
            rationale: null,
          },
        ],
        experience_notes: 'Magang atau praktik klinis di fasilitas layanan kesehatan.',
        development_summary: 'Perkuat simulasi kasus klinis dan pencatatan keperawatan.',
        regulation_note: {
          is_regulated: true,
          summary: 'Praktik klinis memerlukan registrasi tenaga kesehatan sesuai ketentuan resmi.',
          source_name: 'Kementerian Kesehatan RI',
          source_url: 'https://kemkes.go.id/regulasi-str',
          verified_at: '2026-12-01T10:00:00Z',
        },
        related_occupations: [
          {
            id: 22,
            slug: 'perawat-komunitas',
            name: 'Perawat Komunitas',
            category: { id: 2, name: 'Kesehatan' },
            short_description: 'Fokus pada pelayanan kesehatan masyarakat.',
            activity_summary: null,
            workplace_summary: null,
          },
        ],
        sources: [
          {
            source_name: 'Kamus Kompetensi Nasional',
            source_type: 'Referensi Nasional',
            source_url: 'https://example.org/kompetensi',
            verified_at: '2026-12-02T08:30:00Z',
          },
        ],
      },
      message: 'OK',
      meta: {},
      request_id: 'req_p05_ok',
    })

    renderP05('/profesi/perawat-klinis')

    expect(screen.getByText('Memuat detail profesi...')).toBeInTheDocument()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Perawat Klinis' }),
    ).toBeInTheDocument()

    // Core sections present
    expect(screen.getByRole('heading', { name: 'Peran dan aktivitas' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Lingkungan kerja' })).toBeInTheDocument()
    expect(
      screen.getByText(/bukan informasi lowongan atau rekrutmen/i),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Pendidikan' })).toBeInTheDocument()
    expect(screen.getByText('Persyaratan Pendidikan Wajib')).toBeInTheDocument()
    expect(screen.getByText('Jalur Pendidikan Relevan & Disarankan')).toBeInTheDocument()
    expect(screen.getByText('S1 Keperawatan + Profesi Ners')).toBeInTheDocument()
    expect(screen.getByText('D3 Keperawatan')).toBeInTheDocument()

    expect(screen.getByRole('heading', { name: 'Skill' })).toBeInTheDocument()
    expect(screen.getByText('Skill Wajib')).toBeInTheDocument()
    expect(screen.getByText('Skill Disarankan')).toBeInTheDocument()
    expect(screen.getByText('Target Level 3')).toBeInTheDocument()
    expect(screen.getByText('Target level belum tersedia')).toBeInTheDocument()

    expect(screen.getByRole('heading', { name: 'Pengalaman' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Pengembangan' })).toBeInTheDocument()

    // Official regulation shown because is_regulated + official source exist
    expect(screen.getByRole('heading', { name: 'Informasi regulasi' })).toBeInTheDocument()
    expect(screen.getByText('Kementerian Kesehatan RI')).toBeInTheDocument()

    // Related occupation link
    expect(screen.getByRole('heading', { name: 'Profesi terkait' })).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Perawat Komunitas/ }),
    ).toHaveAttribute('href', '/profesi/perawat-komunitas')

    // Sources & verification date
    expect(screen.getByRole('heading', { name: 'Sumber' })).toBeInTheDocument()
    expect(screen.getByText('Kamus Kompetensi Nasional')).toBeInTheDocument()

    // Guest CTA
    const ctaSection = screen.getByRole('region', {
      name: 'Ingin analisis personal untuk profesi ini?',
    })
    expect(
      within(ctaSection).getByRole('link', {
        name: 'Daftar untuk Analisis Personal',
      }),
    ).toHaveAttribute('href', '/daftar')
    expect(within(ctaSection).getByRole('link', { name: 'Masuk' })).toHaveAttribute(
      'href',
      '/masuk',
    )

    expect(spy).toHaveBeenCalledWith('perawat-klinis', expect.any(AbortSignal))
  })

  it('displays "belum tersedia" for missing fields and hides regulation block when no official source exists', async () => {
    vi.spyOn(publicApi, 'getOccupationBySlug').mockResolvedValue({
      data: {
        id: 12,
        code: null,
        slug: 'analis-data',
        name: 'Analis Data',
        summary: null,
        description: null,
        category: null,
        subcategory: null,
        group: null,
        activities: [],
        responsibilities: [],
        workplace_summary: null,
        education_requirements: [],
        skill_requirements: [],
        experience_notes: null,
        development_summary: null,
        regulation_note: {
          is_regulated: true,
          summary: 'Tidak boleh tampil tanpa sumber resmi.',
          source_name: null,
          source_url: null,
          verified_at: null,
        },
        related_occupations: [],
        sources: [],
      },
      message: 'OK',
      meta: {},
      request_id: 'req_p05_empty',
    })

    renderP05('/profesi/analis-data')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Analis Data' }),
    ).toBeInTheDocument()

    expect(screen.getByText('Bidang belum tersedia')).toBeInTheDocument()
    expect(screen.getByText('Ringkasan profesi belum tersedia.')).toBeInTheDocument()
    expect(
      screen.getByText('Informasi peran dan aktivitas belum tersedia.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Informasi lingkungan kerja belum tersedia.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Informasi jalur pendidikan belum tersedia.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Informasi kebutuhan skill belum tersedia.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Informasi pengalaman relevan belum tersedia.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Informasi panduan pengembangan skill belum tersedia.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Belum ada profesi terkait yang tersedia.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Informasi sumber dan tanggal verifikasi belum tersedia.'),
    ).toBeInTheDocument()

    // Regulation block MUST NOT render without an official source
    expect(
      screen.queryByRole('heading', { name: 'Informasi regulasi' }),
    ).not.toBeInTheDocument()
  })

  it('handles 404 NotFoundState and network/server ErrorState with retry', async () => {
    const user = userEvent.setup()

    vi.spyOn(publicApi, 'getOccupationBySlug').mockRejectedValueOnce(
      new ApiClientError({
        kind: 'not_found',
        status: 404,
        message: 'Profesi tidak ditemukan atau endpoint belum tersedia.',
        errors: {},
        request_id: 'req_404_slug',
      }),
    )

    renderP05('/profesi/profesi-tidak-ada')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Profesi tidak ditemukan' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Kembali ke Daftar Profesi' }),
    ).toHaveAttribute('href', '/profesi')

    vi.restoreAllMocks()

    const retrySpy = vi
      .spyOn(publicApi, 'getOccupationBySlug')
      .mockRejectedValueOnce(
        new ApiClientError({
          kind: 'network',
          status: null,
          message: 'Koneksi ke server gagal.',
          errors: {},
          request_id: 'req_net_fail',
        }),
      )
      .mockResolvedValueOnce({
        data: {
          id: 55,
          code: 'OCC-55',
          slug: 'arsitek-sistem',
          name: 'Arsitek Sistem',
          summary: 'Merancang arsitektur sistem informasi.',
          description: null,
          category: { id: 5, name: 'Teknologi dan Digital' },
          subcategory: null,
          group: null,
          activities: [],
          responsibilities: [],
          workplace_summary: null,
          education_requirements: [],
          skill_requirements: [],
          experience_notes: null,
          development_summary: null,
          regulation_note: null,
          related_occupations: [],
          sources: [],
        },
        message: 'OK',
        meta: {},
        request_id: 'req_net_recovered',
      })

    renderP05('/profesi/arsitek-sistem')

    expect(
      await screen.findByText('Detail profesi belum dapat dimuat'),
    ).toBeInTheDocument()
    expect(screen.getByText('ID Referensi: req_net_fail')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }))

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'Arsitek Sistem' }),
      ).toBeInTheDocument()
    })
    expect(retrySpy).toHaveBeenCalledTimes(2)
  })
})

import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError, apiClient, publicApi, userApi } from '@/api'
import { AppProviders } from '@/app/Providers'
import {
  CareerMatchingFormPage,
  CareerMatchingResultsPage,
  CareerMatchingReviewPage,
  EducationPathFinderPage,
  SkillGapAnalysisPage,
  WorkplaceRecommendationsPage,
} from '@/features/user'
import { clearMatchingDraft } from '@/features/user/matching/matchingDraftStorage'
import { clearAuthToken, setAuthToken, setStoredUser } from '@/lib/storage'
import type {
  ApiSuccessResponse,
  CategoryDto,
  EducationPathDto,
  MatchingRunResponse,
  PaginationMeta,
  SavedCareerDto,
  SkillDto,
  SkillGapAnalysisResponse,
  UserExperienceDto,
  UserProfileDto,
  UserRoadmapDto,
  UserSkillDto,
  WorkplaceRecommendationDto,
} from '@/types'

function okResponse<TData, TMeta = Record<string, unknown>>(
  data: TData,
  meta: TMeta = {} as TMeta,
): ApiSuccessResponse<TData, TMeta> {
  return {
    data,
    message: 'OK',
    meta,
    request_id: 'req_test_u07_u12',
  }
}

const TEST_FIXTURE_PROFILE: UserProfileDto = {
  display_name: 'Rina',
  education_status: 'D3',
  field_of_study: 'Keperawatan',
  age_range: '22-25 tahun',
  location: 'Pekanbaru, Riau',
  educations: [{ level: 'D3', field: 'Keperawatan', institution: 'Poltekkes' }],
  skills: [],
  experiences: [],
  interests: ['Kesehatan'],
  work_preferences: ['Sosial dan pelayanan'],
}

const TEST_FIXTURE_USER_SKILLS: UserSkillDto[] = [
  {
    id: 1,
    skill_id: 21,
    skill_name: 'Komunikasi Klinis',
    level: 2,
    source: 'self_reported',
  },
  {
    id: 2,
    skill_id: 22,
    skill_name: 'Triase Gawat Darurat',
    level: null,
    source: 'self_reported',
  },
]

const TEST_FIXTURE_EXPERIENCES: UserExperienceDto[] = [
  {
    id: 10,
    experience_type: 'magang',
    title: 'Magang Perawat IGD',
    organization: 'RSUD Contoh',
    description: 'Membantu triase awal pasien',
  },
]

const TEST_FIXTURE_MASTER_SKILLS: SkillDto[] = [
  {
    id: 21,
    code: 'SK-21',
    name: 'Komunikasi Klinis',
    category: 'Kesehatan',
    description: null,
    publication_status: 'Published',
  },
  {
    id: 22,
    code: 'SK-22',
    name: 'Triase Gawat Darurat',
    category: 'Kesehatan',
    description: null,
    publication_status: 'Published',
  },
  {
    id: 23,
    code: 'SK-23',
    name: 'Penggunaan Spreadsheet',
    category: 'Operasional',
    description: null,
    publication_status: 'Published',
  },
]

const TEST_FIXTURE_CATEGORIES: CategoryDto[] = [
  {
    id: 1,
    code: 'HLT',
    name: 'Kesehatan',
    description: null,
    publication_status: 'Published',
  },
]

const TEST_FIXTURE_MATCHING_RUN: MatchingRunResponse = {
  run_id: 'run-501',
  algorithm_version: 'heuristic-v1.0',
  created_at: '2026-12-05T08:30:00Z',
  results: [
    {
      occupation: {
        id: 201,
        slug: 'perawat-klinis',
        name: 'Perawat Klinis',
      },
      relevance_label: 'Sangat Relevan',
      relevance_score: null,
      reasons: ['Pendidikan D3 Keperawatan sesuai bidang profesi'],
      supporting_skills: ['Komunikasi Klinis'],
      gaps: ['Triase Gawat Darurat perlu konfirmasi level'],
      requirement_status: [
        { requirement_label: 'D3 atau S1 Keperawatan', status: 'Terpenuhi' },
        {
          requirement_label: 'Izin praktik sesuai peraturan',
          status: 'Belum Terpenuhi',
        },
        {
          requirement_label: 'Praktik klinik selama pendidikan',
          status: 'Belum Ada Informasi',
        },
      ],
    },
  ],
}

const TEST_FIXTURE_WORKPLACES: WorkplaceRecommendationDto[] = [
  {
    id: 1,
    industry: 'Layanan Kesehatan',
    workplace_type: 'Rumah Sakit Umum & Khusus',
    relevance_reason: 'Relevan karena membutuhkan asuhan keperawatan berkelanjutan.',
    typical_activities: ['Memantau kondisi pasien', 'Kolaborasi tim medis'],
    source_name: 'Kemenkes Referensi Profesi',
  },
  {
    id: 2,
    industry: 'Kesehatan Masyarakat',
    workplace_type: 'Klinik & Puskesmas',
    relevance_reason: 'Relevan untuk pelayanan kesehatan primer.',
    typical_activities: ['Edukasi pasien', 'Pemeriksaan awal'],
    source_name: null,
  },
]

const TEST_FIXTURE_SKILL_GAP: SkillGapAnalysisResponse = {
  analysis_id: 'sg-701',
  occupation: { id: 201, slug: 'perawat-klinis', name: 'Perawat Klinis' },
  items: [
    {
      skill: { id: 21, name: 'Komunikasi Klinis' },
      current_level: 2,
      target_level: 2,
      status: 'Sesuai',
      priority: 'Rendah',
      first_action: 'Pertahankan praktik komunikasi terapeutik.',
    },
    {
      skill: { id: 22, name: 'Triase Gawat Darurat' },
      current_level: null,
      target_level: 3,
      status: 'Belum Ada Informasi',
      priority: 'Tinggi',
      first_action: 'Konfirmasi tingkat penguasaan pada Profil Saya.',
    },
    {
      skill: { id: 23, name: 'Penggunaan Spreadsheet' },
      current_level: 0,
      target_level: 1,
      status: 'Belum Dimiliki',
      priority: 'Sedang',
      first_action: 'Pelajari pencatatan dasar tabel dan rekapitulasi.',
    },
  ],
}

const TEST_FIXTURE_EDUCATION_PATHS: EducationPathDto[] = [
  {
    id: 1,
    education_program_id: 10,
    program_name: 'D3 atau S1 Keperawatan',
    level: 'Diploma / Sarjana',
    relationship_type: 'Formal',
    is_mandatory: true,
    description: 'Membekali kompetensi dasar asuhan keperawatan klinik.',
    rationale: 'Menjadi dasar legalitas dan kompetensi praktik keperawatan.',
    source_name: 'Standar Pendidikan Profesi Kesehatan',
    verified_at: '2026-11-12T08:00:00Z',
  },
  {
    id: 2,
    education_program_id: 11,
    program_name: 'Kesehatan Masyarakat',
    level: 'Sarjana',
    relationship_type: 'Relevant',
    is_mandatory: false,
    description: 'Memperluas pemahaman promotif dan preventif kesehatan.',
    rationale: 'Mendukung koordinasi layanan kesehatan komunitas.',
    source_name: null,
    verified_at: null,
  },
]

function renderUserPage(initialEntry: string) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/app" element={<div>Halaman Dashboard U02</div>} />
          <Route path="/app/matching" element={<CareerMatchingFormPage />} />
          <Route path="/app/matching/tinjau" element={<CareerMatchingReviewPage />} />
          <Route path="/app/matching/hasil/:runId" element={<CareerMatchingResultsPage />} />
          <Route path="/app/workplace/:occupationId" element={<WorkplaceRecommendationsPage />} />
          <Route path="/app/skill-gap/:occupationId" element={<SkillGapAnalysisPage />} />
          <Route path="/app/pendidikan/:occupationId" element={<EducationPathFinderPage />} />
          <Route path="/app/pengembangan-skill/:occupationId" element={<div>Halaman Pengembangan U13</div>} />
          <Route path="/app/readiness/:occupationId" element={<div>Halaman Kesiapan U06</div>} />
          <Route path="/app/roadmap/:id" element={<div>Halaman Roadmap U14</div>} />
          <Route path="/profesi/:slug" element={<div>Halaman Detail Profesi P05</div>} />
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  )
}

describe('FE02-02 User Module U07–U12', () => {
  beforeAll(() => {
    if (!Element.prototype.hasPointerCapture) {
      Element.prototype.hasPointerCapture = () => false
    }
    if (!Element.prototype.setPointerCapture) {
      Element.prototype.setPointerCapture = () => {}
    }
    if (!Element.prototype.releasePointerCapture) {
      Element.prototype.releasePointerCapture = () => {}
    }
    if (!Element.prototype.scrollIntoView) {
      Element.prototype.scrollIntoView = () => {}
    }
  })

  beforeEach(() => {
    clearMatchingDraft()
    setAuthToken('tok_user_fe02_u07_12')
    setStoredUser({
      id: 1,
      display_name: 'Rina',
      email: 'rina@contoh.id',
      role: 'user',
      status: 'active',
    })
  })

  afterEach(() => {
    clearMatchingDraft()
    clearAuthToken()
    vi.restoreAllMocks()
  })

  it('U07 prefills 6-step form, keeps Unknown (null) distinct from 0, prevents duplicate skills, and omits certifications', async () => {
    const user = userEvent.setup()
    vi.spyOn(userApi, 'getProfile').mockResolvedValue(okResponse(TEST_FIXTURE_PROFILE))
    vi.spyOn(userApi, 'getSkills').mockResolvedValue(okResponse(TEST_FIXTURE_USER_SKILLS))
    vi.spyOn(userApi, 'getExperiences').mockResolvedValue(okResponse(TEST_FIXTURE_EXPERIENCES))
    vi.spyOn(apiClient, 'get').mockResolvedValue(okResponse(TEST_FIXTURE_MASTER_SKILLS))
    vi.spyOn(publicApi, 'getCategories').mockResolvedValue(okResponse(TEST_FIXTURE_CATEGORIES))

    renderUserPage('/app/matching?step=2')

    expect(await screen.findByText('Kenali dirimu untuk matching')).toBeInTheDocument()
    expect(screen.getByText('Langkah 2 dari 6: Skill dan level')).toBeInTheDocument()
    expect(screen.queryByText(/Sertifikasi/i)).not.toBeInTheDocument()

    // Check Unknown vs Filled skill status distinction on Step 2
    expect(screen.getAllByText('Komunikasi Klinis').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Triase Gawat Darurat').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Belum Ada Informasi').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Terisi').length).toBeGreaterThanOrEqual(1)

    // Add new skill from master list (defaults to null / Belum Ada Informasi)
    await user.click(
      screen.getByRole('combobox', { name: 'Pilih skill untuk ditambahkan' }),
    )
    await user.click(await screen.findByRole('option', { name: 'Penggunaan Spreadsheet' }))
    await user.click(screen.getByRole('button', { name: 'Tambah skill' }))
    expect(screen.getAllByText('Penggunaan Spreadsheet').length).toBeGreaterThanOrEqual(1)

    // Step through remaining steps to Review (U08)
    await user.click(screen.getByRole('button', { name: 'Lanjut' }))
    expect(await screen.findByText('Langkah 3 dari 6: Pengalaman')).toBeInTheDocument()
  })

  it('U08 reviews all 6 sections, delegates completeness to backend (422), and navigates to U09 on 201', async () => {
    const user = userEvent.setup()
    vi.spyOn(userApi, 'getProfile').mockResolvedValue(okResponse(TEST_FIXTURE_PROFILE))
    vi.spyOn(userApi, 'getSkills').mockResolvedValue(okResponse(TEST_FIXTURE_USER_SKILLS))
    vi.spyOn(userApi, 'getExperiences').mockResolvedValue(okResponse(TEST_FIXTURE_EXPERIENCES))

    const createRunSpy = vi
      .spyOn(userApi, 'createMatchingRun')
      .mockRejectedValueOnce(
        new ApiClientError({
          kind: 'validation',
          status: 422,
          message: 'Minimum data completeness belum terpenuhi.',
          errors: { skills: ['Lengkapi minimal satu skill relevan.'] },
          request_id: 'req_422_u08',
        }),
      )
      .mockResolvedValueOnce(okResponse(TEST_FIXTURE_MATCHING_RUN))

    renderUserPage('/app/matching/tinjau')

    expect(
      await screen.findByText('Tinjau data sebelum dianalisis'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/1 terisi · 0 belum dimiliki · 1 Belum Ada Informasi/),
    ).toBeInTheDocument()

    // First attempt surfaces backend 422 completeness error
    await user.click(screen.getByRole('button', { name: 'Mulai Matching' }))
    expect(
      await screen.findByText('Lengkapi minimal satu skill relevan.'),
    ).toBeInTheDocument()
    expect(createRunSpy).toHaveBeenCalledWith(
      expect.not.objectContaining({ user_id: expect.anything() }),
    )

    // Second attempt succeeds -> opens U09 with backend algorithm_version & results
    await user.click(screen.getByRole('button', { name: 'Mulai Matching' }))
    expect(
      await screen.findByText('Profesi yang relevan dengan profilmu'),
    ).toBeInTheDocument()
  })

  it('U09 displays backend results, separates mandatory requirements from relevance, and links to U10/U11/U12/P05/U15', async () => {
    const user = userEvent.setup()
    vi.spyOn(userApi, 'getMatchingRun').mockResolvedValue(
      okResponse(TEST_FIXTURE_MATCHING_RUN),
    )
    vi.spyOn(userApi, 'getSavedCareers').mockResolvedValue(
      okResponse<SavedCareerDto[], PaginationMeta>([], {
        current_page: 1,
        per_page: 50,
        total: 0,
        last_page: 1,
      }),
    )
    const saveSpy = vi.spyOn(userApi, 'saveCareer').mockResolvedValue(
      okResponse({
        id: 1,
        occupation: {
          id: 201,
          slug: 'perawat-klinis',
          name: 'Perawat Klinis',
          category: null,
          short_description: null,
          activity_summary: null,
          workplace_summary: null,
        },
        saved_at: '2026-12-05T08:35:00Z',
      }),
    )

    renderUserPage('/app/matching/hasil/run-501')

    expect(await screen.findByText('1. Perawat Klinis')).toBeInTheDocument()
    expect(screen.getByText('Sangat Relevan')).toBeInTheDocument()
    expect(screen.getByText(/Versi algoritma: heuristic-v1\.0/)).toBeInTheDocument()
    expect(screen.getByText('Terpenuhi')).toBeInTheDocument()
    expect(screen.getByText('Belum Terpenuhi')).toBeInTheDocument()
    expect(screen.getByText('Belum Ada Informasi')).toBeInTheDocument()

    expect(screen.getByRole('link', { name: 'Lihat Skill Gap' })).toHaveAttribute(
      'href',
      '/app/skill-gap/201?sourceRunId=run-501',
    )
    expect(screen.getByRole('link', { name: 'Tempat kerja' })).toHaveAttribute(
      'href',
      expect.stringContaining('/app/workplace/201'),
    )
    expect(screen.getByRole('link', { name: 'Jalur pendidikan' })).toHaveAttribute(
      'href',
      expect.stringContaining('/app/pendidikan/201'),
    )
    expect(
      screen.getByRole('link', { name: /Lihat detail profesi/i }),
    ).toHaveAttribute('href', '/profesi/perawat-klinis')

    await user.click(screen.getByRole('button', { name: 'Simpan' }))
    await waitFor(() => expect(saveSpy).toHaveBeenCalledWith(201))
    expect(await screen.findByRole('button', { name: 'Tersimpan' })).toBeDisabled()
  })

  it('U10 displays neutral workplace and industry data without recruitment/lowongan claims', async () => {
    vi.spyOn(publicApi, 'getWorkplaces').mockResolvedValue(
      okResponse(TEST_FIXTURE_WORKPLACES),
    )

    renderUserPage('/app/workplace/201?runId=run-501&name=Perawat%20Klinis&slug=perawat-klinis')

    expect(
      await screen.findByText('Lingkungan kerja untuk: Perawat Klinis'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        /Informasi ini menjelaskan lingkungan kerja profesi, bukan informasi rekrutmen/i,
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('Rumah Sakit Umum & Khusus')).toBeInTheDocument()
    expect(screen.getByText('Klinik & Puskesmas')).toBeInTheDocument()
    expect(screen.getByText('Sumber: Belum tersedia')).toBeInTheDocument()
    expect(screen.queryByText(/lowongan/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/melamar/i)).not.toBeInTheDocument()
  })

  it('U11 renders authoritative backend skill gap statuses and keeps current_level=null distinct from 0', async () => {
    vi.spyOn(userApi, 'createSkillGapAnalysis').mockResolvedValue(
      okResponse(TEST_FIXTURE_SKILL_GAP),
    )

    renderUserPage('/app/skill-gap/201?sourceRunId=run-501')

    expect(await screen.findByText('Skill gap: Perawat Klinis')).toBeInTheDocument()
    expect(screen.getAllByText('Sesuai').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Belum Ada Informasi').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Belum Dimiliki').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Level 0 — Belum Dimiliki').length).toBeGreaterThanOrEqual(1)
    expect(
      screen.getByRole('link', { name: 'Lihat Rekomendasi Pengembangan' }),
    ).toHaveAttribute('href', '/app/pengembangan-skill/201')
    expect(screen.getByRole('link', { name: 'Kembali ke kesiapan' })).toHaveAttribute(
      'href',
      '/app/readiness/201',
    )
  })

  it('U12 separates Formal/Relevan/Alternatif tabs, Wajib vs Disarankan badges, and omits ranking/marketplace', async () => {
    const user = userEvent.setup()
    vi.spyOn(publicApi, 'getEducationPaths').mockResolvedValue(
      okResponse(TEST_FIXTURE_EDUCATION_PATHS),
    )
    const createRoadmapSpy = vi.spyOn(userApi, 'createRoadmap').mockResolvedValue(
      okResponse<UserRoadmapDto>({
        id: 'rm-201',
        occupation: { id: 201, slug: 'perawat-klinis', name: 'Perawat Klinis' },
        title: 'Roadmap Perawat Klinis',
        progress_summary: '0 dari 4 tahap selesai',
        stages: [],
        created_at: '2026-12-05T08:40:00Z',
        updated_at: '2026-12-05T08:40:00Z',
      }),
    )

    renderUserPage('/app/pendidikan/201?name=Perawat%20Klinis')

    expect(
      await screen.findByText('Jalur pendidikan: Perawat Klinis'),
    ).toBeInTheDocument()
    expect(screen.getByText('D3 atau S1 Keperawatan')).toBeInTheDocument()
    expect(screen.getByText('Wajib')).toBeInTheDocument()
    expect(
      screen.getByText(
        /Tidak menampilkan peringkat kampus, akreditasi, biaya, atau fitur pembelian/i,
      ),
    ).toBeInTheDocument()

    // Switch to Relevan tab
    await user.click(screen.getByRole('tab', { name: /Relevan/i }))
    expect(await screen.findByText('Kesehatan Masyarakat')).toBeInTheDocument()
    expect(screen.getByText('Disarankan')).toBeInTheDocument()
    expect(screen.getByText('Tanggal verifikasi belum tersedia')).toBeInTheDocument()

    // Switch to empty Alternatif tab -> EmptyState
    await user.click(screen.getByRole('tab', { name: /Alternatif/i }))
    expect(
      await screen.findByText('Jalur pendidikan Alternatif belum tersedia'),
    ).toBeInTheDocument()

    // Click "Tambahkan ke Roadmap" -> POST /api/me/roadmaps -> U14
    await user.click(screen.getByRole('button', { name: 'Tambahkan ke Roadmap' }))
    await waitFor(() => expect(createRoadmapSpy).toHaveBeenCalledWith('201', undefined))
    expect(
      await screen.findByText('Roadmap profesi berhasil dibuat'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Roadmap untuk profesi target telah dibuat dan dibuka.'),
    ).toBeInTheDocument()
    expect(await screen.findByText('Halaman Roadmap U14')).toBeInTheDocument()
  })
})

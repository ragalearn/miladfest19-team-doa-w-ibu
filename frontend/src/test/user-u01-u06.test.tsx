import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError, publicApi, userApi } from '@/api'
import { AppProviders } from '@/app/Providers'
import {
  CareerGoalReadinessPage,
  ExplorationResultsPage,
  HierarchicalCareerFilterPage,
  InitialOnboardingPage,
  UserDashboardPage,
  WorkActivityPreferencesPage,
} from '@/features/user'
import { clearExplorationDraft } from '@/features/user/exploration/explorationDraftStorage'
import { clearAuthToken, setAuthToken, setStoredUser } from '@/lib/storage'
import type {
  ApiSuccessResponse,
  CategoryDto,
  ExplorationSessionResponse,
  OccupationGroupDto,
  PaginationMeta,
  ReadinessAnalysisResponse,
  SavedCareerDto,
  SubcategoryDto,
  UserProfileDto,
} from '@/types'

function okResponse<TData, TMeta = Record<string, unknown>>(
  data: TData,
  meta: TMeta = {} as TMeta,
): ApiSuccessResponse<TData, TMeta> {
  return {
    data,
    message: 'OK',
    meta,
    request_id: 'req_test_fe02',
  }
}

const TEST_FIXTURE_PROFILE: UserProfileDto = {
  display_name: 'Rina',
  education_status: 'D3',
  field_of_study: 'Keperawatan',
  age_range: '22-25 tahun',
  location: 'Pekanbaru, Riau',
  educations: [{ level: 'D3', field: 'Keperawatan' }],
  skills: [{ skill_id: 1, skill_name: 'Komunikasi Klinis', level: 2, source: 'self_reported' }],
  experiences: [],
  interests: ['Kesehatan'],
  work_preferences: ['Sosial dan pelayanan'],
}

const TEST_FIXTURE_CATEGORIES: CategoryDto[] = [
  { id: 10, code: 'HLT', name: 'Kesehatan', description: 'Bidang kesehatan', publication_status: 'Published' },
  { id: 11, code: 'TEC', name: 'Teknologi', description: 'Bidang teknologi', publication_status: 'Published' },
  { id: 12, code: 'DRF', name: 'Draft Kategori', description: 'Tidak boleh tampil', publication_status: 'Draft' },
]

const TEST_FIXTURE_SUBCATEGORIES: SubcategoryDto[] = [
  { id: 101, parent_id: 10, code: 'NRS', name: 'Keperawatan', description: null, publication_status: 'Published' },
]

const TEST_FIXTURE_GROUPS: OccupationGroupDto[] = [
  { id: 1001, subcategory_id: 101, code: 'CLN', name: 'Perawat Klinis', description: null, publication_status: 'Published' },
]

const TEST_FIXTURE_EXPLORATION_SESSION: ExplorationSessionResponse = {
  session_id: 'sess-501',
  created_at: '2026-12-05T08:00:00Z',
  filter_summary: {
    activity_preferences: ['Sosial dan pelayanan'],
    category_name: 'Kesehatan',
  },
  results: [
    {
      id: 201,
      slug: 'perawat-klinis',
      name: 'Perawat Klinis',
      category: { id: 10, name: 'Kesehatan' },
      short_description: 'Memberi asuhan langsung kepada pasien di fasilitas kesehatan.',
      activity_summary: 'Memeriksa dan memantau pasien',
      workplace_summary: 'Rumah sakit, klinik',
      publication_status: 'Published',
    },
    {
      id: 202,
      slug: 'draft-profesi',
      name: 'Profesi Draft Internal',
      category: { id: 10, name: 'Kesehatan' },
      short_description: 'Seharusnya tidak tampil.',
      activity_summary: null,
      workplace_summary: null,
      publication_status: 'Draft',
    },
  ],
}

const TEST_FIXTURE_READINESS: ReadinessAnalysisResponse = {
  readiness_id: 'rd-901',
  occupation: { id: 201, slug: 'perawat-klinis', name: 'Perawat Klinis' },
  summary: 'Sebagian dasar sudah sesuai, namun beberapa persyaratan wajib perlu dilengkapi.',
  supporting_education: ['D3 Keperawatan sesuai bidang dasar'],
  supporting_skills: ['Komunikasi Klinis (Level Menengah)'],
  supporting_experience: [],
  gaps: [
    {
      skill: { id: 301, name: 'Triase Gawat Darurat' },
      current_level: null,
      target_level: 3,
      status: 'Belum Ada Informasi',
      priority: 'Tinggi',
      first_action: 'Konfirmasi tingkat penguasaan pada Profil Saya.',
    },
    {
      skill: { id: 302, name: 'Dokumentasi Rekam Medis' },
      current_level: 0,
      target_level: 2,
      status: 'Belum Dimiliki',
      priority: 'Sedang',
      first_action: 'Pelajari format dasar dokumentasi klinis.',
    },
  ],
  requirement_status: [
    { requirement_label: 'D3 atau S1 Keperawatan', status: 'Terpenuhi' },
    { requirement_label: 'Izin praktik sesuai peraturan', status: 'Belum Terpenuhi' },
    { requirement_label: 'Praktik klinik selama pendidikan', status: 'Belum Ada Informasi' },
  ],
  unknown_confirmations: ['Triase Gawat Darurat'],
}

function renderUserPage(initialEntry: string) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/app/onboarding" element={<InitialOnboardingPage />} />
          <Route path="/app" element={<UserDashboardPage />} />
          <Route path="/app/eksplorasi/preferensi" element={<WorkActivityPreferencesPage />} />
          <Route path="/app/eksplorasi/filter" element={<HierarchicalCareerFilterPage />} />
          <Route path="/app/eksplorasi/hasil" element={<ExplorationResultsPage />} />
          <Route path="/app/readiness/:occupationId" element={<CareerGoalReadinessPage />} />
          <Route path="/app/skill-gap/:occupationId" element={<div>Halaman Skill Gap U11</div>} />
          <Route path="/app/pendidikan/:occupationId" element={<div>Halaman Pendidikan U12</div>} />
          <Route path="/app/pengembangan-skill/:occupationId" element={<div>Halaman Pengembangan U13</div>} />
          <Route path="/app/profil" element={<div>Halaman Profil U17</div>} />
          <Route path="/app/matching" element={<div>Halaman Matching U07</div>} />
          <Route path="/app/tersimpan" element={<div>Halaman Tersimpan U15</div>} />
          <Route path="/app/riwayat" element={<div>Halaman Riwayat U16</div>} />
          <Route path="/profesi/:slug" element={<div>Halaman Detail Profesi P05</div>} />
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  )
}

describe('FE02-01 User Module U01–U06', () => {
  beforeAll(() => {
    // Radix Select calls pointer capture & scrollIntoView APIs missing in jsdom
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
    clearExplorationDraft()
    setAuthToken('tok_user_fe02')
    setStoredUser({
      id: 1,
      display_name: 'Rina',
      email: 'rina@contoh.id',
      role: 'user',
      status: 'active',
    })
  })

  afterEach(() => {
    clearExplorationDraft()
    clearAuthToken()
    vi.restoreAllMocks()
  })

  it('U01 validates required fields, keeps optional fields skippable, and saves onboarding profile', async () => {
    const user = userEvent.setup()
    vi.spyOn(userApi, 'getProfile').mockResolvedValue(
      okResponse({
        ...TEST_FIXTURE_PROFILE,
        display_name: 'Rina',
        education_status: null,
        field_of_study: null,
        age_range: null,
        location: null,
      }),
    )
    const updateSpy = vi
      .spyOn(userApi, 'updateProfile')
      .mockResolvedValue(okResponse(TEST_FIXTURE_PROFILE))

    renderUserPage('/app/onboarding')

    expect(
      await screen.findByText('Ceritakan sedikit tentang dirimu'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Kami tidak meminta NIK atau data sensitif lainnya.'),
    ).toBeInTheDocument()

    // Submit empty required fields triggers both summary and inline field validation
    await user.click(screen.getByRole('button', { name: 'Simpan dan Lanjut' }))
    const eduErrors = await screen.findAllByText(
      'Pilih pendidikan terakhir atau status saat ini.',
    )
    expect(eduErrors.length).toBeGreaterThanOrEqual(1)
    expect(updateSpy).not.toHaveBeenCalled()

    // Fill only the 3 core fields, leaving Opsional empty
    await user.click(
      screen.getByRole('combobox', { name: /Pendidikan terakhir atau status/i }),
    )
    await user.click(await screen.findByRole('option', { name: 'D3' }))
    await user.type(screen.getByLabelText(/Jurusan atau bidang/i), 'Keperawatan')
    await user.click(screen.getByRole('button', { name: 'Simpan dan Lanjut' }))

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          display_name: 'Rina',
          education_status: 'D3',
          field_of_study: 'Keperawatan',
          age_range: null,
          location: null,
        }),
      )
    })
  })

  it('U02 displays greeting, both main CareerPath doors, profile completeness without zeroing nulls, and shortcuts', async () => {
    vi.spyOn(userApi, 'getProfile').mockResolvedValue(okResponse(TEST_FIXTURE_PROFILE))
    vi.spyOn(userApi, 'getRoadmaps').mockResolvedValue(okResponse([]))
    vi.spyOn(userApi, 'getSavedCareers').mockResolvedValue(
      okResponse<SavedCareerDto[], PaginationMeta>([], {
        current_page: 1,
        per_page: 5,
        total: 0,
        last_page: 1,
      }),
    )
    vi.spyOn(userApi, 'getAnalysisHistory').mockResolvedValue(
      okResponse([], {
        current_page: 1,
        per_page: 5,
        total: 0,
        last_page: 1,
      }),
    )

    renderUserPage('/app')

    expect(await screen.findByText('Halo, Rina')).toBeInTheDocument()
    expect(screen.getByText('Kamu Mau Jadi Apa?')).toBeInTheDocument()
    expect(screen.getByText('Kamu Bisa Jadi Apa?')).toBeInTheDocument()
    expect(screen.getByText('Profil kamu terisi 4 dari 5 bagian')).toBeInTheDocument()
    expect(
      screen.getByText(/tidak dianggap lengkap maupun nol/i),
    ).toBeInTheDocument()
    expect(screen.getByText('Belum ada roadmap.')).toBeInTheDocument()
    expect(screen.getByText('Belum ada profesi tersimpan.')).toBeInTheDocument()
    expect(screen.getByText('Belum ada analisis.')).toBeInTheDocument()
  })

  it('U02 avoids claiming completeness when profile data is unavailable (404) or skills only have null levels', async () => {
    vi.spyOn(userApi, 'getProfile').mockResolvedValue(
      okResponse({
        ...TEST_FIXTURE_PROFILE,
        skills: [{ skill_id: 1, skill_name: 'SQL', level: null, source: 'self_reported' }],
      }),
    )
    vi.spyOn(userApi, 'getRoadmaps').mockResolvedValue(okResponse([]))
    vi.spyOn(userApi, 'getSavedCareers').mockResolvedValue(
      okResponse<SavedCareerDto[], PaginationMeta>([], {
        current_page: 1,
        per_page: 5,
        total: 0,
        last_page: 1,
      }),
    )
    vi.spyOn(userApi, 'getAnalysisHistory').mockResolvedValue(
      okResponse([], {
        current_page: 1,
        per_page: 5,
        total: 0,
        last_page: 1,
      }),
    )

    const { unmount } = renderUserPage('/app')
    // Null skill level must not be counted as a completed skill section (drops from 4 to 3)
    expect(await screen.findByText('Profil kamu terisi 3 dari 5 bagian')).toBeInTheDocument()
    unmount()

    vi.spyOn(userApi, 'getProfile').mockRejectedValue(
      new ApiClientError({
        kind: 'not_found',
        status: 404,
        message: 'Belum ada profil.',
        errors: {},
        request_id: 'req_404_u02',
      }),
    )
    renderUserPage('/app')
    expect(
      await screen.findByText('Kelengkapan profil belum tersedia'),
    ).toBeInTheDocument()
    expect(screen.queryByText(/0 dari 5 bagian/)).not.toBeInTheDocument()
  })

  it('U03 enforces mutual exclusion between "Belum tahu" and the other 7 work activity options', async () => {
    const user = userEvent.setup()
    vi.spyOn(userApi, 'getProfile').mockResolvedValue(
      okResponse({ ...TEST_FIXTURE_PROFILE, work_preferences: [] }),
    )

    renderUserPage('/app/eksplorasi/preferensi')

    expect(
      await screen.findByText('Aktivitas apa yang kamu sukai?'),
    ).toBeInTheDocument()

    const analitisCheckbox = screen.getByRole('checkbox', {
      name: /Analitis dan berpikir/i,
    })
    const kreatifCheckbox = screen.getByRole('checkbox', {
      name: /Kreatif dan desain/i,
    })
    const belumTahuCheckbox = screen.getByRole('checkbox', {
      name: /Belum tahu/i,
    })

    await user.click(analitisCheckbox)
    await user.click(kreatifCheckbox)
    expect(analitisCheckbox).toHaveAttribute('data-state', 'checked')
    expect(kreatifCheckbox).toHaveAttribute('data-state', 'checked')

    // Selecting "Belum tahu" clears all other selections
    await user.click(belumTahuCheckbox)
    expect(belumTahuCheckbox).toHaveAttribute('data-state', 'checked')
    expect(analitisCheckbox).toHaveAttribute('data-state', 'unchecked')
    expect(kreatifCheckbox).toHaveAttribute('data-state', 'unchecked')

    // Selecting another option unchecks "Belum tahu"
    await user.click(analitisCheckbox)
    expect(analitisCheckbox).toHaveAttribute('data-state', 'checked')
    expect(belumTahuCheckbox).toHaveAttribute('data-state', 'unchecked')

    // Continuing navigates to U04
    await user.click(screen.getByRole('button', { name: 'Lanjut' }))
    expect(
      await screen.findByText('Pilih bidang yang ingin kamu jelajahi'),
    ).toBeInTheDocument()
  })

  it('U04 filters out Draft categories, resets children on parent change, and launches U05 for Belum tahu', async () => {
    const user = userEvent.setup()
    vi.spyOn(publicApi, 'getCategories').mockResolvedValue(
      okResponse(TEST_FIXTURE_CATEGORIES),
    )
    const subcatSpy = vi
      .spyOn(publicApi, 'getSubcategories')
      .mockResolvedValue(okResponse(TEST_FIXTURE_SUBCATEGORIES))
    vi.spyOn(publicApi, 'getOccupationGroups').mockResolvedValue(
      okResponse(TEST_FIXTURE_GROUPS),
    )
    const sessionSpy = vi
      .spyOn(userApi, 'createExplorationSession')
      .mockResolvedValue(okResponse(TEST_FIXTURE_EXPLORATION_SESSION))

    renderUserPage('/app/eksplorasi/filter')

    expect(
      await screen.findByText('Pilih bidang yang ingin kamu jelajahi'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('combobox', { name: 'Kategori' }))
    expect(screen.getByRole('option', { name: 'Kesehatan' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Draft Kategori' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('option', { name: 'Kesehatan' }))
    await waitFor(() => {
      expect(subcatSpy).toHaveBeenCalledWith(10, expect.anything())
    })

    // Switch parent category resets child selections cleanly
    await user.click(screen.getByRole('combobox', { name: 'Kategori' }))
    await user.click(await screen.findByRole('option', { name: 'Teknologi' }))
    await waitFor(() => {
      expect(subcatSpy).toHaveBeenCalledWith(11, expect.anything())
    })

    // Shortcut "Belum tahu, bantu saya menjelajah" still produces results in U05
    await user.click(
      screen.getByRole('button', { name: 'Belum tahu, bantu saya menjelajah' }),
    )
    await waitFor(() => {
      expect(sessionSpy).toHaveBeenCalledWith(
        expect.objectContaining({ undecided: true, explore_all: false }),
      )
    })

    expect(
      await screen.findByText('Profesi yang bisa kamu jelajahi'),
    ).toBeInTheDocument()
  })

  it('U04 handles unapproved Proposed groups endpoint (404) without blocking Lihat Hasil', async () => {
    const user = userEvent.setup()
    vi.spyOn(publicApi, 'getCategories').mockResolvedValue(
      okResponse(TEST_FIXTURE_CATEGORIES),
    )
    vi.spyOn(publicApi, 'getSubcategories').mockResolvedValue(
      okResponse(TEST_FIXTURE_SUBCATEGORIES),
    )
    vi.spyOn(publicApi, 'getOccupationGroups').mockRejectedValue(
      new ApiClientError({
        kind: 'not_found',
        status: 404,
        message: 'Endpoint belum aktif.',
        errors: {},
        request_id: 'req_404_grp',
      }),
    )
    const sessionSpy = vi
      .spyOn(userApi, 'createExplorationSession')
      .mockResolvedValue(okResponse(TEST_FIXTURE_EXPLORATION_SESSION))

    renderUserPage('/app/eksplorasi/filter')

    await user.click(await screen.findByRole('combobox', { name: 'Kategori' }))
    await user.click(await screen.findByRole('option', { name: 'Kesehatan' }))
    await user.click(await screen.findByRole('combobox', { name: 'Subkategori' }))
    await user.click(await screen.findByRole('option', { name: 'Keperawatan' }))

    expect(
      await screen.findByText('Filter grup profesi belum aktif di backend'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Lihat Hasil' }))
    await waitFor(() => {
      expect(sessionSpy).toHaveBeenCalledWith(
        expect.objectContaining({ category_id: 10, subcategory_id: 101, group_id: null }),
      )
    })
  })

  it('U05 uses exploration session snapshot (not public catalog) and handles 409/200 duplicate save gracefully', async () => {
    const user = userEvent.setup()
    const publicOccSpy = vi.spyOn(publicApi, 'getOccupations')
    const sessionResultsSpy = vi
      .spyOn(userApi, 'getExplorationResults')
      .mockResolvedValue(okResponse(TEST_FIXTURE_EXPLORATION_SESSION))
    vi.spyOn(userApi, 'getSavedCareers').mockResolvedValue(
      okResponse<SavedCareerDto[], PaginationMeta>([], {
        current_page: 1,
        per_page: 50,
        total: 0,
        last_page: 1,
      }),
    )
    const saveSpy = vi.spyOn(userApi, 'saveCareer').mockRejectedValue(
      new ApiClientError({
        kind: 'conflict',
        status: 409,
        message: 'Sudah tersimpan.',
        errors: {},
        request_id: 'req_409_save',
      }),
    )

    renderUserPage('/app/eksplorasi/hasil?sessionId=sess-501')

    expect(await screen.findByText('Perawat Klinis')).toBeInTheDocument()
    expect(sessionResultsSpy).toHaveBeenCalledWith('sess-501', expect.anything())
    expect(publicOccSpy).not.toHaveBeenCalled()
    expect(screen.queryByText('Profesi Draft Internal')).not.toBeInTheDocument()
    expect(
      screen.getByText(/Daftar ini tidak memberi skor kecocokan/i),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Simpan' }))
    await waitFor(() => {
      expect(saveSpy).toHaveBeenCalledWith(201)
    })
    expect(await screen.findByRole('button', { name: 'Tersimpan' })).toBeDisabled()
  })

  it('U06 supports all DOC-02 navigation targets (U11-U15, P05), distinguishes Unknown from 0, and blocks snapshotId before API-OD-11', async () => {
    const user = userEvent.setup()
    vi.spyOn(userApi, 'createReadinessAnalysis').mockResolvedValue(
      okResponse(TEST_FIXTURE_READINESS),
    )
    vi.spyOn(userApi, 'getSavedCareers').mockResolvedValue(
      okResponse<SavedCareerDto[], PaginationMeta>([], {
        current_page: 1,
        per_page: 50,
        total: 0,
        last_page: 1,
      }),
    )
    vi.spyOn(userApi, 'getRoadmaps').mockResolvedValue(
      okResponse([
        {
          id: 'rm-77',
          occupation: { id: 201, slug: 'perawat-klinis', name: 'Perawat Klinis' },
          title: 'Roadmap Perawat Klinis',
          progress_summary: '1 dari 4 tahap selesai',
          stages: [],
          created_at: '2026-12-05T08:00:00Z',
          updated_at: '2026-12-05T08:00:00Z',
        },
      ]),
    )
    const snapshotSpy = vi.spyOn(userApi, 'getAnalysisSnapshot')

    const { unmount } = renderUserPage('/app/readiness/201')

    expect(
      await screen.findByText('Kesiapan untuk: Perawat Klinis'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Persyaratan wajib (dinilai terpisah dari skor)'),
    ).toBeInTheDocument()
    expect(screen.getByText('Terpenuhi')).toBeInTheDocument()
    expect(screen.getByText('Belum Terpenuhi')).toBeInTheDocument()
    // Unknown ("Belum Ada Informasi") remains distinct from explicit level 0 ("Belum Dimiliki")
    expect(screen.getAllByText('Belum Ada Informasi').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Belum Dimiliki')).toBeInTheDocument()
    expect(screen.getByText(/Saat ini: Belum Ada Informasi →/)).toBeInTheDocument()
    expect(screen.getByText(/Saat ini: Level 0 — Belum Dimiliki →/)).toBeInTheDocument()
    expect(screen.getByText(/Belum ada informasi untuk:/i)).toBeInTheDocument()

    // DOC-02 U06 navigations: U11, U12, U13, P05, U14 (Roadmap), U15 (Simpan profesi)
    expect(screen.getByRole('link', { name: 'Lihat Skill Gap' })).toHaveAttribute(
      'href',
      '/app/skill-gap/201',
    )
    expect(
      screen.getByRole('link', { name: 'Lihat Jalur Pendidikan' }),
    ).toHaveAttribute('href', '/app/pendidikan/201')
    expect(
      screen.getByRole('link', { name: 'Lihat Pengembangan Skill' }),
    ).toHaveAttribute('href', '/app/pengembangan-skill/201')
    expect(
      screen.getByRole('link', { name: /Lihat Detail Profesi/i }),
    ).toHaveAttribute('href', '/profesi/perawat-klinis')
    expect(screen.getByRole('button', { name: 'Simpan profesi' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Lihat Roadmap' })).toBeInTheDocument()

    unmount()

    // snapshotId query must NOT invoke PROPOSED snapshot detail endpoint before API-OD-11 approval
    renderUserPage('/app/readiness/201?snapshotId=snap-99')
    expect(
      await screen.findByText(
        'Snapshot historis menunggu persetujuan kontrak API-OD-11',
      ),
    ).toBeInTheDocument()
    expect(snapshotSpy).not.toHaveBeenCalled()

    // Clicking "Evaluasi Kesiapan Terbaru" runs normal readiness via occupationId
    await user.click(screen.getByRole('button', { name: 'Evaluasi Kesiapan Terbaru' }))
    expect(
      await screen.findByText('Kesiapan untuk: Perawat Klinis'),
    ).toBeInTheDocument()
  })

  it('U06 shows ErrorState when readiness backend request fails', async () => {
    vi.spyOn(userApi, 'createReadinessAnalysis').mockRejectedValue(
      new ApiClientError({
        kind: 'server',
        status: 500,
        message: 'Layanan analisis sedang sibuk.',
        errors: {},
        request_id: 'req_err_u06',
      }),
    )

    renderUserPage('/app/readiness/201')
    expect(
      await screen.findByText('Analisis kesiapan belum dapat dimuat'),
    ).toBeInTheDocument()
    expect(screen.getByText(/req_err_u06/)).toBeInTheDocument()
  })
})

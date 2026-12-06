import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient, publicApi, userApi } from '@/api'
import { AppProviders } from '@/app/Providers'
import {
  AiAssistantPage,
  AnalysisHistoryPage,
  MyProfilePage,
  PersonalizedRoadmapPage,
  SavedCareersPage,
  SkillDevelopmentPage,
} from '@/features/user'
import { clearAuthToken, setAuthToken, setStoredUser } from '@/lib/storage'
import type {
  AiConversationDto,
  AiMessageDto,
  AnalysisSnapshotDto,
  ApiSuccessResponse,
  CategoryDto,
  PaginationMeta,
  SavedCareerDto,
  SkillDevelopmentGuideDto,
  SkillDto,
  SkillGapItemDto,
  UserExperienceDto,
  UserProfileDto,
  UserRoadmapDto,
  UserSkillDto,
} from '@/types'

function okResponse<TData, TMeta = Record<string, unknown>>(
  data: TData,
  meta: TMeta = {} as TMeta,
): ApiSuccessResponse<TData, TMeta> {
  return {
    data,
    message: 'OK',
    meta,
    request_id: 'req_test_u13_u18',
  }
}

const TEST_FIXTURE_GUIDES: SkillDevelopmentGuideDto[] = [
  {
    id: 1,
    skill_id: 21,
    skill_name: 'Komunikasi Klinis',
    target_level: 3,
    priority: 'Tinggi',
    rationale: 'Mendukung koordinasi antar tenaga kesehatan.',
    learning_objective: 'Mampu menyampaikan laporan kondisi pasien secara ringkas.',
    suggested_activity: 'Simulasi serah terima pasien terstruktur.',
    practice_task: 'Catat 3 studi kasus komunikasi situasi darurat.',
    resources: [
      {
        id: 11,
        title: 'Panduan Referensi Terbuka Kemenkes',
        resource_type: 'Artikel',
        provider: 'Portal Kesehatan',
        url: 'https://example.org/panduan-komunikasi',
        source_name: 'Referensi Internal',
        verified_at: '2026-11-15T09:00:00Z',
      },
    ],
  },
  {
    id: 2,
    skill_id: 22,
    skill_name: 'Triase Gawat Darurat',
    target_level: 2,
    priority: 'Sedang',
    rationale: 'Dasar penilaian prioritas penanganan awal.',
    learning_objective: 'Memahami alur penentuan kategori triase.',
    suggested_activity: 'Latihan studi skenario kasus.',
    practice_task: null,
    resources: [],
  },
]

const TEST_FIXTURE_ROADMAP: UserRoadmapDto = {
  id: 'rm-301',
  occupation: { id: 201, slug: 'perawat-klinis', name: 'Perawat Klinis' },
  title: 'Roadmap Perawat Klinis',
  progress_summary: '1 dari 2 tahap selesai',
  stages: [
    {
      id: 'st-1',
      sequence: 1,
      title: 'Fondasi Komunikasi Klinis',
      objective: 'Memperkuat dokumentasi dan komunikasi tim.',
      related_skills: [{ id: 21, name: 'Komunikasi Klinis' }],
      practice_activities: ['Latihan SBAR harian'],
      education_note: 'Selaras dengan modul D3 Keperawatan.',
      resources: [
        {
          id: 11,
          title: 'Referensi SBAR',
          resource_type: 'Panduan',
          provider: 'Portal Edukasi',
          url: 'https://example.org/sbar',
          source_name: 'Sumber Kurasi',
          verified_at: '2026-11-10T08:00:00Z',
        },
      ],
      status: 'Selesai',
      estimated_duration_note: 'Estimasi fleksibel 2 minggu',
    },
    {
      id: 'st-2',
      sequence: 2,
      title: 'Praktik Triase Awal',
      objective: 'Mengenali prioritas kasus gawat darurat.',
      related_skills: [{ id: 22, name: 'Triase Gawat Darurat' }],
      practice_activities: ['Review 5 studi skenario triase'],
      education_note: null,
      resources: [],
      status: 'Belum Dimulai',
      estimated_duration_note: null,
    },
  ],
  created_at: '2026-12-01T08:00:00Z',
  updated_at: '2026-12-01T08:00:00Z',
}

const TEST_FIXTURE_SAVED_CAREERS: SavedCareerDto[] = [
  {
    id: 'sv-1',
    occupation: {
      id: 201,
      slug: 'perawat-klinis',
      name: 'Perawat Klinis',
      category: { id: 1, name: 'Kesehatan' },
      short_description: 'Memberikan asuhan keperawatan di fasilitas pelayanan.',
      activity_summary: null,
      workplace_summary: null,
      publication_status: 'Published',
    },
    saved_at: '2026-11-29T10:00:00Z',
  },
]

const TEST_FIXTURE_HISTORY: AnalysisSnapshotDto[] = [
  {
    id: 'hist-1',
    type: 'matching',
    created_at: '2026-11-28T09:00:00Z',
    input_summary: 'Pendidikan D3 Keperawatan, minat Kesehatan',
    algorithm_version: 'matching-v1',
    target_route_id: '501',
  },
  {
    id: 'hist-2',
    type: 'eksplorasi',
    created_at: '2026-11-27T09:00:00Z',
    input_summary: 'Aktivitas sosial dan pelayanan',
    algorithm_version: null,
    target_route_id: null,
  },
]

const TEST_FIXTURE_PROFILE: UserProfileDto = {
  display_name: 'Rina',
  education_status: 'D3',
  field_of_study: 'Keperawatan',
  age_range: '22-25 tahun',
  location: 'Pekanbaru',
  educations: [],
  skills: [],
  experiences: [],
  interests: ['Kesehatan'],
  work_preferences: ['Pelayanan dan interaksi langsung'],
}

const TEST_FIXTURE_SKILLS: UserSkillDto[] = [
  {
    id: 1,
    skill_id: 21,
    skill_name: 'Komunikasi Klinis',
    level: null,
    source: 'self_reported',
  },
  {
    id: 2,
    skill_id: 22,
    skill_name: 'Triase Gawat Darurat',
    level: 0,
    source: 'assessed',
  },
]

const TEST_FIXTURE_EXPERIENCES: UserExperienceDto[] = [
  {
    id: 10,
    experience_type: 'magang',
    title: 'Magang Perawat IGD',
    organization: 'RSUD Contoh',
    description: 'Membantu observasi triase awal',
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
    name: 'Dokumentasi Keperawatan',
    category: 'Kesehatan',
    description: null,
    publication_status: 'Published',
  },
]

const TEST_FIXTURE_CATEGORIES: CategoryDto[] = [
  {
    id: 1,
    code: 'CAT-01',
    name: 'Kesehatan',
    slug: 'kesehatan',
    description: null,
    publication_status: 'Published',
  },
]

const TEST_FIXTURE_AI_CONV: AiConversationDto = {
  conversation_id: 'conv-1',
  title: 'Tanya Karier',
  context_type: null,
  context_id: null,
  messages: [],
  created_at: '2026-12-05T09:00:00Z',
}

function renderUserPage(
  initialEntry:
    | string
    | { pathname: string; state?: Record<string, unknown> },
) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AppProviders>
        <Routes>
          <Route
            path="/app/pengembangan-skill/:occupationId"
            element={<SkillDevelopmentPage />}
          />
          <Route path="/app/roadmap/:id" element={<PersonalizedRoadmapPage />} />
          <Route path="/app/tersimpan" element={<SavedCareersPage />} />
          <Route path="/app/riwayat" element={<AnalysisHistoryPage />} />
          <Route path="/app/profil" element={<MyProfilePage />} />
          <Route path="/app/asisten" element={<AiAssistantPage />} />
          <Route path="/app" element={<div>Ringkasan U02</div>} />
          <Route path="/app/matching/hasil/:runId" element={<div>Hasil Matching U09</div>} />
          <Route path="/app/skill-gap/:occupationId" element={<div>Skill Gap U11</div>} />
          <Route path="/app/readiness/:occupationId" element={<div>Kesiapan U06</div>} />
          <Route path="/profesi/:slug" element={<div>Detail Profesi P05</div>} />
          <Route path="/jelajahi" element={<div>Jelajahi Bidang P02</div>} />
        </Routes>
      </AppProviders>
    </MemoryRouter>,
  )
}

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  }
})

beforeEach(() => {
  setAuthToken('test-token-u13-u18')
  setStoredUser({
    id: 99,
    display_name: 'Rina',
    email: 'rina@example.com',
    role: 'user',
    status: 'active',
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  clearAuthToken()
})

describe('FE02-03 User Module U13–U18', () => {
  it('U13 loads informative guides without auto-computing gap statuses, respects passed U11 groups, and opens U14 roadmap', async () => {
    const user = userEvent.setup()
    vi.spyOn(publicApi, 'getSkillDevelopmentGuides').mockResolvedValue(
      okResponse(TEST_FIXTURE_GUIDES),
    )
    const createRoadmapSpy = vi.spyOn(userApi, 'createRoadmap').mockResolvedValue(
      okResponse(TEST_FIXTURE_ROADMAP),
    )

    // Direct load without personal U11 data -> must NOT fabricate Perlu Ditingkatkan/Belum Dimiliki buckets
    const directRender = renderUserPage('/app/pengembangan-skill/201?name=Perawat%20Klinis')
    expect(
      await screen.findByText('Pengembangan skill: Perawat Klinis'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Status personal belum termuat otomatis pada tautan langsung/i),
    ).toBeInTheDocument()
    expect(screen.getByText('Komunikasi Klinis')).toBeInTheDocument()
    expect(
      screen.getByText(/Tidak ada rekomendasi sertifikat generik, harga, atau fitur pembelian/i),
    ).toBeInTheDocument()
    directRender.unmount()

    // Authoritative gap state passed from U11 -> groups cards cleanly
    const skillGapState: SkillGapItemDto[] = [
      {
        skill: { id: 21, name: 'Komunikasi Klinis' },
        current_level: 1,
        target_level: 3,
        status: 'Perlu Ditingkatkan',
        priority: 'Tinggi',
        first_action: 'Latihan SBAR',
      },
      {
        skill: { id: 22, name: 'Triase Gawat Darurat' },
        current_level: null,
        target_level: 2,
        status: 'Belum Ada Informasi',
        priority: 'Sedang',
        first_action: 'Lengkapi level di profil',
      },
    ]

    vi.spyOn(userApi, 'getRoadmapDetail').mockResolvedValue(
      okResponse(TEST_FIXTURE_ROADMAP),
    )

    renderUserPage({
      pathname: '/app/pengembangan-skill/201',
      state: { skillGapItems: skillGapState, occupationName: 'Perawat Klinis' },
    })

    expect(
      await screen.findByRole('heading', { name: 'Perlu Ditingkatkan' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Belum Ada Informasi' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Lengkapi di Profil Saya/i })).toHaveAttribute(
      'href',
      '/app/profil',
    )

    await user.click(screen.getByRole('button', { name: /Lanjut ke Roadmap/i }))
    await waitFor(() => expect(createRoadmapSpy).toHaveBeenCalledWith('201', undefined))
    expect(await screen.findByText('Roadmap: Perawat Klinis')).toBeInTheDocument()
  })

  it('U14 displays backend progress summary, updates stage status via PATCH, rolls back on failure, and omits DELETE roadmap', async () => {
    const user = userEvent.setup()
    vi.spyOn(userApi, 'getRoadmapDetail').mockResolvedValue(
      okResponse(TEST_FIXTURE_ROADMAP),
    )
    const patchSpy = vi
      .spyOn(userApi, 'updateRoadmapStageStatus')
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce(
        okResponse({
          roadmap_id: 'rm-301',
          stage_id: 'st-2',
          status: 'Sedang Berjalan',
          updated_at: '2026-12-05T10:00:00Z',
        }),
      )

    renderUserPage('/app/roadmap/rm-301')

    expect(await screen.findByText('Roadmap: Perawat Klinis')).toBeInTheDocument()
    expect(screen.getByText(/1 dari 2 tahap selesai/i)).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Hapus Roadmap/i }),
    ).not.toBeInTheDocument()

    // Click "Sedang Berjalan" on Stage 2 -> fails -> rolls back to Belum Dimulai
    const stage2Group = screen.getByRole('group', {
      name: 'Ubah status Praktik Triase Awal',
    })
    const inProgressBtn = stage2Group.querySelectorAll('button')[1]
    await user.click(inProgressBtn)

    await waitFor(() =>
      expect(patchSpy).toHaveBeenCalledWith('rm-301', 'st-2', 'Sedang Berjalan'),
    )
    // Rolled back on error
    expect(stage2Group.querySelectorAll('button')[0]).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('U15 requires accessible ConfirmDialog before deleting saved career and transitions cleanly to EmptyState', async () => {
    const user = userEvent.setup()
    const meta: PaginationMeta = {
      current_page: 1,
      per_page: 20,
      total: 1,
      last_page: 1,
    }
    vi.spyOn(userApi, 'getSavedCareers').mockResolvedValue(
      okResponse(TEST_FIXTURE_SAVED_CAREERS, meta),
    )
    const deleteSpy = vi
      .spyOn(userApi, 'removeSavedCareer')
      .mockResolvedValue(okResponse(null))

    renderUserPage('/app/tersimpan')

    expect(await screen.findByText('Perawat Klinis')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Buka' })).toHaveAttribute(
      'href',
      '/profesi/perawat-klinis',
    )

    // Click Hapus -> opens confirmation dialog
    await user.click(screen.getByRole('button', { name: 'Hapus' }))
    expect(
      await screen.findByText('Hapus dari Profesi Tersimpan?'),
    ).toBeInTheDocument()

    // Confirm deletion in dialog
    const allDeleteButtons = screen.getAllByRole('button', { name: 'Hapus' })
    await user.click(allDeleteButtons[allDeleteButtons.length - 1])

    await waitFor(() => expect(deleteSpy).toHaveBeenCalledWith(201))
    expect(
      await screen.findByText('Belum ada profesi tersimpan'),
    ).toBeInTheDocument()
  })

  it('U16 shows immutable history, respects OPEN filter decision, and never calls PROPOSED snapshot detail endpoint', async () => {
    const user = userEvent.setup()
    const meta: PaginationMeta = {
      current_page: 1,
      per_page: 20,
      total: 2,
      last_page: 1,
    }
    vi.spyOn(userApi, 'getAnalysisHistory').mockResolvedValue(
      okResponse(TEST_FIXTURE_HISTORY, meta),
    )
    const proposedSnapshotSpy = vi.spyOn(userApi, 'getAnalysisSnapshot')

    renderUserPage('/app/riwayat')

    expect(
      await screen.findByText('Pendidikan D3 Keperawatan, minat Kesehatan'),
    ).toBeInTheDocument()
    expect(screen.getByText('Versi algoritma: matching-v1')).toBeInTheDocument()
    expect(screen.getByText('Tanpa skor')).toBeInTheDocument()

    // skill_gap must NOT be offered as an approved UI filter option yet
    const typeSelect = screen.getByLabelText('Filter jenis analisis')
    expect(typeSelect).not.toHaveTextContent('Skill Gap')

    // Click "Lihat hasil" on Eksplorasi row without target_route_id -> shows honest PROPOSED dialog
    const openButtons = screen.getAllByRole('button', { name: 'Lihat hasil' })
    await user.click(openButtons[1])

    expect(proposedSnapshotSpy).not.toHaveBeenCalled()
    expect(
      await screen.findByText('Detail Snapshot Menunggu Pengesahan Kontrak'),
    ).toBeInTheDocument()
  })

  it('U17 keeps null distinct from 0, separates claim source from verification, saves profile, and marks password/delete TBD', async () => {
    const user = userEvent.setup()
    vi.spyOn(userApi, 'getProfile').mockResolvedValue(
      okResponse(TEST_FIXTURE_PROFILE),
    )
    vi.spyOn(userApi, 'getSkills').mockResolvedValue(
      okResponse(TEST_FIXTURE_SKILLS),
    )
    vi.spyOn(userApi, 'getExperiences').mockResolvedValue(
      okResponse(TEST_FIXTURE_EXPERIENCES),
    )
    vi.spyOn(apiClient, 'get').mockResolvedValue(
      okResponse(TEST_FIXTURE_MASTER_SKILLS),
    )
    vi.spyOn(publicApi, 'getCategories').mockResolvedValue(
      okResponse(TEST_FIXTURE_CATEGORIES),
    )
    const updateProfileSpy = vi
      .spyOn(userApi, 'updateProfile')
      .mockResolvedValue(okResponse(TEST_FIXTURE_PROFILE))

    renderUserPage('/app/profil')

    expect(await screen.findByText('Profil saya')).toBeInTheDocument()
    expect(screen.getAllByText('Belum Ada Informasi (Unknown)').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Level 0 — Belum Dimiliki').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Klaim pribadi (self_reported)').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Hasil asesmen').length).toBeGreaterThan(0)

    // Account settings controls are honestly disabled as TBD
    expect(
      screen.getByRole('button', { name: 'Ubah password (TBD)' }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Hapus akun (TBD)' }),
    ).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Simpan' }))
    await waitFor(() => expect(updateProfileSpy).toHaveBeenCalled())
  })

  it('U18 never claims AI live when provider is mock/fallback or OPEN and renders citations safely', async () => {
    const user = userEvent.setup()
    vi.spyOn(userApi, 'getAiConversations').mockResolvedValue(okResponse([]))
    const createConvSpy = vi
      .spyOn(userApi, 'createAiConversation')
      .mockResolvedValue(okResponse(TEST_FIXTURE_AI_CONV))

    const userMsg: AiMessageDto = {
      id: 'm1',
      sender: 'user',
      content: 'Apa skill gap terbesarku?',
      created_at: '2026-12-05T09:05:00Z',
    }
    const assistantMsg: AiMessageDto = {
      id: 'm2',
      sender: 'assistant',
      content:
        'Berdasarkan data CareerPath, fokus utama ada pada Komunikasi Klinis.',
      provider_status: 'MockAiAdapter fallback',
      citations: [{ label: 'Lihat Skill Gap U11', route: '/app/skill-gap/201' }],
      created_at: '2026-12-05T09:05:02Z',
    }

    const sendMsgSpy = vi.spyOn(userApi, 'sendAiMessage').mockResolvedValue(
      okResponse({
        user_message: userMsg,
        assistant_answer: assistantMsg,
      }),
    )

    renderUserPage('/app/asisten')

    expect(
      await screen.findByText(/Konfigurasi provider AI masih OPEN/i),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Apa skill gap terbesarku?' }),
    )
    await user.click(screen.getByRole('button', { name: 'Kirim' }))

    await waitFor(() => expect(createConvSpy).toHaveBeenCalled())
    await waitFor(() =>
      expect(sendMsgSpy).toHaveBeenCalledWith('conv-1', 'Apa skill gap terbesarku?'),
    )

    // Honest MockAiAdapter banner + citation link rendered
    expect(
      await screen.findByText(/Mode simulasi \/ fallback \(MockAiAdapter fallback\)/i),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Lihat Skill Gap U11' }),
    ).toHaveAttribute('href', '/app/skill-gap/201')
  })
})

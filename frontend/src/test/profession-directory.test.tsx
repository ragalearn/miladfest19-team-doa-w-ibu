import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError, publicApi } from '@/api'
import { AppProviders } from '@/app/Providers'
import { ROUTES } from '@/config/routes'
import { ProfessionDirectoryPage } from '@/features/public/ProfessionDirectoryPage'
import { PublicLayout } from '@/layouts'

function renderP04(initialEntry = '/profesi') {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path={ROUTES.EXPLORE} element={<div>P02 Explore Target</div>} />
            <Route path={ROUTES.PROFESSIONS} element={<ProfessionDirectoryPage />} />
            <Route
              path={ROUTES.PROFESSION_DETAIL}
              element={<div>P05 Profession Detail Target</div>}
            />
          </Route>
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  )
}

describe('P04 Profession Directory Results', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('loads categories filter + paginated occupations from API with A-Z ordering and range text', async () => {
    const categoriesSpy = vi.spyOn(publicApi, 'getCategories').mockResolvedValue({
      data: [
        {
          id: 5,
          code: 'CAT-05',
          name: 'Teknologi dan Digital',
          description: 'Pengembangan sistem dan data.',
        },
        {
          id: 8,
          code: 'CAT-08',
          name: 'Kesehatan',
          description: 'Layanan klinis dan kesehatan masyarakat.',
        },
      ],
      message: 'OK',
      meta: {},
      request_id: 'req_cats_1',
    })

    const occupationsSpy = vi
      .spyOn(publicApi, 'getOccupations')
      .mockResolvedValue({
        data: [
          {
            id: 12,
            slug: 'analis-data',
            name: 'Analis Data',
            category: { id: 5, name: 'Teknologi dan Digital' },
            short_description: 'Mengolah dan menganalisis data untuk pengambilan keputusan.',
            activity_summary: 'Membersihkan dataset, menyusun query, dan memvisualisasikan temuan.',
            workplace_summary: 'Perusahaan teknologi, perbankan, instansi riset.',
          },
          {
            id: 19,
            slug: 'perawat-klinis',
            name: 'Perawat Klinis',
            category: { id: 8, name: 'Kesehatan' },
            short_description: null,
            activity_summary: null,
            workplace_summary: null,
          },
        ],
        message: 'OK',
        meta: {
          current_page: 1,
          per_page: 20,
          total: 25,
          last_page: 2,
        },
        request_id: 'req_occ_1',
      })

    renderP04()

    expect(
      screen.getByRole('heading', { level: 1, name: 'Daftar Profesi' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Memuat daftar profesi...')).toBeInTheDocument()

    expect(await screen.findByText('Analis Data')).toBeInTheDocument()
    expect(screen.getByText('Perawat Klinis')).toBeInTheDocument()
    expect(
      screen.getByText('Ringkasan profesi belum tersedia.'),
    ).toBeInTheDocument()
    expect(screen.getByText('A–Z')).toBeInTheDocument()
    expect(
      screen.getByRole('combobox', { name: 'Filter bidang pekerjaan' }),
    ).toHaveTextContent('Semua bidang')
    expect(screen.getByText('Menampilkan 1–2 dari 25 profesi')).toBeInTheDocument()

    const detailLinks = screen.getAllByRole('link', { name: 'Lihat detail →' })
    expect(detailLinks[0]).toHaveAttribute('href', '/profesi/analis-data')
    expect(detailLinks[1]).toHaveAttribute('href', '/profesi/perawat-klinis')

    expect(categoriesSpy).toHaveBeenCalledTimes(1)
    expect(occupationsSpy).toHaveBeenCalledWith(
      {
        search: undefined,
        category_id: undefined,
        subcategory_id: undefined,
        group_id: undefined,
        page: 1,
        per_page: 20,
      },
      expect.any(AbortSignal),
    )
  })

  it('supports search, pagination, empty state, and filter reset via URL query params', async () => {
    const user = userEvent.setup()

    vi.spyOn(publicApi, 'getCategories').mockResolvedValue({
      data: [
        { id: 5, code: 'CAT-05', name: 'Teknologi dan Digital', description: null },
      ],
      message: 'OK',
      meta: {},
      request_id: 'req_cat_search',
    })

    const occupationsSpy = vi
      .spyOn(publicApi, 'getOccupations')
      .mockImplementation(async (query = {}) => {
        if (query.search === 'tidak-ada') {
          return {
            data: [],
            message: 'OK',
            meta: { current_page: 1, per_page: 20, total: 0, last_page: 1 },
            request_id: 'req_empty',
          }
        }
        if (query.page === 2) {
          return {
            data: [
              {
                id: 30,
                slug: 'rekayasa-perangkat-lunak',
                name: 'Rekayasa Perangkat Lunak',
                category: { id: 5, name: 'Teknologi dan Digital' },
                short_description: 'Merancang dan membangun perangkat lunak.',
                activity_summary: null,
                workplace_summary: null,
              },
            ],
            message: 'OK',
            meta: { current_page: 2, per_page: 20, total: 21, last_page: 2 },
            request_id: 'req_p2',
          }
        }
        return {
          data: [
            {
              id: 12,
              slug: 'analis-data',
              name: 'Analis Data',
              category: { id: 5, name: 'Teknologi dan Digital' },
              short_description: 'Menganalisis data bisnis.',
              activity_summary: null,
              workplace_summary: null,
            },
          ],
          message: 'OK',
          meta: { current_page: 1, per_page: 20, total: 21, last_page: 2 },
          request_id: 'req_p1',
        }
      })

    renderP04()
    await screen.findByText('Analis Data')

    // Go to page 2
    await user.click(screen.getByRole('button', { name: '2' }))
    expect(await screen.findByText('Rekayasa Perangkat Lunak')).toBeInTheDocument()
    expect(occupationsSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2, per_page: 20 }),
      expect.any(AbortSignal),
    )

    // Search returning empty state (resets page back to 1)
    const searchInput = screen.getByLabelText('Cari profesi')
    await user.type(searchInput, 'tidak-ada')
    await user.click(screen.getByRole('button', { name: 'Cari' }))

    expect(
      await screen.findByText('Tidak ada profesi yang sesuai dengan filter'),
    ).toBeInTheDocument()
    expect(occupationsSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: 'tidak-ada', page: 1, per_page: 20 }),
      expect.any(AbortSignal),
    )

    // Reset filter restores list
    await user.click(
      screen.getByRole('button', { name: 'Tampilkan Semua Profesi' }),
    )
    expect(await screen.findByText('Analis Data')).toBeInTheDocument()
  })

  it('forwards P03 taxonomy query params and recovers cleanly from API error on retry', async () => {
    const user = userEvent.setup()

    vi.spyOn(publicApi, 'getCategories').mockResolvedValue({
      data: [{ id: 2, code: 'KES', name: 'Kesehatan', description: null }],
      message: 'OK',
      meta: {},
      request_id: 'req_c2',
    })

    const occupationsSpy = vi
      .spyOn(publicApi, 'getOccupations')
      .mockRejectedValueOnce(
        new ApiClientError({
          kind: 'not_found',
          status: 404,
          message: 'Endpoint daftar profesi publik belum tersedia.',
          errors: {},
          request_id: 'req_404_occ',
        }),
      )
      .mockResolvedValueOnce({
        data: [
          {
            id: 88,
            slug: 'perawat-anak',
            name: 'Perawat Anak',
            category: { id: 2, name: 'Kesehatan' },
            short_description: 'Memberikan asuhan keperawatan pediatrik.',
            activity_summary: null,
            workplace_summary: null,
          },
        ],
        message: 'OK',
        meta: { current_page: 1, per_page: 20, total: 1, last_page: 1 },
        request_id: 'req_retry_ok',
      })

    renderP04('/profesi?category_id=2&subcategory_id=10&group_id=30')

    expect(
      await screen.findByText('Daftar profesi belum dapat dimuat'),
    ).toBeInTheDocument()
    expect(screen.getByText('ID Referensi: req_404_occ')).toBeInTheDocument()
    expect(screen.getByText('Profesi pada bidang Kesehatan')).toBeInTheDocument()
    expect(screen.getByText('Subbidang #10')).toBeInTheDocument()
    expect(screen.getByText('Kelompok #30')).toBeInTheDocument()

    expect(occupationsSpy).toHaveBeenCalledWith(
      {
        search: undefined,
        category_id: '2',
        subcategory_id: '10',
        group_id: '30',
        page: 1,
        per_page: 20,
      },
      expect.any(AbortSignal),
    )

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }))

    await waitFor(() => {
      expect(screen.getByText('Perawat Anak')).toBeInTheDocument()
    })

    // Reset all taxonomy filters via "Atur ulang filter"
    await user.click(
      screen.getByRole('button', { name: 'Atur ulang filter' }),
    )
    await waitFor(() => {
      expect(occupationsSpy).toHaveBeenLastCalledWith(
        {
          search: undefined,
          category_id: undefined,
          subcategory_id: undefined,
          group_id: undefined,
          page: 1,
          per_page: 20,
        },
        expect.any(AbortSignal),
      )
    })
  })
})

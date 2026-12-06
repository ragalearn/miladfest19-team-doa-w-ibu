import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError, publicApi } from '@/api'
import { AppProviders } from '@/app/Providers'
import { ROUTES } from '@/config/routes'
import { ExploreFieldsPage } from '@/features/public/ExploreFieldsPage'
import { PublicLayout } from '@/layouts'

function renderP02(initialEntry = '/jelajahi') {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path={ROUTES.EXPLORE} element={<ExploreFieldsPage />} />
            <Route
              path={ROUTES.EXPLORE_CATEGORY}
              element={<div>P03 Career Field Explorer Target</div>}
            />
            <Route
              path={ROUTES.PROFESSIONS}
              element={<div>P04 Profession Directory Target</div>}
            />
          </Route>
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  )
}

describe('P02 Explore Career Fields', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('shows loading state then renders categories from publicApi without hardcoded master data', async () => {
    const spy = vi.spyOn(publicApi, 'getCategories').mockResolvedValue({
      data: [
        {
          id: 5,
          code: 'CAT-05',
          slug: 'teknologi-dan-digital',
          name: 'Teknologi dan Digital',
          description: 'Bidang pengembangan sistem, data, dan rekayasa digital.',
          publication_status: 'Published',
        },
        {
          id: 8,
          code: 'CAT-08',
          name: 'Kesehatan',
          description: null,
          publication_status: 'Published',
        },
      ],
      message: 'OK',
      meta: {},
      request_id: 'req_cat_1',
    })

    renderP02()

    expect(
      screen.getByRole('heading', { level: 1, name: 'Jelajahi Karier' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Memuat daftar bidang pekerjaan...'),
    ).toBeInTheDocument()

    expect(
      await screen.findByText('Teknologi dan Digital'),
    ).toBeInTheDocument()
    expect(screen.getByText('Kesehatan')).toBeInTheDocument()
    expect(
      screen.getByText('Deskripsi bidang belum tersedia.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Menampilkan 2 bidang')).toBeInTheDocument()

    const links = screen.getAllByRole('link', { name: 'Lihat subbidang →' })
    expect(links[0]).toHaveAttribute('href', '/jelajahi/teknologi-dan-digital')
    expect(links[1]).toHaveAttribute('href', '/jelajahi/8')
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('triggers API search on submit and displays empty state when no categories match', async () => {
    const user = userEvent.setup()
    const spy = vi
      .spyOn(publicApi, 'getCategories')
      .mockResolvedValueOnce({
        data: [
          {
            id: 5,
            code: 'CAT-05',
            name: 'Teknologi dan Digital',
            description: 'Bidang sistem dan data.',
          },
        ],
        message: 'OK',
        meta: {},
        request_id: 'req_1',
      })
      .mockResolvedValueOnce({
        data: [],
        message: 'OK',
        meta: {},
        request_id: 'req_2',
      })

    renderP02()
    await screen.findByText('Teknologi dan Digital')

    const input = screen.getByLabelText('Cari bidang atau profesi')
    await user.type(input, 'kelautan')
    await user.click(screen.getByRole('button', { name: 'Cari' }))

    await waitFor(() => {
      expect(spy).toHaveBeenLastCalledWith('kelautan', expect.any(AbortSignal))
    })

    expect(
      await screen.findByText('Bidang "kelautan" tidak ditemukan'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Tampilkan Semua Bidang' }),
    ).toBeInTheDocument()
  })

  it('renders ErrorState with request_id and supports retry when API fails', async () => {
    const user = userEvent.setup()
    const spy = vi
      .spyOn(publicApi, 'getCategories')
      .mockRejectedValueOnce(
        new ApiClientError({
          kind: 'server',
          status: 500,
          message: 'Terjadi gangguan pada layanan kami.',
          errors: {},
          request_id: 'req_err_500',
        }),
      )
      .mockResolvedValueOnce({
        data: [
          {
            id: 1,
            code: 'CAT-01',
            name: 'Pendidikan',
            description: 'Bidang pengajaran dan pengembangan kurikulum.',
          },
        ],
        message: 'OK',
        meta: {},
        request_id: 'req_retry_ok',
      })

    renderP02()

    expect(
      await screen.findByText('Daftar bidang pekerjaan belum dapat dimuat'),
    ).toBeInTheDocument()
    expect(screen.getByText('ID Referensi: req_err_500')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }))

    expect(await screen.findByText('Pendidikan')).toBeInTheDocument()
    expect(spy).toHaveBeenCalledTimes(2)
  })
})

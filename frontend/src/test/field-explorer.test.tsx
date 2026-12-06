import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError, publicApi } from '@/api'
import { AppProviders } from '@/app/Providers'
import { ROUTES } from '@/config/routes'
import { FieldExplorerPage } from '@/features/public/FieldExplorerPage'
import { PublicLayout } from '@/layouts'

function renderP03(initialEntry = '/jelajahi/2') {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route
              path={ROUTES.EXPLORE}
              element={<div>P02 Explore Fields Target</div>}
            />
            <Route path={ROUTES.EXPLORE_CATEGORY} element={<FieldExplorerPage />} />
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

describe('P03 Career Field Explorer', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('loads active category + subcategories, cascades to groups, and resets child group when parent changes', async () => {
    const user = userEvent.setup()

    vi.spyOn(publicApi, 'getCategories').mockResolvedValue({
      data: [
        {
          id: 2,
          code: 'health',
          name: 'Kesehatan',
          description:
            'Perawatan, penunjang medis, dan layanan kesehatan masyarakat. Pilih subbidang untuk melihat grup profesinya.',
        },
      ],
      message: 'OK',
      meta: {},
      request_id: 'req_cats',
    })

    vi.spyOn(publicApi, 'getSubcategories').mockResolvedValue({
      data: [
        {
          id: 21,
          parent_id: 2,
          code: 'nursing',
          name: 'Keperawatan',
          description: 'Layanan asuhan keperawatan.',
        },
        {
          id: 22,
          parent_id: 2,
          code: 'pharmacy',
          name: 'Farmasi',
          description: 'Layanan kefarmasian.',
        },
      ],
      message: 'OK',
      meta: {},
      request_id: 'req_subs',
    })

    const groupsSpy = vi
      .spyOn(publicApi, 'getOccupationGroups')
      .mockResolvedValueOnce({
        data: [
          {
            id: 201,
            subcategory_id: 21,
            code: 'clinical-nurse',
            name: 'Perawat klinis',
            description: null,
          },
          {
            id: 202,
            subcategory_id: 21,
            code: 'community-nurse',
            name: 'Perawat komunitas',
            description: null,
          },
        ],
        message: 'OK',
        meta: {},
        request_id: 'req_grp_1',
      })
      .mockResolvedValueOnce({
        data: [
          {
            id: 301,
            subcategory_id: 22,
            code: 'clinical-pharmacist',
            name: 'Apoteker klinis',
            description: null,
          },
        ],
        message: 'OK',
        meta: {},
        request_id: 'req_grp_2',
      })

    renderP03('/jelajahi/2')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Kesehatan' }),
    ).toBeInTheDocument()
    expect(screen.getByText('SUBBIDANG')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Semua bidang' }),
    ).toHaveAttribute('href', ROUTES.EXPLORE)

    const initialDirLink = screen.getByRole('link', {
      name: 'Lihat Daftar Profesi',
    })
    expect(initialDirLink).toHaveAttribute('href', '/profesi?category_id=2')

    // Groups only appear after parent subcategory is chosen
    expect(screen.queryByText('KELOMPOK PROFESI')).not.toBeInTheDocument()

    // Select first subcategory
    const keperawatanBtn = await screen.findByRole('button', {
      name: /Keperawatan/,
    })
    await user.click(keperawatanBtn)

    expect(await screen.findByText('Perawat klinis')).toBeInTheDocument()
    expect(screen.getByText('Perawat komunitas')).toBeInTheDocument()

    // Select group
    const selectButtons = screen.getAllByRole('button', {
      name: 'Pilih kelompok',
    })
    await user.click(selectButtons[0])

    const dirLinksAfterGroup = screen.getAllByRole('link', {
      name: 'Lihat Daftar Profesi',
    })
    expect(dirLinksAfterGroup[0]).toHaveAttribute(
      'href',
      '/profesi?category_id=2&subcategory_id=21&group_id=201',
    )

    // Switch parent subcategory -> stale group selection must reset
    await user.click(screen.getByRole('button', { name: /Farmasi/ }))

    await waitFor(() => {
      expect(groupsSpy).toHaveBeenCalledWith(22, expect.any(AbortSignal))
    })
    expect(await screen.findByText('Apoteker klinis')).toBeInTheDocument()

    const dirLinksAfterSwitch = screen.getAllByRole('link', {
      name: 'Lihat Daftar Profesi',
    })
    expect(dirLinksAfterSwitch[0]).toHaveAttribute(
      'href',
      '/profesi?category_id=2&subcategory_id=22',
    )
  })

  it('handles subcategory 404/error gracefully while preserving category header and retry', async () => {
    const user = userEvent.setup()

    vi.spyOn(publicApi, 'getCategories').mockResolvedValue({
      data: [
        {
          id: 2,
          code: 'health',
          name: 'Kesehatan',
          description: 'Bidang kesehatan dan medis.',
        },
      ],
      message: 'OK',
      meta: {},
      request_id: 'req_cats',
    })

    const subsSpy = vi
      .spyOn(publicApi, 'getSubcategories')
      .mockRejectedValueOnce(
        new ApiClientError({
          kind: 'not_found',
          status: 404,
          message: 'Not found',
          errors: {},
          request_id: 'req_sub_404',
        }),
      )
      .mockResolvedValueOnce({
        data: [],
        message: 'OK',
        meta: {},
        request_id: 'req_sub_empty',
      })

    renderP03('/jelajahi/health')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Kesehatan' }),
    ).toBeInTheDocument()
    expect(
      await screen.findByText('Subbidang belum dapat dimuat'),
    ).toBeInTheDocument()
    expect(screen.getByText('ID Referensi: req_sub_404')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }))

    expect(
      await screen.findByText('Belum ada subbidang tersedia'),
    ).toBeInTheDocument()
    expect(subsSpy).toHaveBeenCalledTimes(2)
  })

  it('renders NotFoundState when category route param does not match any Published category', async () => {
    vi.spyOn(publicApi, 'getCategories').mockResolvedValue({
      data: [
        {
          id: 1,
          code: 'technology',
          name: 'Teknologi',
          description: 'Bidang teknologi.',
        },
      ],
      message: 'OK',
      meta: {},
      request_id: 'req_cats',
    })

    renderP03('/jelajahi/tidak-ada-999')

    expect(
      await screen.findByText('Bidang karier tidak ditemukan'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: '← Semua bidang' }),
    ).toHaveAttribute('href', ROUTES.EXPLORE)
  })
})

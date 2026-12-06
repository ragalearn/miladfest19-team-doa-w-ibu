import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError, adminApi, authApi } from '@/api'
import { AppProviders } from '@/app/Providers'
import { RequireAuth, RequireRole } from '@/app/guards'
import { ROUTES } from '@/config/routes'
import { AdminOccupationsPage } from '@/features/admin/AdminOccupationsPage'
import { ForbiddenPage } from '@/features/shared/FoundationPages'
import { AdminLayout } from '@/layouts'
import { setAuthToken, setStoredUser } from '@/lib/storage'

function seedAdminSession() {
  setAuthToken('tok_admin_a03')
  setStoredUser({
    id: 1,
    display_name: 'Admin CareerPath',
    email: 'admin@contoh.id',
    role: 'admin',
    status: 'active',
  })

  vi.spyOn(authApi, 'getMe').mockResolvedValue({
    data: {
      id: 1,
      display_name: 'Admin CareerPath',
      email: 'admin@contoh.id',
      role: 'admin',
      status: 'active',
    },
    message: 'OK',
    meta: {},
    request_id: 'req_me_admin_a03',
  })
}

function renderA03(initialEntry = ROUTES.ADMIN_OCCUPATIONS) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path={ROUTES.FORBIDDEN} element={<ForbiddenPage />} />
          <Route path={ROUTES.LOGIN} element={<div>P06 Login Target</div>} />
          <Route element={<RequireAuth />}>
            <Route element={<RequireRole allowedRoles={['admin']} />}>
              <Route element={<AdminLayout pageTitle="Panel Administrasi CareerPath" />}>
                <Route path={ROUTES.ADMIN_HOME} element={<div>A01 Admin Home</div>} />
                <Route
                  path={ROUTES.ADMIN_TAXONOMY}
                  element={<div>A02 Taxonomy Target</div>}
                />
                <Route
                  path={ROUTES.ADMIN_OCCUPATIONS}
                  element={<AdminOccupationsPage />}
                />
                <Route
                  path={ROUTES.ADMIN_OCCUPATION_NEW}
                  element={<div>A04 New Occupation Form</div>}
                />
                <Route
                  path={ROUTES.ADMIN_OCCUPATION_EDIT}
                  element={<div>A04 Edit Occupation Form</div>}
                />
                <Route
                  path={ROUTES.ADMIN_OCCUPATION_REQUIREMENTS}
                  element={<div>A05 Occupation Requirements</div>}
                />
                <Route
                  path={ROUTES.ADMIN_REVIEW}
                  element={<div>A14 Review Target</div>}
                />
              </Route>
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  )
}

describe('A03 Occupation Management', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    window.sessionStorage.clear()
  })

  it('rejects non-admin users with ForbiddenState', async () => {
    setAuthToken('tok_user_a03')
    setStoredUser({
      id: 8,
      display_name: 'Rina',
      email: 'rina@contoh.id',
      role: 'user',
      status: 'active',
    })
    vi.spyOn(authApi, 'getMe').mockResolvedValue({
      data: {
        id: 8,
        display_name: 'Rina',
        email: 'rina@contoh.id',
        role: 'user',
        status: 'active',
      },
      message: 'OK',
      meta: {},
      request_id: 'req_403_a03',
    })

    renderA03()
    expect(await screen.findByText('Akses Tidak Diizinkan')).toBeInTheDocument()
  })

  it('loads occupations from adminApi, displays code/group/status/source, and links to A04 and A05', async () => {
    seedAdminSession()

    const spy = vi.spyOn(adminApi, 'getOccupations').mockResolvedValue({
      data: [
        {
          id: 21,
          code: 'OCC-21',
          slug: 'perawat-klinis',
          name: 'Perawat Klinis',
          category: { id: 2, name: 'Kesehatan' },
          group: { id: 30, name: 'Perawat Klinis' },
          short_description: 'Memberikan asuhan keperawatan.',
          activity_summary: null,
          workplace_summary: null,
          source_name: 'Kamus Kompetensi Nasional',
          publication_status: 'Published',
        },
        {
          id: 22,
          code: 'OCC-22',
          slug: 'analis-data',
          name: 'Analis Data',
          category: null,
          group: null,
          group_id: 5,
          short_description: null,
          activity_summary: null,
          workplace_summary: null,
          publication_status: 'Draft',
        },
      ],
      message: 'OK',
      meta: { current_page: 1, per_page: 20, total: 2, last_page: 1 },
      request_id: 'req_occ_list',
    })

    renderA03()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Manajemen Profesi' }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Analitik Produk/i)).not.toBeInTheDocument()

    expect((await screen.findAllByText('OCC-21')).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Perawat Klinis').length).toBeGreaterThanOrEqual(2)
    expect(
      screen.getAllByText('Kamus Kompetensi Nasional').length,
    ).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Published').length).toBeGreaterThanOrEqual(1)

    expect(screen.getAllByText('Grup #5').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Belum tersedia').length).toBeGreaterThanOrEqual(1)

    // Primary CTA -> A04 new, row actions -> A04 edit & A05 requirements
    expect(
      screen.getByRole('link', { name: 'Tambah Profesi' }),
    ).toHaveAttribute('href', ROUTES.ADMIN_OCCUPATION_NEW)

    const editLinks = screen.getAllByRole('link', { name: 'Edit profesi Perawat Klinis' })
    expect(editLinks[0]).toHaveAttribute('href', '/admin/profesi/21')

    const reqLinks = screen.getAllByRole('link', { name: 'Persyaratan' })
    expect(reqLinks[0]).toHaveAttribute('href', '/admin/profesi/21/persyaratan')

    expect(spy).toHaveBeenCalledWith(
      {
        search: undefined,
        status: undefined,
        page: 1,
        per_page: 20,
      },
      expect.any(AbortSignal),
    )
  })

  it('supports search, empty state reset, pagination, and archive ConfirmDialog', async () => {
    const user = userEvent.setup()
    seedAdminSession()

    const getSpy = vi
      .spyOn(adminApi, 'getOccupations')
      .mockImplementation(async (params = {}) => {
        if (params.search === 'nihil') {
          return {
            data: [],
            message: 'OK',
            meta: { current_page: 1, per_page: 20, total: 0, last_page: 1 },
            request_id: 'req_empty_a03',
          }
        }
        return {
          data: [
            {
              id: 30,
              code: 'OCC-30',
              slug: 'desainer-ui',
              name: 'Desainer UI',
              category: { id: 5, name: 'Teknologi' },
              group: { id: 12, name: 'Desain Produk' },
              short_description: null,
              activity_summary: null,
              workplace_summary: null,
              publication_status: 'Review',
            },
          ],
          message: 'OK',
          meta: { current_page: params.page ?? 1, per_page: 20, total: 25, last_page: 2 },
          request_id: 'req_page_a03',
        }
      })

    const archiveSpy = vi.spyOn(adminApi, 'archiveOccupation').mockResolvedValue({
      data: {
        id: 30,
        code: 'OCC-30',
        slug: 'desainer-ui',
        name: 'Desainer UI',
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
        regulation_note: null,
        related_occupations: [],
        sources: [],
        publication_status: 'Archived',
      },
      message: 'Archived',
      meta: {},
      request_id: 'req_arch_30',
    })

    renderA03()
    await screen.findAllByText('OCC-30')

    // Pagination page 2
    await user.click(screen.getByRole('button', { name: '2' }))
    await waitFor(() => {
      expect(getSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2, per_page: 20 }),
        expect.any(AbortSignal),
      )
    })

    // Archive with ConfirmDialog
    const archiveBtns = await screen.findAllByRole('button', {
      name: 'Arsip profesi Desainer UI',
    })
    await user.click(archiveBtns[0])
    expect(
      await screen.findByText('Arsipkan Profesi "Desainer UI"?'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Ya, Arsipkan' }))
    await waitFor(() => {
      expect(archiveSpy).toHaveBeenCalledWith(30)
    })
    expect(
      await screen.findByText('Profesi berhasil diarsipkan'),
    ).toBeInTheDocument()

    // Wait for ConfirmDialog exit animation to unblock aria-hidden
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    // Search -> empty state -> reset filter
    await user.type(screen.getByLabelText('Cari profesi'), 'nihil')
    await user.click(screen.getByRole('button', { name: 'Cari' }))

    expect(
      await screen.findByText('Tidak ada profesi yang sesuai dengan filter'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reset Filter Profesi' }))
    expect((await screen.findAllByText('OCC-30')).length).toBeGreaterThanOrEqual(1)
  })

  it('shows ErrorState with retry and recovers cleanly', async () => {
    const user = userEvent.setup()
    seedAdminSession()

    const spy = vi
      .spyOn(adminApi, 'getOccupations')
      .mockRejectedValueOnce(
        new ApiClientError({
          kind: 'not_found',
          status: 404,
          message: 'Endpoint admin profesi belum tersedia.',
          errors: {},
          request_id: 'req_404_a03',
        }),
      )
      .mockResolvedValueOnce({
        data: [],
        message: 'OK',
        meta: { current_page: 1, per_page: 20, total: 0, last_page: 1 },
        request_id: 'req_a03_ok',
      })

    renderA03()

    expect(
      await screen.findByText('Daftar profesi belum dapat dimuat'),
    ).toBeInTheDocument()
    expect(screen.getByText('ID Referensi: req_404_a03')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }))
    expect(
      await screen.findByText('Belum ada master profesi tersedia'),
    ).toBeInTheDocument()
    expect(spy).toHaveBeenCalledTimes(2)
  })
})

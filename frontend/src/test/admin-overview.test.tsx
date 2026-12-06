import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError, adminApi, authApi } from '@/api'
import { AppProviders } from '@/app/Providers'
import { RequireAuth, RequireRole } from '@/app/guards'
import { ROUTES } from '@/config/routes'
import { AdminOverviewPage } from '@/features/admin/AdminOverviewPage'
import { ForbiddenPage } from '@/features/shared/FoundationPages'
import { AdminLayout } from '@/layouts'
import { setAuthToken, setStoredUser } from '@/lib/storage'

function seedAdminSession() {
  setAuthToken('tok_admin_a01')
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
    request_id: 'req_me_admin',
  })
}

function renderA01(initialEntry = ROUTES.ADMIN_HOME) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path={ROUTES.FORBIDDEN} element={<ForbiddenPage />} />
          <Route path={ROUTES.LOGIN} element={<div>P06 Login Target</div>} />
          <Route element={<RequireAuth />}>
            <Route element={<RequireRole allowedRoles={['admin']} />}>
              <Route element={<AdminLayout pageTitle="Panel Administrasi CareerPath" />}>
                <Route path={ROUTES.ADMIN_HOME} element={<AdminOverviewPage />} />
                <Route
                  path={ROUTES.ADMIN_REVIEW}
                  element={<div>A14 Review Queue Target</div>}
                />
                <Route
                  path={ROUTES.ADMIN_OCCUPATIONS}
                  element={<div>A03 Occupation Management Target</div>}
                />
                <Route
                  path={ROUTES.ADMIN_IMPORT}
                  element={<div>A17 Bulk Data Import Target</div>}
                />
              </Route>
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  )
}

describe('A01 Admin Overview', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    window.sessionStorage.clear()
  })

  it('renders within AdminLayout without Analitik Produk, shows loading state, then renders API counts, review queue, and shortcuts', async () => {
    seedAdminSession()

    const dashboardSpy = vi.spyOn(adminApi, 'getDashboard').mockResolvedValue({
      data: {
        counts: {
          published_occupations: 14,
          pending_reviews: 2,
          draft_items: 5,
          active_skills: 38,
        },
        pending_reviews: [
          {
            id: 91,
            entity_type: 'Profesi',
            entity_id: 21,
            entity_name: 'Analis Keamanan Siber',
            status: 'Review',
            submitted_by: 'Kurator 1',
            submitted_at: '2026-12-05T10:00:00+07:00',
            reviewer_note: 'Menunggu verifikasi sumber kompetensi.',
          },
        ],
      },
      message: 'OK',
      meta: {},
      request_id: 'req_a01_ok',
    })

    renderA01()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Ringkasan Administrasi' }),
    ).toBeInTheDocument()

    // AdminLayout sidebar + out-of-scope guard check
    expect(screen.getByText('Kurasi dan Publikasi')).toBeInTheDocument()
    expect(screen.queryByText(/Analitik Produk/i)).not.toBeInTheDocument()

    // Counts rendered from API
    expect(await screen.findByText('14')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('5')).toBeInTheDocument()
    expect(screen.getByText('38')).toBeInTheDocument()

    // Review queue items rendered in table + mobile list
    expect(
      screen.getAllByText('Analis Keamanan Siber').length,
    ).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Review').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Kurator 1').length).toBeGreaterThanOrEqual(1)

    // Primary CTA + shortcuts to Master Data and Import
    expect(
      screen.getByRole('link', { name: 'Buka Antrean Review' }),
    ).toHaveAttribute('href', ROUTES.ADMIN_REVIEW)
    expect(
      screen.getByRole('link', { name: /Taksonomi Bidang/ }),
    ).toHaveAttribute('href', ROUTES.ADMIN_TAXONOMY)
    expect(
      screen.getByRole('link', { name: /Import Data \(\.xlsx\)/ }),
    ).toHaveAttribute('href', ROUTES.ADMIN_IMPORT)

    expect(dashboardSpy).toHaveBeenCalledTimes(1)
  })

  it('renders EmptyState when pending_reviews queue is empty', async () => {
    seedAdminSession()

    vi.spyOn(adminApi, 'getDashboard').mockResolvedValue({
      data: {
        counts: {
          published_occupations: 10,
          pending_reviews: 0,
          draft_items: 1,
          active_skills: 20,
        },
        pending_reviews: [],
      },
      message: 'OK',
      meta: {},
      request_id: 'req_a01_empty',
    })

    renderA01()

    expect(
      await screen.findByText('Tidak ada item menunggu review'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Buka Review dan Publikasi' }),
    ).toHaveAttribute('href', ROUTES.ADMIN_REVIEW)
  })

  it('shows ErrorState with retry while keeping Master Data and Import shortcuts usable on 404/network error', async () => {
    const user = userEvent.setup()
    seedAdminSession()

    const spy = vi
      .spyOn(adminApi, 'getDashboard')
      .mockRejectedValueOnce(
        new ApiClientError({
          kind: 'not_found',
          status: 404,
          message: 'Endpoint dashboard admin belum tersedia.',
          errors: {},
          request_id: 'req_404_a01',
        }),
      )
      .mockResolvedValueOnce({
        data: {
          counts: {
            published_occupations: 3,
            pending_reviews: 0,
            draft_items: 2,
            active_skills: 8,
          },
          pending_reviews: [],
        },
        message: 'OK',
        meta: {},
        request_id: 'req_a01_retry',
      })

    renderA01()

    expect(
      await screen.findByText('Ringkasan administrasi belum dapat dimuat'),
    ).toBeInTheDocument()
    expect(screen.getByText('ID Referensi: req_404_a01')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Daftar Profesi/ }),
    ).toHaveAttribute('href', ROUTES.ADMIN_OCCUPATIONS)

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }))

    await waitFor(() => {
      expect(screen.getByText('Tidak ada item menunggu review')).toBeInTheDocument()
    })
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('forbids non-admin user role from accessing A01 (/admin)', async () => {
    setAuthToken('tok_user_1')
    setStoredUser({
      id: 9,
      display_name: 'Rina',
      email: 'rina@contoh.id',
      role: 'user',
      status: 'active',
    })
    vi.spyOn(authApi, 'getMe').mockResolvedValue({
      data: {
        id: 9,
        display_name: 'Rina',
        email: 'rina@contoh.id',
        role: 'user',
        status: 'active',
      },
      message: 'OK',
      meta: {},
      request_id: 'req_me_user',
    })

    renderA01()

    expect(
      await screen.findByText('Akses Tidak Diizinkan'),
    ).toBeInTheDocument()
  })
})

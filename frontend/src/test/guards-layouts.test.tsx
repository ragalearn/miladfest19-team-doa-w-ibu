import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/Providers'
import { RequireAuth, RequireRole } from '@/app/guards'
import { ForbiddenPage } from '@/features/shared/FoundationPages'
import { AdminLayout, UserLayout } from '@/layouts'
import { setAuthToken, setStoredUser } from '@/lib/storage'

function renderWithRouter(initialPath: string) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/masuk" element={<div>Halaman Login P06</div>} />
          <Route path="/403" element={<ForbiddenPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<RequireRole allowedRoles={['user']} />}>
              <Route element={<UserLayout />}>
                <Route path="/app" element={<div>Konten User U02</div>} />
              </Route>
            </Route>
            <Route element={<RequireRole allowedRoles={['admin']} />}>
              <Route element={<AdminLayout />}>
                <Route path="/admin" element={<div>Konten Admin A01</div>} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  )
}

describe('Route guards & layouts', () => {
  it('redirects unauthenticated guests accessing /app to /masuk', async () => {
    renderWithRouter('/app')
    expect(await screen.findByText('Halaman Login P06')).toBeInTheDocument()
  })

  it('blocks authenticated user role from /admin with 403 Forbidden', async () => {
    setAuthToken('tok_user_1')
    setStoredUser({
      id: 1,
      display_name: 'Rina',
      email: 'rina@contoh.id',
      role: 'user',
      status: 'active',
    })

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            id: 1,
            display_name: 'Rina',
            email: 'rina@contoh.id',
            role: 'user',
            status: 'active',
          },
          message: 'OK',
          meta: {},
          request_id: 'req_me_user',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )

    renderWithRouter('/admin')
    expect(
      await screen.findByText('Akses Tidak Diizinkan'),
    ).toBeInTheDocument()
    vi.restoreAllMocks()
  })

  it('renders AdminLayout with 5 groups and excludes Analitik Produk for admin', async () => {
    setAuthToken('tok_admin_1')
    setStoredUser({
      id: 2,
      display_name: 'Admin CareerPath',
      email: 'admin@contoh.id',
      role: 'admin',
      status: 'active',
    })

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            id: 2,
            display_name: 'Admin CareerPath',
            email: 'admin@contoh.id',
            role: 'admin',
            status: 'active',
          },
          message: 'OK',
          meta: {},
          request_id: 'req_me_admin',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )

    renderWithRouter('/admin')
    expect(await screen.findByText('Konten Admin A01')).toBeInTheDocument()
    expect(screen.getByText('Master Data')).toBeInTheDocument()
    expect(screen.getByText('Kurasi dan Publikasi')).toBeInTheDocument()
    expect(screen.queryByText(/Analitik Produk/i)).not.toBeInTheDocument()
    vi.restoreAllMocks()
  })
})

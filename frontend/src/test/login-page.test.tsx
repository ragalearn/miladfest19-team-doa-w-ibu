import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError, authApi } from '@/api'
import { AppProviders } from '@/app/Providers'
import { GuestOnly, RequireAuth, RequireRole } from '@/app/guards'
import { ROUTES } from '@/config/routes'
import { LoginPage } from '@/features/public/LoginPage'
import { PublicLayout } from '@/layouts'
import { getAuthToken } from '@/lib/storage'

function renderP06(
  initialEntries: Array<string | { pathname: string; state?: unknown }> = [
    ROUTES.LOGIN,
  ],
) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route element={<GuestOnly />}>
              <Route path={ROUTES.LOGIN} element={<LoginPage />} />
            </Route>
            <Route path={ROUTES.REGISTER} element={<div>P07 Register Target</div>} />
            <Route path={ROUTES.HOME} element={<div>P01 Landing Target</div>} />
            <Route path={ROUTES.EXPLORE} element={<div>P02 Explore Target</div>} />
          </Route>

          <Route element={<RequireAuth />}>
            <Route element={<RequireRole allowedRoles={['user']} />}>
              <Route path={ROUTES.APP_HOME} element={<div>U02 User Dashboard</div>} />
              <Route
                path={ROUTES.APP_EXPLORATION_PREFERENCES}
                element={<div>U03 Exploration Preferences</div>}
              />
            </Route>
            <Route element={<RequireRole allowedRoles={['admin']} />}>
              <Route path={ROUTES.ADMIN_HOME} element={<div>A01 Admin Overview</div>} />
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  )
}

describe('P06 Login', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    window.sessionStorage.clear()
    window.localStorage.clear()
  })

  it('renders login form with labels, password toggle, and register link', async () => {
    const user = userEvent.setup()
    renderP06()

    expect(
      screen.getByRole('heading', { level: 1, name: 'Masuk ke CareerPath' }),
    ).toBeInTheDocument()

    const emailInput = screen.getByLabelText(/Email/)
    const passwordInput = screen.getByLabelText(/Password/)
    expect(emailInput).toHaveAttribute('type', 'email')
    expect(passwordInput).toHaveAttribute('type', 'password')

    const toggleButton = screen.getByRole('button', {
      name: 'Tampilkan password',
    })
    await user.click(toggleButton)
    expect(passwordInput).toHaveAttribute('type', 'text')
    expect(
      screen.getByRole('button', { name: 'Sembunyikan password' }),
    ).toHaveAttribute('aria-pressed', 'true')

    expect(
      screen.getByRole('link', { name: 'Daftar sekarang' }),
    ).toHaveAttribute('href', ROUTES.REGISTER)
  })

  it('validates empty and malformed inputs before calling authApi.login', async () => {
    const user = userEvent.setup()
    const loginSpy = vi.spyOn(authApi, 'login')

    renderP06()

    await user.click(screen.getByRole('button', { name: 'Masuk' }))

    expect(screen.getByText('Mohon periksa beberapa isian berikut:')).toBeInTheDocument()
    expect(screen.getAllByText('Email wajib diisi.').length).toBeGreaterThanOrEqual(2)
    expect(
      screen.getAllByText('Password wajib diisi.').length,
    ).toBeGreaterThanOrEqual(2)
    expect(loginSpy).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText(/Email/), 'bukan-email')
    await user.type(screen.getByLabelText(/Password/), 'secret123')
    await user.click(screen.getByRole('button', { name: 'Masuk' }))

    expect(
      screen.getAllByText('Format email tidak valid.').length,
    ).toBeGreaterThanOrEqual(2)
    expect(loginSpy).not.toHaveBeenCalled()
  })

  it('shows loading state while submitting and handles 401 and 422 API errors safely', async () => {
    const user = userEvent.setup()

    let rejectPending: ((reason?: unknown) => void) | undefined
    const loginSpy = vi
      .spyOn(authApi, 'login')
      .mockImplementationOnce(
        () =>
          new Promise((_resolve, reject) => {
            rejectPending = reject
          }),
      )
      .mockRejectedValueOnce(
        new ApiClientError({
          kind: 'validation',
          status: 422,
          message: 'Validasi gagal',
          errors: { email: ['Format email tidak valid menurut server.'] },
          request_id: 'req_422_login',
        }),
      )

    renderP06()

    await user.type(screen.getByLabelText(/Email/), 'rina@contoh.id')
    await user.type(screen.getByLabelText(/Password/), 'salah-password')
    await user.click(screen.getByRole('button', { name: 'Masuk' }))

    // Loading state locks controls cleanly
    expect(screen.getByRole('button', { name: /Memproses/ })).toBeDisabled()
    expect(screen.getByLabelText(/Email/)).toBeDisabled()
    expect(screen.getByLabelText(/Password/)).toBeDisabled()

    // Simulate 401 rejection on pending request
    rejectPending?.(
      new ApiClientError({
        kind: 'unauthenticated',
        status: 401,
        message: 'Email atau password tidak sesuai.',
        errors: {},
        request_id: 'req_401_login',
      }),
    )

    expect(
      await screen.findByText('Email atau password tidak sesuai.'),
    ).toBeInTheDocument()
    expect(getAuthToken()).toBeNull()

    // Second submit triggers 422 field + summary validation
    await user.click(screen.getByRole('button', { name: 'Masuk' }))
    expect(
      (await screen.findAllByText('Format email tidak valid menurut server.')).length,
    ).toBeGreaterThanOrEqual(2)
    expect(loginSpy).toHaveBeenCalledTimes(2)
  })

  it('stores Bearer token in sessionStorage and redirects user to U02 (/app) and admin to A01 (/admin)', async () => {
    const user = userEvent.setup()

    const userLoginSpy = vi.spyOn(authApi, 'login').mockResolvedValueOnce({
      data: {
        access_token: 'sanctum_user_tok_abc',
        token_type: 'Bearer',
        expires_at: '2026-12-12T10:00:00+07:00',
        user: {
          id: 10,
          display_name: 'Rina',
          email: 'rina@contoh.id',
          role: 'user',
          status: 'active',
        },
      },
      message: 'Login berhasil.',
      meta: {},
      request_id: 'req_login_user',
    })

    renderP06()

    await user.type(screen.getByLabelText(/Email/), 'rina@contoh.id')
    await user.type(screen.getByLabelText(/Password/), 'password123')
    await user.click(screen.getByRole('button', { name: 'Masuk' }))

    expect(await screen.findByText('U02 User Dashboard')).toBeInTheDocument()
    expect(userLoginSpy).toHaveBeenCalledWith({
      email: 'rina@contoh.id',
      password: 'password123',
      device_name: 'careerpath-web',
    })
    expect(getAuthToken()).toBe('sanctum_user_tok_abc')
    expect(window.localStorage.length).toBe(0)

    // Clean unmount + switch to admin session check
    cleanup()
    window.sessionStorage.clear()
    vi.restoreAllMocks()

    vi.spyOn(authApi, 'login').mockResolvedValueOnce({
      data: {
        access_token: 'sanctum_admin_tok_xyz',
        token_type: 'Bearer',
        user: {
          id: 1,
          display_name: 'Admin CareerPath',
          email: 'admin@contoh.id',
          role: 'admin',
        },
      },
      message: 'Login berhasil.',
      meta: {},
      request_id: 'req_login_admin',
    })

    renderP06()
    await user.type(screen.getByLabelText(/Email/), 'admin@contoh.id')
    await user.type(screen.getByLabelText(/Password/), 'adminpass123')
    await user.click(screen.getByRole('button', { name: 'Masuk' }))

    expect(await screen.findByText('A01 Admin Overview')).toBeInTheDocument()
    expect(getAuthToken()).toBe('sanctum_admin_tok_xyz')
  })

  it('resumes safe state.from route inside user area after login', async () => {
    const user = userEvent.setup()

    vi.spyOn(authApi, 'login').mockResolvedValueOnce({
      data: {
        token: 'tok_resume_1',
        user: {
          id: 11,
          display_name: 'Rina',
          email: 'rina@contoh.id',
          role: 'user',
        },
      },
      message: 'OK',
      meta: {},
      request_id: 'req_resume',
    })

    renderP06([
      {
        pathname: ROUTES.LOGIN,
        state: { from: ROUTES.APP_EXPLORATION_PREFERENCES },
      },
    ])

    expect(
      screen.getByText('Masuk diperlukan untuk melanjutkan'),
    ).toBeInTheDocument()

    await user.type(screen.getByLabelText(/Email/), 'rina@contoh.id')
    await user.type(screen.getByLabelText(/Password/), 'password123')
    await user.click(screen.getByRole('button', { name: 'Masuk' }))

    await waitFor(() => {
      expect(screen.getByText('U03 Exploration Preferences')).toBeInTheDocument()
    })
  })
})

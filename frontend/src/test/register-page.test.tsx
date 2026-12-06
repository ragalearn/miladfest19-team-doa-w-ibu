import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError, authApi } from '@/api'
import { AppProviders } from '@/app/Providers'
import { GuestOnly, RequireAuth, RequireRole } from '@/app/guards'
import { ROUTES } from '@/config/routes'
import { RegisterPage } from '@/features/public/RegisterPage'
import { PublicLayout } from '@/layouts'
import { getAuthToken } from '@/lib/storage'

function renderP07(initialEntry = ROUTES.REGISTER) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route element={<GuestOnly />}>
              <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
            </Route>
            <Route path={ROUTES.LOGIN} element={<div>P06 Login Target</div>} />
            <Route path={ROUTES.HOME} element={<div>P01 Landing Target</div>} />
            <Route path={ROUTES.EXPLORE} element={<div>P02 Explore Target</div>} />
          </Route>

          <Route element={<RequireAuth />}>
            <Route element={<RequireRole allowedRoles={['user']} />}>
              <Route
                path={ROUTES.APP_ONBOARDING}
                element={<div>U01 Initial Profile Onboarding</div>}
              />
              <Route path={ROUTES.APP_HOME} element={<div>U02 User Dashboard</div>} />
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  )
}

describe('P07 Register', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    window.sessionStorage.clear()
    window.localStorage.clear()
  })

  it('renders register form with minimum required fields, password toggles, and login navigation', async () => {
    const user = userEvent.setup()
    renderP07()

    expect(
      screen.getByRole('heading', { level: 1, name: 'Buat Akun CareerPath' }),
    ).toBeInTheDocument()

    expect(screen.getByLabelText(/Nama tampilan/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Email/)).toHaveAttribute('type', 'email')

    const passwordInput = screen.getByLabelText(/^Password/)
    const confirmInput = screen.getByLabelText(/Konfirmasi password/)
    expect(passwordInput).toHaveAttribute('type', 'password')
    expect(confirmInput).toHaveAttribute('type', 'password')

    await user.click(
      screen.getByRole('button', { name: 'Tampilkan password' }),
    )
    expect(passwordInput).toHaveAttribute('type', 'text')

    const formSection = screen.getByRole('region', {
      name: 'Buat Akun CareerPath',
    })
    expect(
      within(formSection).getByRole('link', { name: 'Masuk' }),
    ).toHaveAttribute('href', ROUTES.LOGIN)
  })

  it('validates required fields, email format, 8-char password minimum, and confirmation match', async () => {
    const user = userEvent.setup()
    const registerSpy = vi.spyOn(authApi, 'register')

    renderP07()

    await user.click(screen.getByRole('button', { name: 'Daftar' }))

    expect(
      screen.getByText('Mohon periksa beberapa isian berikut:'),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Nama wajib diisi.').length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText('Email wajib diisi.').length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText('Password wajib diisi.').length).toBeGreaterThanOrEqual(2)
    expect(
      screen.getAllByText('Konfirmasi password wajib diisi.').length,
    ).toBeGreaterThanOrEqual(2)
    expect(registerSpy).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText(/Nama tampilan/), 'Rina Pratama')
    await user.type(screen.getByLabelText(/Email/), 'format-salah')
    await user.type(screen.getByLabelText(/^Password/), '1234567')
    await user.type(screen.getByLabelText(/Konfirmasi password/), 'berbeda123')
    await user.click(screen.getByRole('button', { name: 'Daftar' }))

    expect(
      screen.getAllByText('Format email tidak valid.').length,
    ).toBeGreaterThanOrEqual(2)
    expect(
      screen.getAllByText('Password minimal 8 karakter.').length,
    ).toBeGreaterThanOrEqual(2)
    expect(
      screen.getAllByText('Konfirmasi password tidak cocok.').length,
    ).toBeGreaterThanOrEqual(2)
    expect(registerSpy).not.toHaveBeenCalled()
  })

  it('locks form during loading and handles 422 validation and generic API errors', async () => {
    const user = userEvent.setup()

    let rejectPending: ((reason?: unknown) => void) | undefined
    const registerSpy = vi
      .spyOn(authApi, 'register')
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
          message: 'Data yang dikirim tidak valid.',
          errors: { email: ['Email sudah terdaftar.'] },
          request_id: 'req_422_reg',
        }),
      )

    renderP07()

    await user.type(screen.getByLabelText(/Nama tampilan/), 'Rina Pratama')
    await user.type(screen.getByLabelText(/Email/), 'rina@contoh.id')
    await user.type(screen.getByLabelText(/^Password/), 'password123')
    await user.type(screen.getByLabelText(/Konfirmasi password/), 'password123')
    await user.click(screen.getByRole('button', { name: 'Daftar' }))

    expect(
      screen.getByRole('button', { name: /Mendaftarkan akun/ }),
    ).toBeDisabled()
    expect(screen.getByLabelText(/Nama tampilan/)).toBeDisabled()

    // Trigger generic 409/server/conflict error first
    rejectPending?.(
      new ApiClientError({
        kind: 'conflict',
        status: 409,
        message: 'Email sudah digunakan oleh akun lain.',
        errors: {},
        request_id: 'req_409_reg',
      }),
    )

    expect(
      await screen.findByText('Email sudah digunakan oleh akun lain.'),
    ).toBeInTheDocument()
    expect(screen.getByText('ID Referensi: req_409_reg')).toBeInTheDocument()

    // Next submit triggers 422 field-level error
    await user.click(screen.getByRole('button', { name: 'Daftar' }))
    expect(
      (await screen.findAllByText('Email sudah terdaftar.')).length,
    ).toBeGreaterThanOrEqual(2)
    expect(getAuthToken()).toBeNull()
    expect(registerSpy).toHaveBeenCalledTimes(2)
  })

  it('shows success state with Login CTA when backend returns 201 user without token (BE-01 contract)', async () => {
    const user = userEvent.setup()

    const registerSpy = vi.spyOn(authApi, 'register').mockResolvedValueOnce({
      data: {
        user: {
          id: 42,
          display_name: 'Rina Pratama',
          email: 'rina@contoh.id',
          role: 'user',
        },
      },
      message: 'Akun berhasil didaftarkan.',
      meta: {},
      request_id: 'req_reg_201',
    })

    renderP07()

    await user.type(screen.getByLabelText(/Nama tampilan/), 'Rina Pratama')
    await user.type(screen.getByLabelText(/Email/), 'rina@contoh.id')
    await user.type(screen.getByLabelText(/^Password/), 'password123')
    await user.type(screen.getByLabelText(/Konfirmasi password/), 'password123')
    await user.click(screen.getByRole('button', { name: 'Daftar' }))

    expect(
      await screen.findByText('Akun berhasil didaftarkan'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Rina Pratama \(rina@contoh\.id\)/),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Masuk ke CareerPath' }),
    ).toHaveAttribute('href', ROUTES.LOGIN)
    expect(getAuthToken()).toBeNull()
    expect(window.localStorage.length).toBe(0)
    expect(registerSpy).toHaveBeenCalledWith({
      display_name: 'Rina Pratama',
      email: 'rina@contoh.id',
      password: 'password123',
      password_confirmation: 'password123',
    })
  })

  it('stores Bearer token in sessionStorage and navigates to U01 (/app/onboarding) when registration returns token', async () => {
    const user = userEvent.setup()

    vi.spyOn(authApi, 'register').mockResolvedValueOnce({
      data: {
        access_token: 'sanctum_reg_tok_1',
        token_type: 'Bearer',
        user: {
          id: 43,
          display_name: 'Bima',
          email: 'bima@contoh.id',
          role: 'user',
          onboarding_completed: false,
        },
      },
      message: 'Akun berhasil didaftarkan.',
      meta: {},
      request_id: 'req_reg_token',
    })

    renderP07()

    await user.type(screen.getByLabelText(/Nama tampilan/), 'Bima')
    await user.type(screen.getByLabelText(/Email/), 'bima@contoh.id')
    await user.type(screen.getByLabelText(/^Password/), 'password123')
    await user.type(screen.getByLabelText(/Konfirmasi password/), 'password123')
    await user.click(screen.getByRole('button', { name: 'Daftar' }))

    await waitFor(() => {
      expect(
        screen.getByText('U01 Initial Profile Onboarding'),
      ).toBeInTheDocument()
    })
    expect(getAuthToken()).toBe('sanctum_reg_tok_1')
    expect(window.localStorage.length).toBe(0)
  })
})

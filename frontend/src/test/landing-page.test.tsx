import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppProviders } from '@/app/Providers'
import { ROUTES } from '@/config/routes'
import { LandingPage } from '@/features/public/LandingPage'
import { PublicLayout } from '@/layouts'

function renderP01() {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[ROUTES.HOME]}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path={ROUTES.HOME} element={<LandingPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  )
}

describe('P01 Landing Page', () => {
  it('renders hero copy, primary CTA, and editorial eyebrow', () => {
    renderP01()

    expect(
      screen.getByText('PLATFORM EKSPLORASI DAN PENGEMBANGAN KARIER'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Kenali profesi yang cocok untukmu, lalu tahu langkah berikutnya\./,
      }),
    ).toBeInTheDocument()

    const primaryCta = screen.getByRole('link', { name: 'Jelajahi Profesi' })
    expect(primaryCta).toHaveAttribute('href', ROUTES.PROFESSIONS)
    expect(
      screen.getByText('Tanpa perlu masuk untuk mulai menjelajah.'),
    ).toBeInTheDocument()
  })

  it('renders all three exploration paths, two main features, four steps, and footer', () => {
    renderP01()

    expect(
      screen.getByRole('heading', { level: 2, name: 'Tiga cara menjelajah' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Telusuri bidang →' }),
    ).toHaveAttribute('href', ROUTES.EXPLORE)
    expect(
      screen.getByRole('link', { name: 'Buka daftar profesi →' }),
    ).toHaveAttribute('href', ROUTES.PROFESSIONS)
    expect(
      screen.getByRole('link', { name: 'Masuk untuk memulai →' }),
    ).toHaveAttribute('href', ROUTES.LOGIN)

    expect(
      screen.getByRole('heading', { level: 2, name: 'Dua fitur utama' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Kamu Mau Jadi Apa?')).toBeInTheDocument()
    expect(screen.getByText('Kamu Bisa Jadi Apa?')).toBeInTheDocument()
    expect(
      screen.getAllByText('Analisis personal membutuhkan akun.'),
    ).toHaveLength(2)

    expect(
      screen.getByRole('heading', { level: 2, name: 'Cara kerja' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Jelajahi profesi tanpa login')).toBeInTheDocument()
    expect(screen.getByText('Daftar dan isi profil singkat')).toBeInTheDocument()
    expect(
      screen.getByText('Lihat profesi yang relevan dan alasannya'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Susun roadmap belajar langkah demi langkah'),
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        'CareerPath bukan portal lowongan kerja. Informasi di sini adalah panduan eksplorasi dan pengembangan karier.',
      ),
    ).toBeInTheDocument()
    const footerNav = screen.getByRole('navigation', {
      name: 'Navigasi footer',
    })
    expect(footerNav).toHaveTextContent('Masuk')
  })

  it('does not include forbidden job-portal terminology in main content', () => {
    renderP01()
    const mainText = screen.getByRole('main').textContent ?? ''

    expect(mainText).not.toMatch(/\b(Apply|Lamar|Checkout|Keranjang|Lowongan|Harga|Sertifikasi)\b/i)
    expect(mainText).not.toMatch(/sedang merekrut|peluang diterima/i)
  })
})

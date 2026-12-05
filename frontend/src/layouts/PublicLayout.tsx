import { Menu, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '@/app/useAuth'
import { Button } from '@/components/ui/Button'
import { ENV } from '@/config/env'
import { PUBLIC_NAV_ITEMS } from '@/config/navigation'
import { ROUTES } from '@/config/routes'
import { cn } from '@/lib/cn'
import { BrandLogo } from './BrandLogo'

export function PublicLayout({ children }: { children?: ReactNode }) {
  const { isAuthenticated, user, logout } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const accountTarget =
    user?.role === 'admin' ? ROUTES.ADMIN_HOME : ROUTES.APP_HOME

  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Lewati ke konten utama
      </a>

      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <BrandLogo to={ROUTES.HOME} />

          {/* Desktop Navigation */}
          <nav
            aria-label="Navigasi publik utama"
            className="hidden items-center gap-1 md:flex"
          >
            {PUBLIC_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-teal-bg/70 text-teal-strong'
                      : 'text-text-muted hover:bg-surface-muted hover:text-navy',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden items-center gap-2.5 md:flex">
            {isAuthenticated && user ? (
              <>
                <Button asChild variant="secondary" size="sm">
                  <Link to={accountTarget}>
                    {user.role === 'admin' ? 'Panel Admin' : 'Ruang Belajar'}
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    void logout()
                  }}
                >
                  Keluar
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="secondary" size="sm">
                  <Link to={ROUTES.LOGIN}>Masuk</Link>
                </Button>
                <Button asChild variant="primary" size="sm">
                  <Link to={ROUTES.REGISTER}>Daftar</Link>
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-navy hover:bg-surface-muted md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="overflow-hidden border-t border-border bg-surface md:hidden"
            >
              <nav
                aria-label="Navigasi publik mobile"
                className="space-y-1 px-4 py-3"
              >
                {PUBLIC_NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-teal-bg text-teal-strong'
                          : 'text-text hover:bg-surface-muted',
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}

                <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
                  {isAuthenticated && user ? (
                    <>
                      <Button asChild variant="primary" className="w-full">
                        <Link
                          to={accountTarget}
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          {user.role === 'admin'
                            ? 'Buka Panel Admin'
                            : 'Buka Dashboard Saya'}
                        </Link>
                      </Button>
                      <Button
                        variant="secondary"
                        className="w-full"
                        onClick={() => {
                          setMobileMenuOpen(false)
                          void logout()
                        }}
                      >
                        Keluar
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button asChild variant="secondary" className="w-full">
                        <Link
                          to={ROUTES.LOGIN}
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Masuk
                        </Link>
                      </Button>
                      <Button asChild variant="primary" className="w-full">
                        <Link
                          to={ROUTES.REGISTER}
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Daftar
                        </Link>
                      </Button>
                    </>
                  )}
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main id="main-content" className="flex-1">
        <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
          {children ?? <Outlet />}
        </div>
      </main>

      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 py-6 text-xs text-text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="space-y-1">
            <Link
              to={ROUTES.HOME}
              className="inline-block rounded-sm font-semibold text-navy hover:text-teal-strong hover:underline"
            >
              CareerPath
            </Link>
            <p>
              CareerPath bukan portal lowongan kerja. Informasi di sini adalah
              panduan eksplorasi dan pengembangan karier.
            </p>
          </div>
          <nav
            aria-label="Navigasi footer"
            className="flex flex-wrap items-center gap-4"
          >
            <Link to={ROUTES.EXPLORE} className="hover:text-teal-strong hover:underline">
              Jelajahi Karier
            </Link>
            <Link to={ROUTES.PROFESSIONS} className="hover:text-teal-strong hover:underline">
              Daftar Profesi
            </Link>
            {isAuthenticated && user ? (
              <Link to={accountTarget} className="hover:text-teal-strong hover:underline">
                {user.role === 'admin' ? 'Panel Admin' : 'Ruang Belajar'}
              </Link>
            ) : (
              <Link to={ROUTES.LOGIN} className="hover:text-teal-strong hover:underline">
                Masuk
              </Link>
            )}
            {ENV.ENABLE_DESIGN_BOARD && (
              <Link
                to={ROUTES.DESIGN_BOARD}
                className="font-mono text-text-muted hover:text-navy hover:underline"
              >
                /_design
              </Link>
            )}
          </nav>
        </div>
      </footer>
    </div>
  )
}

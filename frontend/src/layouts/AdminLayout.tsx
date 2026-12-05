import { LogOut, Menu, ShieldCheck, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '@/app/useAuth'
import { Breadcrumb, type BreadcrumbItem } from '@/components/ui/Breadcrumb'
import { Button } from '@/components/ui/Button'
import { ADMIN_NAV_GROUPS } from '@/config/navigation'
import { ROUTES } from '@/config/routes'
import { cn } from '@/lib/cn'
import { BrandLogo } from './BrandLogo'
import { NavIcon } from './NavIcons'

export interface AdminLayoutProps {
  pageTitle?: string
  breadcrumbs?: readonly BreadcrumbItem[]
  children?: ReactNode
}

export function AdminLayout({
  pageTitle = 'Panel Administrasi CareerPath',
  breadcrumbs,
  children,
}: AdminLayoutProps) {
  const { user, isDevPreviewSession, logout } = useAuth()
  const navigate = useNavigate()
  const [drawerOpen, setDrawerOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    navigate(ROUTES.LOGIN)
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-border px-4">
        <BrandLogo to={ROUTES.ADMIN_HOME} subtitle="Admin Workspace" />
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Tutup menu admin"
          className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-navy lg:hidden"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <nav
        aria-label="Navigasi administrasi"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
      >
        {ADMIN_NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setDrawerOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-100',
                      isActive
                        ? 'bg-teal-bg text-teal-strong'
                        : 'text-text-muted hover:bg-surface-muted hover:text-navy',
                    )
                  }
                >
                  <NavIcon name={item.icon} />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-border p-3">
        <div className="mb-2.5 flex items-center gap-2.5 rounded-lg bg-surface-muted px-3 py-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-navy" aria-hidden="true" />
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-navy">
              {user?.display_name ?? 'Admin CareerPath'}
            </p>
            <p className="truncate text-[11px] text-text-muted">
              {user?.email ?? 'admin@careerpath.id'}
            </p>
          </div>
        </div>
        <Button
          variant="secondary"
          size="sm"
          className="w-full justify-start"
          onClick={() => {
            void handleLogout()
          }}
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Keluar</span>
        </Button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-bg text-text">
      <a
        href="#admin-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Lewati ke konten admin
      </a>

      {/* Desktop Grouped Sidebar */}
      <aside className="hidden w-68 shrink-0 border-r border-border bg-surface lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile & Tablet Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-navy/35"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="relative z-10 h-full w-76 max-w-[85vw] border-r border-border bg-surface shadow-md"
            >
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka navigasi admin"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-navy hover:bg-surface-muted lg:hidden"
            >
              <Menu className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              {breadcrumbs && breadcrumbs.length > 0 ? (
                <Breadcrumb items={breadcrumbs} />
              ) : (
                <p className="truncate text-sm font-semibold text-navy">
                  {pageTitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {isDevPreviewSession && (
              <span className="whitespace-nowrap rounded-md border border-warning/40 bg-warning-bg px-2 py-0.5 text-[11px] font-medium text-warning">
                DEV PREVIEW
              </span>
            )}
            <Link
              to={ROUTES.HOME}
              className="whitespace-nowrap text-xs font-medium text-text-muted hover:text-navy hover:underline"
            >
              Lihat Publik
            </Link>
          </div>
        </header>

        <main id="admin-main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1200px]">{children ?? <Outlet />}</div>
        </main>
      </div>
    </div>
  )
}

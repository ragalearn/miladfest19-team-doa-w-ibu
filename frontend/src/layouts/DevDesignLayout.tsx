import type { ReactNode } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { ROUTES } from '@/config/routes'
import { BrandLogo } from './BrandLogo'

export function DevDesignLayout({ children }: { children?: ReactNode }) {
  return (
    <div className="min-h-screen bg-bg text-text">
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-4 py-2.5 sm:px-6 md:h-14 md:flex-row md:items-center md:justify-between md:gap-4 md:py-0 lg:px-8">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <BrandLogo to={ROUTES.HOME} />
            <span className="whitespace-nowrap rounded-md border border-border bg-neutral-bg px-2 py-0.5 font-mono text-xs font-medium text-navy">
              P00 · DEV ONLY
            </span>
          </div>
          <nav
            aria-label="Tautan cepat design board"
            className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-text-muted md:flex-nowrap"
          >
            <a href="#tokens" className="whitespace-nowrap hover:text-navy">Token</a>
            <a href="#controls" className="whitespace-nowrap hover:text-navy">Komponen</a>
            <a href="#states" className="whitespace-nowrap hover:text-navy">State UI</a>
            <a href="#layouts" className="whitespace-nowrap hover:text-navy">Layout</a>
            <Link to={ROUTES.HOME} className="whitespace-nowrap text-teal-strong hover:underline">
              Ke Landing (/)
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        {children ?? <Outlet />}
      </main>
    </div>
  )
}

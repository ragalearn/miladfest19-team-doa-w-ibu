import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/app/useAuth'
import { LoadingState } from '@/components/ui/States'
import { ENV } from '@/config/env'
import { ROUTES, resolvePostAuthPath } from '@/config/routes'
import type { UserRole } from '@/types/auth'

/**
 * Frontend guards control navigation UX only.
 * Backend Laravel Sanctum middleware + Policies remain authoritative.
 */

export function RequireAuth() {
  const { status, isAuthenticated } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <LoadingState
          title="Memeriksa sesi akun..."
          description="Menyiapkan akses halaman Anda."
        />
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={ROUTES.LOGIN}
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  return <Outlet />
}

export function RequireRole({
  allowedRoles,
}: {
  allowedRoles: readonly UserRole[]
}) {
  const { status, isAuthenticated, user } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <LoadingState
          title="Memverifikasi izin akses..."
          description="Memeriksa peran akun Anda."
        />
      </div>
    )
  }

  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to={ROUTES.LOGIN}
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={ROUTES.FORBIDDEN} replace />
  }

  return <Outlet />
}

export function GuestOnly() {
  const { status, isAuthenticated, user } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <LoadingState title="Memuat halaman..." />
      </div>
    )
  }

  if (isAuthenticated && user) {
    if (
      user.role === 'user' &&
      location.pathname === ROUTES.REGISTER &&
      user.onboarding_completed !== true
    ) {
      return <Navigate to={ROUTES.APP_ONBOARDING} replace />
    }
    const target = resolvePostAuthPath(user.role, location.state)
    return <Navigate to={target} replace />
  }

  return <Outlet />
}

export function RequireDesignBoardEnabled() {
  if (!ENV.ENABLE_DESIGN_BOARD) {
    return <Navigate to={ROUTES.HOME} replace />
  }
  return <Outlet />
}

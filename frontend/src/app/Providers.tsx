import { MotionConfig } from 'motion/react'
import type { ReactNode } from 'react'
import { AuthProvider } from './AuthContext'
import { ToastProvider } from './ToastContext'

/**
 * Centralized application provider composition.
 * MotionConfig enforces prefers-reduced-motion across all Motion animations.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <ToastProvider>{children}</ToastProvider>
      </AuthProvider>
    </MotionConfig>
  )
}

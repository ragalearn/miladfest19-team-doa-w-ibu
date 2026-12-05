import { createContext, useContext } from 'react'
import type { ToastVariant } from '@/components/ui/Toast'

export interface ShowToastInput {
  title: string
  description?: string
  variant?: ToastVariant
  durationMs?: number
}

export interface ToastContextValue {
  showToast: (input: ShowToastInput) => void
  dismissToast: (id: string) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider')
  }
  return ctx
}

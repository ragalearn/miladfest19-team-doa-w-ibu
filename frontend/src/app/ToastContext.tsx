import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { ToastViewport, type ToastItem } from '@/components/ui/Toast'
import {
  ToastContext,
  type ShowToastInput,
  type ToastContextValue,
} from './useToast'

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const showToast = useCallback(
    ({
      title,
      description,
      variant = 'info',
      durationMs = 4500,
    }: ShowToastInput) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }])
      if (durationMs > 0 && typeof window !== 'undefined') {
        window.setTimeout(() => {
          dismissToast(id)
        }, durationMs)
      }
    },
    [dismissToast],
  )

  const value = useMemo<ToastContextValue>(
    () => ({ showToast, dismissToast }),
    [showToast, dismissToast],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </ToastContext.Provider>
  )
}

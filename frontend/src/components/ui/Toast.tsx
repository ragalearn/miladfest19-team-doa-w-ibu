import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { cn } from '@/lib/cn'

export type ToastVariant = 'success' | 'error' | 'warning' | 'info'

export interface ToastItem {
  id: string
  title: string
  description?: string
  variant: ToastVariant
}

const VARIANT_CLASSES: Record<ToastVariant, string> = {
  success: 'border-success/35 bg-surface text-navy',
  error: 'border-danger/35 bg-surface text-navy',
  warning: 'border-warning/35 bg-surface text-navy',
  info: 'border-blue/35 bg-surface text-navy',
}

function ToastIcon({ variant }: { variant: ToastVariant }) {
  switch (variant) {
    case 'success':
      return <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-success" aria-hidden="true" />
    case 'error':
      return <AlertCircle className="h-4.5 w-4.5 shrink-0 text-danger" aria-hidden="true" />
    case 'warning':
      return <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-warning" aria-hidden="true" />
    case 'info':
    default:
      return <Info className="h-4.5 w-4.5 shrink-0 text-blue" aria-hidden="true" />
  }
}

export function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: readonly ToastItem[]
  onDismiss: (id: string) => void
}) {
  return (
    <div
      aria-live="polite"
      aria-label="Notifikasi"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            role="status"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-md',
              VARIANT_CLASSES[toast.variant],
            )}
          >
            <ToastIcon variant={toast.variant} />
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-sm font-semibold text-navy">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-text-muted">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Tutup notifikasi"
              className="rounded p-1 text-text-muted transition-colors hover:bg-surface-muted hover:text-navy"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

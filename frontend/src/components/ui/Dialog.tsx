import * as DialogPrimitive from '@radix-ui/react-dialog'
import { AlertTriangle, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { Button } from './Button'

export interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  maxWidthClassName?: string
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  maxWidthClassName = 'max-w-lg',
}: DialogProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="fixed inset-0 z-50 bg-navy/40 backdrop-blur-[1px]"
              />
            </DialogPrimitive.Overlay>

            <DialogPrimitive.Content asChild>
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0, scale: 0.97, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97, y: 6 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className={cn(
                    'w-full rounded-xl border border-border bg-surface shadow-md focus:outline-none',
                    maxWidthClassName,
                  )}
                >
                  <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
                    <div className="space-y-1">
                      <DialogPrimitive.Title className="text-lg font-semibold text-navy">
                        {title}
                      </DialogPrimitive.Title>
                      {description && (
                        <DialogPrimitive.Description className="text-sm text-text-muted">
                          {description}
                        </DialogPrimitive.Description>
                      )}
                    </div>
                    <DialogPrimitive.Close asChild>
                      <button
                        type="button"
                        aria-label="Tutup dialog"
                        className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-surface-muted hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </DialogPrimitive.Close>
                  </div>

                  <div className="px-5 py-4 text-sm text-text">{children}</div>

                  {footer && (
                    <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border bg-surface-muted/45 px-5 py-3.5 rounded-b-xl">
                      {footer}
                    </div>
                  )}
                </motion.div>
              </div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  )
}

export interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'danger' | 'primary'
  isSubmitting?: boolean
  onConfirm: () => void | Promise<void>
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  tone = 'danger',
  isSubmitting = false,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isSubmitting) {
          onOpenChange(nextOpen)
        }
      }}
      title={title}
      description={description}
      maxWidthClassName="max-w-md"
      footer={
        <>
          <Button
            variant="secondary"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            isLoading={isSubmitting}
            onClick={() => {
              void onConfirm()
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3 rounded-lg border border-border bg-surface-muted/60 p-3.5 text-xs text-text-muted">
        <AlertTriangle
          className={cn(
            'mt-0.5 h-4 w-4 shrink-0',
            tone === 'danger' ? 'text-danger' : 'text-teal-strong',
          )}
          aria-hidden="true"
        />
        <span>
          Pastikan keputusan ini sudah sesuai sebelum dilanjutkan.
        </span>
      </div>
    </Dialog>
  )
}

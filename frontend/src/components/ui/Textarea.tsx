import { forwardRef, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error = false, rows = 4, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        rows={rows}
        aria-invalid={error || undefined}
        className={cn(
          'flex min-h-24 w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-text',
          'placeholder:text-text-muted/75 transition-colors duration-150',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong',
          'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-text-muted disabled:opacity-80',
          error
            ? 'border-danger focus-visible:outline-danger'
            : 'border-border-strong hover:border-navy/70',
          className,
        )}
        {...props}
      />
    )
  },
)

Textarea.displayName = 'Textarea'

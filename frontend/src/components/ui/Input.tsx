import { forwardRef, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error = false, type = 'text', ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        aria-invalid={error || undefined}
        className={cn(
          'flex h-10 w-full rounded-lg border bg-surface px-3.5 py-2 text-sm text-text',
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

Input.displayName = 'Input'

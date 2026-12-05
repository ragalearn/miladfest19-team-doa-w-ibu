import * as LabelPrimitive from '@radix-ui/react-label'
import { AlertCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface FormFieldProps {
  id: string
  label: string
  required?: boolean
  optional?: boolean
  helperText?: string
  error?: string
  children: ReactNode
  className?: string
}

export function FormField({
  id,
  label,
  required = false,
  optional = false,
  helperText,
  error,
  children,
  className,
}: FormFieldProps) {
  const helperId = helperText ? `${id}-helper` : undefined
  const errorId = error ? `${id}-error` : undefined

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-baseline justify-between gap-2">
        <LabelPrimitive.Root
          htmlFor={id}
          className="text-sm font-medium text-navy"
        >
          {label}
          {required && (
            <span className="ml-1 text-danger" aria-hidden="true">
              *
            </span>
          )}
        </LabelPrimitive.Root>
        {optional && !required && (
          <span className="text-xs text-text-muted">Opsional</span>
        )}
      </div>

      {helperText && (
        <p id={helperId} className="text-xs text-text-muted">
          {helperText}
        </p>
      )}

      <div>{children}</div>

      {error && (
        <p
          id={errorId}
          role="alert"
          className="flex items-start gap-1.5 text-xs font-medium text-danger"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  )
}

export interface ValidationSummaryProps {
  title?: string
  errors: string[]
  className?: string
}

export function ValidationSummary({
  title = 'Mohon periksa beberapa isian berikut:',
  errors,
  className,
}: ValidationSummaryProps) {
  if (errors.length === 0) {
    return null
  }

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={cn(
        'rounded-lg border border-danger/35 bg-danger-bg px-4 py-3 text-sm text-danger',
        className,
      )}
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold">{title}</p>
          <ul className="list-disc space-y-0.5 pl-4 text-xs">
            {errors.map((message, index) => (
              <li key={`${index}-${message}`}>{message}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

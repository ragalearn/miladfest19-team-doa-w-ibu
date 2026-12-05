import * as CheckboxPrimitive from '@radix-ui/react-checkbox'
import { Check } from 'lucide-react'
import { useId } from 'react'
import { cn } from '@/lib/cn'

export interface CheckboxProps {
  id?: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  label?: string
  description?: string
  disabled?: boolean
  error?: boolean
  className?: string
}

export function Checkbox({
  id,
  checked,
  onCheckedChange,
  label,
  description,
  disabled = false,
  error = false,
  className,
}: CheckboxProps) {
  const generatedId = useId()
  const controlId = id ?? generatedId

  return (
    <div className={cn('flex items-start gap-2.5', className)}>
      <CheckboxPrimitive.Root
        id={controlId}
        checked={checked}
        onCheckedChange={(state) => onCheckedChange(state === true)}
        disabled={disabled}
        className={cn(
          'mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border bg-surface transition-colors duration-150',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong',
          'data-[state=checked]:border-teal-strong data-[state=checked]:bg-teal-strong data-[state=checked]:text-white',
          'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-60',
          error ? 'border-danger' : 'border-border-strong hover:border-navy',
        )}
      >
        <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
          <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>

      {(label || description) && (
        <div className="space-y-0.5 leading-snug">
          {label && (
            <label
              htmlFor={controlId}
              className={cn(
                'block text-sm font-medium text-text',
                disabled ? 'cursor-not-allowed text-text-muted' : 'cursor-pointer',
              )}
            >
              {label}
            </label>
          )}
          {description && (
            <p className="text-xs text-text-muted">{description}</p>
          )}
        </div>
      )}
    </div>
  )
}

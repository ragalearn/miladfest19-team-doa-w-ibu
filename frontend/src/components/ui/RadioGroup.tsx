import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import { useId } from 'react'
import { cn } from '@/lib/cn'

export interface RadioOption {
  value: string
  label: string
  description?: string
  disabled?: boolean
}

export interface RadioGroupProps {
  value: string
  onValueChange: (value: string) => void
  options: readonly RadioOption[]
  name?: string
  orientation?: 'vertical' | 'horizontal'
  variant?: 'default' | 'card'
  disabled?: boolean
  ariaLabel?: string
  className?: string
}

export function RadioGroup({
  value,
  onValueChange,
  options,
  name,
  orientation = 'vertical',
  variant = 'default',
  disabled = false,
  ariaLabel,
  className,
}: RadioGroupProps) {
  const baseId = useId()

  return (
    <RadioGroupPrimitive.Root
      value={value}
      onValueChange={onValueChange}
      name={name}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        'flex gap-2.5',
        orientation === 'vertical' ? 'flex-col' : 'flex-row flex-wrap',
        className,
      )}
    >
      {options.map((option) => {
        const optionId = `${baseId}-${option.value}`
        const isDisabled = Boolean(disabled || option.disabled)
        const isSelected = value === option.value

        return (
          <label
            key={option.value}
            htmlFor={optionId}
            className={cn(
              'flex items-start gap-2.5 transition-colors duration-150',
              variant === 'card' &&
                'rounded-lg border px-3.5 py-2.5 bg-surface',
              variant === 'card' && isSelected
                ? 'border-teal-strong bg-teal-bg/45'
                : variant === 'card'
                  ? 'border-border hover:border-border-strong'
                  : '',
              isDisabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
            )}
          >
            <RadioGroupPrimitive.Item
              id={optionId}
              value={option.value}
              disabled={isDisabled}
              className={cn(
                'mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong',
                'data-[state=checked]:border-teal-strong',
              )}
            >
              <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
                <span className="h-2.5 w-2.5 rounded-full bg-teal-strong" />
              </RadioGroupPrimitive.Indicator>
            </RadioGroupPrimitive.Item>
            <div className="space-y-0.5 leading-snug">
              <span className="block text-sm font-medium text-text">
                {option.label}
              </span>
              {option.description && (
                <span className="block text-xs text-text-muted">
                  {option.description}
                </span>
              )}
            </div>
          </label>
        )
      })}
    </RadioGroupPrimitive.Root>
  )
}

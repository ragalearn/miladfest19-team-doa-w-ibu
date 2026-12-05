import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface StepItem {
  id: string
  label: string
  description?: string
}

export interface StepperProps {
  steps: readonly StepItem[]
  currentStepIndex: number
  onStepClick?: (index: number) => void
  className?: string
}

export function Stepper({
  steps,
  currentStepIndex,
  onStepClick,
  className,
}: StepperProps) {
  return (
    <nav aria-label="Tahapan pengisian" className={cn('w-full', className)}>
      <ol className="grid gap-3 sm:grid-cols-2 lg:flex lg:items-center lg:justify-between lg:gap-4">
        {steps.map((step, index) => {
          const isCompleted = index < currentStepIndex
          const isCurrent = index === currentStepIndex
          const canClick = Boolean(onStepClick && index <= currentStepIndex)

          const content = (
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors',
                  isCompleted && 'border-teal-strong bg-teal-strong text-white',
                  isCurrent && 'border-teal-strong bg-teal-bg text-teal-strong',
                  !isCompleted &&
                    !isCurrent &&
                    'border-border-strong bg-surface text-text-muted',
                )}
              >
                {isCompleted ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </span>
              <div className="text-left">
                <p
                  className={cn(
                    'text-sm font-medium',
                    isCurrent || isCompleted ? 'text-navy' : 'text-text-muted',
                  )}
                >
                  {step.label}
                </p>
                {step.description && (
                  <p className="text-xs text-text-muted">{step.description}</p>
                )}
              </div>
            </div>
          )

          return (
            <li
              key={step.id}
              aria-current={isCurrent ? 'step' : undefined}
              className="flex-1 rounded-lg border border-border bg-surface p-3 lg:border-0 lg:bg-transparent lg:p-0"
            >
              {canClick ? (
                <button
                  type="button"
                  onClick={() => onStepClick?.(index)}
                  className="w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
                >
                  {content}
                </button>
              ) : (
                content
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

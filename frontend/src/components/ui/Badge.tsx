import { cva, type VariantProps } from 'class-variance-authority'
import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium leading-5',
  {
    variants: {
      tone: {
        neutral: 'border-border bg-neutral-bg text-neutral',
        teal: 'border-teal/25 bg-teal-bg text-teal-strong',
        blue: 'border-blue/25 bg-blue-bg text-blue-strong',
        success: 'border-success/25 bg-success-bg text-success',
        warning: 'border-warning/25 bg-warning-bg text-warning',
        danger: 'border-danger/25 bg-danger-bg text-danger',
      },
    },
    defaultVariants: {
      tone: 'neutral',
    },
  },
)

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />
}

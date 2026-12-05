import * as TabsPrimitive from '@radix-ui/react-tabs'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface TabItem {
  value: string
  label: string
  content: ReactNode
  badge?: string | number
  disabled?: boolean
}

export interface TabsProps {
  items: readonly TabItem[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  ariaLabel?: string
  className?: string
}

export function Tabs({
  items,
  value,
  defaultValue,
  onValueChange,
  ariaLabel = 'Navigasi tab',
  className,
}: TabsProps) {
  const initialDefault = defaultValue ?? items[0]?.value

  return (
    <TabsPrimitive.Root
      value={value}
      defaultValue={value === undefined ? initialDefault : undefined}
      onValueChange={onValueChange}
      className={cn('w-full', className)}
    >
      <TabsPrimitive.List
        aria-label={ariaLabel}
        className="flex flex-wrap gap-1 border-b border-border"
      >
        {items.map((item) => (
          <TabsPrimitive.Trigger
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            className={cn(
              'relative inline-flex items-center gap-2 border-b-2 border-transparent px-4 py-2.5 text-sm font-medium text-text-muted transition-colors',
              'hover:text-navy',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong',
              'data-[state=active]:border-teal-strong data-[state=active]:text-navy',
              'disabled:pointer-events-none disabled:opacity-50',
              'cursor-pointer',
            )}
          >
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span className="rounded-md bg-neutral-bg px-1.5 py-0.5 text-xs text-text-muted">
                {item.badge}
              </span>
            )}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>

      {items.map((item) => (
        <TabsPrimitive.Content
          key={item.value}
          value={item.value}
          className="pt-4 focus-visible:outline-none"
        >
          {item.content}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  )
}

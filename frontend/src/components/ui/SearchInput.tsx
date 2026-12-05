import { Search, X } from 'lucide-react'
import type { FormEvent } from 'react'
import { cn } from '@/lib/cn'
import { Button } from './Button'
import { Input } from './Input'

export interface SearchInputProps {
  id?: string
  value: string
  onChange: (value: string) => void
  onSubmit?: () => void
  label?: string
  placeholder?: string
  buttonLabel?: string
  disabled?: boolean
  className?: string
}

export function SearchInput({
  id = 'careerpath-search',
  value,
  onChange,
  onSubmit,
  label = 'Cari profesi atau kata kunci',
  placeholder = 'Cari profesi, misalnya Analis Data atau Perawat...',
  buttonLabel = 'Cari',
  disabled = false,
  className,
}: SearchInputProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit?.()
  }

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      className={cn('flex flex-col gap-2 sm:flex-row sm:items-end', className)}
    >
      <div className="flex-1 space-y-1.5">
        <label htmlFor={id} className="block text-sm font-medium text-navy">
          {label}
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
          <Input
            id={id}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            className="pr-9 pl-10"
          />
          {value.length > 0 && !disabled && (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label="Bersihkan kata kunci pencarian"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-text-muted hover:bg-surface-muted hover:text-navy"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {onSubmit && (
        <Button type="submit" disabled={disabled} className="sm:shrink-0">
          {buttonLabel}
        </Button>
      )}
    </form>
  )
}

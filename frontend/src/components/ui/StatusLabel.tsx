import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Circle,
  Clock,
  Eye,
  FileEdit,
  Globe,
  HelpCircle,
  PlayCircle,
  XCircle,
} from 'lucide-react'
import {
  STATUS_DEFINITIONS,
  type CareerPathStatusKey,
  type StatusDefinition,
  type StatusIconName,
  type StatusTone,
} from '@/config/status'
import { cn } from '@/lib/cn'

const TONE_CLASSES: Record<StatusTone, string> = {
  success: 'border-success/30 bg-success-bg text-success',
  warning: 'border-warning/30 bg-warning-bg text-warning',
  danger: 'border-danger/30 bg-danger-bg text-danger',
  info: 'border-blue/30 bg-blue-bg text-blue-strong',
  neutral: 'border-border bg-neutral-bg text-neutral',
}

function renderStatusIcon(icon: StatusIconName) {
  const props = { className: 'h-3.5 w-3.5 shrink-0', 'aria-hidden': true as const }
  switch (icon) {
    case 'check-circle-2':
      return <CheckCircle2 {...props} />
    case 'alert-triangle':
      return <AlertTriangle {...props} />
    case 'x-circle':
      return <XCircle {...props} />
    case 'help-circle':
      return <HelpCircle {...props} />
    case 'clock':
      return <Clock {...props} />
    case 'file-edit':
      return <FileEdit {...props} />
    case 'eye':
      return <Eye {...props} />
    case 'globe':
      return <Globe {...props} />
    case 'archive':
      return <Archive {...props} />
    case 'play-circle':
      return <PlayCircle {...props} />
    case 'circle':
    default:
      return <Circle {...props} />
  }
}

export interface StatusLabelProps {
  status: string
  title?: string
  className?: string
}

const NEUTRAL_DEFINITION: StatusDefinition = {
  label: 'Tidak Diketahui',
  tone: 'neutral',
  icon: 'circle',
  description: 'Status tidak tersedia atau tidak dikenal.',
}

/**
 * Normalize status key from backend (lowercase) or frontend (title case)
 * into STATUS_DEFINITIONS key format.
 */
function normalizeStatusKey(status: string): string {
  if (!status || typeof status !== 'string') return ''

  const upper = status.charAt(0).toUpperCase() + status.slice(1).toLowerCase()
  return upper
}

function resolveDefinition(status: string): StatusDefinition {
  // Try original key first (title case / multi-word Indonesian statuses)
  const original = STATUS_DEFINITIONS[status as CareerPathStatusKey]
  if (original) return original

  // Fall back to normalized key (lowercase backend status -> title case)
  const normalized = normalizeStatusKey(status)
  const def = STATUS_DEFINITIONS[normalized as CareerPathStatusKey]
  return def ?? NEUTRAL_DEFINITION
}

/**
 * Accessible status indicator.
 * Always pairs an outline icon + text label (never conveys status by color alone).
 */
export function StatusLabel({ status, title, className }: StatusLabelProps) {
  const def = resolveDefinition(status)
  const displayTitle = title ?? def.description

  return (
    <span
      title={displayTitle}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium leading-5 whitespace-nowrap',
        TONE_CLASSES[def.tone],
        className,
      )}
    >
      {renderStatusIcon(def.icon)}
      <span>{def.label}</span>
    </span>
  )
}

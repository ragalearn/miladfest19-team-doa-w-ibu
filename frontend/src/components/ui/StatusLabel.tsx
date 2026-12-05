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
  status: CareerPathStatusKey
  title?: string
  className?: string
}

/**
 * Accessible status indicator.
 * Always pairs an outline icon + text label (never conveys status by color alone).
 */
export function StatusLabel({ status, title, className }: StatusLabelProps) {
  const def = STATUS_DEFINITIONS[status]

  return (
    <span
      title={title ?? def.description}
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

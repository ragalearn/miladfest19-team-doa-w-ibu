import { NoticeBanner } from '@/components/ui'

export interface ApiIntegrationHoldBannerProps {
  frameCode: string
  holdSummary: string
  contractNotes?: string
}

/**
 * Displays an explicit, truthful "API integration pending (HOLD)" notice
 * for FE-02 Admin A11-A20 frames awaiting final backend contract/runtime.
 */
export function ApiIntegrationHoldBanner({
  frameCode,
  holdSummary,
  contractNotes,
}: ApiIntegrationHoldBannerProps) {
  return (
    <NoticeBanner
      tone="info"
      title={`API Integration Pending (${frameCode} — HOLD)`}
      description={
        contractNotes ? `${holdSummary} ${contractNotes}` : holdSummary
      }
    />
  )
}

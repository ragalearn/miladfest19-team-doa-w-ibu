import { Suspense, lazy } from 'react'
import { LoadingState } from '@/components/ui/States'

const DesignSystemBoard = lazy(() =>
  import('./DesignSystemPage').then((mod) => ({
    default: mod.DesignSystemPage,
  })),
)

export function LazyDesignSystemPage() {
  return (
    <Suspense fallback={<LoadingState title="Memuat Design System Board..." />}>
      <DesignSystemBoard />
    </Suspense>
  )
}

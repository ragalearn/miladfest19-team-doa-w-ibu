import { useEffect } from 'react'
import Lenis from 'lenis'
import { useReducedMotionPreference } from './useReducedMotionPreference'

/**
 * Selective smooth scrolling via Lenis.
 * Disabled automatically when user prefers reduced motion or on non-browser/test environments.
 * Never enabled globally across admin or dense form screens.
 */
export function useSelectiveSmoothScroll(enabled: boolean): void {
  const prefersReducedMotion = useReducedMotionPreference()

  useEffect(() => {
    if (!enabled || prefersReducedMotion || typeof window === 'undefined') {
      return
    }

    const lenis = new Lenis({
      duration: 0.9,
      smoothWheel: true,
    })

    let rafId = 0
    const raf = (time: number) => {
      lenis.raf(time)
      rafId = window.requestAnimationFrame(raf)
    }

    rafId = window.requestAnimationFrame(raf)

    return () => {
      window.cancelAnimationFrame(rafId)
      lenis.destroy()
    }
  }, [enabled, prefersReducedMotion])
}

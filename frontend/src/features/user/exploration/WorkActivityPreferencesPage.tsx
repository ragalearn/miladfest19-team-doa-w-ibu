import { ArrowRight } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { userApi } from '@/api'
import {
  Breadcrumb,
  Button,
  Checkbox,
  NoticeBanner,
  Skeleton,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import { cn } from '@/lib/cn'
import {
  loadExplorationDraft,
  saveExplorationDraft,
} from './explorationDraftStorage'
import {
  UNKNOWN_PREFERENCE_VALUE,
  WORK_ACTIVITY_OPTIONS,
  type WorkActivityOption,
} from './workActivityOptions'

export function WorkActivityPreferencesPage() {
  const navigate = useNavigate()
  const prefersReducedMotion = useReducedMotionPreference()

  const [selectedPreferences, setSelectedPreferences] = useState<string[]>(
    () => loadExplorationDraft().activity_preferences,
  )
  const [isPrefilling, setIsPrefilling] = useState(
    () => !loadExplorationDraft().has_edited_preferences,
  )
  const [prefillWarning, setPrefillWarning] = useState(false)

  useEffect(() => {
    const draft = loadExplorationDraft()
    if (draft.has_edited_preferences) {
      return
    }

    const controller = new AbortController()
    void (async () => {
      try {
        const res = await userApi.getProfile(controller.signal)
        if (controller.signal.aborted) {
          return
        }
        const profilePrefs = res.data?.work_preferences ?? []
        if (profilePrefs.length > 0) {
          const validValues = new Set(WORK_ACTIVITY_OPTIONS.map((o) => o.value))
          const filtered = profilePrefs.filter((item) => validValues.has(item))
          const normalized = filtered.includes(UNKNOWN_PREFERENCE_VALUE)
            ? [UNKNOWN_PREFERENCE_VALUE]
            : filtered
          setSelectedPreferences(normalized)
          saveExplorationDraft({
            activity_preferences: normalized,
          })
        }
      } catch {
        if (!controller.signal.aborted) {
          // Soft warning: users can still pick preferences locally even if profile fetch fails.
          setPrefillWarning(true)
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsPrefilling(false)
        }
      }
    })()

    return () => controller.abort()
  }, [])

  const handleToggleOption = (option: WorkActivityOption, checked: boolean) => {
    setSelectedPreferences((prev) => {
      let next: string[]
      if (option.isUnknown) {
        next = checked ? [UNKNOWN_PREFERENCE_VALUE] : []
      } else if (checked) {
        const withoutUnknown = prev.filter((item) => item !== UNKNOWN_PREFERENCE_VALUE)
        next = withoutUnknown.includes(option.value)
          ? withoutUnknown
          : [...withoutUnknown, option.value]
      } else {
        next = prev.filter((item) => item !== option.value)
      }

      saveExplorationDraft({
        activity_preferences: next,
        has_edited_preferences: true,
      })
      return next
    })
  }

  const handleContinue = () => {
    saveExplorationDraft({
      activity_preferences: selectedPreferences,
      has_edited_preferences: true,
    })
    navigate(ROUTES.APP_EXPLORATION_FILTER)
  }

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: 'easeOut' }}
      className="space-y-6"
    >
      <Breadcrumb
        items={[
          { label: 'Kamu Mau Jadi Apa?', to: ROUTES.APP_HOME },
          { label: 'Preferensi aktivitas' },
        ]}
      />

      <header className="space-y-2">
        <h1 className="break-words text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          Aktivitas apa yang kamu sukai?
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-text-muted sm:text-base">
          Pilih satu atau lebih. Tidak ada jawaban yang salah; pilihan ini hanya
          membantu menyaring bidang, bukan membatasi.
        </p>
      </header>

      {prefillWarning && (
        <NoticeBanner
          tone="info"
          title="Preferensi tersimpan di profil belum termuat"
          description="Kamu tetap bisa langsung memilih aktivitas di bawah ini."
        />
      )}

      {isPrefilling ? (
        <div
          className="grid gap-3.5 sm:grid-cols-2"
          aria-busy="true"
          aria-label="Memuat preferensi aktivitas"
        >
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-22 rounded-xl" />
          ))}
        </div>
      ) : (
        <fieldset className="space-y-4">
          <legend className="sr-only">Pilihan preferensi aktivitas kerja</legend>
          <div className="grid gap-3.5 sm:grid-cols-2">
            {WORK_ACTIVITY_OPTIONS.map((option) => {
              const isSelected = selectedPreferences.includes(option.value)
              const inputId = `u03-activity-${option.value.toLowerCase().replace(/\s+/g, '-')}`

              return (
                <label
                  key={option.value}
                  htmlFor={inputId}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors duration-150',
                    isSelected
                      ? 'border-teal bg-teal-bg shadow-xs'
                      : 'border-border bg-surface hover:border-border-strong',
                  )}
                >
                  <Checkbox
                    id={inputId}
                    checked={isSelected}
                    onCheckedChange={(checked) =>
                      handleToggleOption(option, checked)
                    }
                    className="pt-0.5"
                  />
                  <div className="min-w-0 space-y-1">
                    <span className="block text-sm font-semibold text-navy">
                      {option.title}
                    </span>
                    <span className="block text-xs leading-relaxed text-text-muted sm:text-sm">
                      {option.description}
                    </span>
                  </div>
                </label>
              )
            })}
          </div>
        </fieldset>
      )}

      <p className="text-xs text-text-muted">
        Memilih &quot;Belum tahu&quot; akan mengosongkan pilihan lain.
      </p>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button type="button" variant="primary" onClick={handleContinue}>
          <span>Lanjut</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button asChild variant="secondary">
          <Link to={ROUTES.APP_HOME}>Kembali</Link>
        </Button>
      </div>
    </motion.div>
  )
}

import { motion } from 'motion/react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiClientError, getFieldError, normalizeUnknownError, userApi } from '@/api'
import { useAuth } from '@/app/useAuth'
import { useToast } from '@/app/useToast'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  ErrorState,
  FormField,
  Input,
  LoadingState,
  Select,
  ValidationSummary,
  type SelectOption,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import type { UserProfileDto } from '@/types'

/**
 * TODO(API-OD-07): Replace temporary onboarding select options once
 * BE-01/BE-02 ratify shared education_status and age_range master enums.
 */
const EDUCATION_STATUS_OPTIONS: readonly SelectOption[] = [
  { value: 'SMA / SMK', label: 'SMA / SMK' },
  { value: 'D3', label: 'D3' },
  { value: 'D4 / S1', label: 'D4 / S1' },
  { value: 'S2 / Profesi', label: 'S2 / Profesi' },
  { value: 'Sedang menempuh pendidikan', label: 'Sedang menempuh pendidikan' },
  { value: 'Lainnya', label: 'Lainnya' },
]

const AGE_RANGE_NONE_VALUE = '__none__'

const AGE_RANGE_OPTIONS: readonly SelectOption[] = [
  { value: AGE_RANGE_NONE_VALUE, label: 'Tidak diisi (opsional)' },
  { value: '18-21 tahun', label: '18–21 tahun' },
  { value: '22-25 tahun', label: '22–25 tahun' },
  { value: '26-30 tahun', label: '26–30 tahun' },
  { value: '31-40 tahun', label: '31–40 tahun' },
  { value: '> 40 tahun', label: '> 40 tahun' },
]

interface OnboardingFormState {
  display_name: string
  education_status: string
  field_of_study: string
  age_range: string
  location: string
}

export function InitialOnboardingPage() {
  const { user, refreshUser } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const prefersReducedMotion = useReducedMotionPreference()

  const [form, setForm] = useState<OnboardingFormState>({
    display_name: user?.display_name ?? '',
    education_status: '',
    field_of_study: '',
    age_range: '',
    location: '',
  })
  const [existingProfile, setExistingProfile] = useState<UserProfileDto | null>(null)
  const [reloadNonce, setReloadNonce] = useState(0)
  const [isLoadingProfile, setIsLoadingProfile] = useState(true)
  const [loadError, setLoadError] = useState<ApiClientError | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [summaryErrors, setSummaryErrors] = useState<string[]>([])

  const fallbackDisplayName = user?.display_name ?? ''

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      try {
        const response = await userApi.getProfile(controller.signal)
        if (controller.signal.aborted) {
          return
        }
        const profile = response.data
        setExistingProfile(profile)
        setForm({
          display_name: profile?.display_name || fallbackDisplayName || '',
          education_status: profile?.education_status ?? '',
          field_of_study: profile?.field_of_study ?? '',
          age_range: profile?.age_range ?? '',
          location: profile?.location ?? '',
        })
      } catch (error) {
        if (controller.signal.aborted) {
          return
        }
        const normalized = normalizeUnknownError(error)
        // New registered users may not have a profile record yet (404).
        if (normalized.status === 404) {
          setForm((prev) => ({
            ...prev,
            display_name: prev.display_name || fallbackDisplayName || '',
          }))
        } else {
          setLoadError(normalized)
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingProfile(false)
        }
      }
    })()
    return () => controller.abort()
  }, [fallbackDisplayName, reloadNonce])

  const handleRetryLoad = () => {
    setIsLoadingProfile(true)
    setLoadError(null)
    setReloadNonce((n) => n + 1)
  }

  const clearFieldError = (field: keyof OnboardingFormState) => {
    setFieldErrors((prev) => {
      if (!prev[field]) {
        return prev
      }
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const validateClient = (): boolean => {
    const errors: Record<string, string> = {}
    if (!form.display_name.trim()) {
      errors.display_name = 'Nama tampilan wajib diisi.'
    }
    if (!form.education_status.trim()) {
      errors.education_status = 'Pilih pendidikan terakhir atau status saat ini.'
    }
    if (!form.field_of_study.trim()) {
      errors.field_of_study = 'Jurusan atau bidang wajib diisi.'
    }
    setFieldErrors(errors)
    setSummaryErrors(Object.values(errors))
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!validateClient()) {
      return
    }

    setIsSubmitting(true)
    setSummaryErrors([])

    const ageRangeValue =
      form.age_range && form.age_range !== AGE_RANGE_NONE_VALUE
        ? form.age_range
        : null

    try {
      await userApi.updateProfile({
        ...(existingProfile ?? {}),
        display_name: form.display_name.trim(),
        education_status: form.education_status,
        field_of_study: form.field_of_study.trim(),
        age_range: ageRangeValue,
        location: form.location.trim() ? form.location.trim() : null,
      })

      try {
        await refreshUser()
      } catch {
        // Non-blocking: profile is already saved even if /me refresh fails.
      }

      showToast({
        variant: 'success',
        title: 'Profil awal tersimpan',
        description: 'Selamat datang di CareerPath. Kamu dapat melengkapinya kapan saja.',
      })
      navigate(ROUTES.APP_HOME)
    } catch (error) {
      const normalized = normalizeUnknownError(error)
      const nextFieldErrors: Record<string, string> = {}
      for (const field of [
        'display_name',
        'education_status',
        'field_of_study',
        'age_range',
        'location',
      ] as const) {
        const msg = getFieldError(normalized.errors, field)
        if (msg) {
          nextFieldErrors[field] = msg
        }
      }
      setFieldErrors(nextFieldErrors)

      const backendMessages = Object.values(normalized.errors).flat()
      setSummaryErrors(
        backendMessages.length > 0 ? backendMessages : [normalized.message],
      )
      showToast({
        variant: 'error',
        title: 'Gagal menyimpan profil awal',
        description: normalized.message,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoadingProfile) {
    return (
      <div className="mx-auto max-w-xl">
        <LoadingState
          title="Menyiapkan onboarding..."
          description="Memuat informasi dasar akun Anda."
        />
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <ErrorState
          title="Data awal profil belum dapat dimuat"
          message={loadError.message}
          requestId={loadError.request_id}
          onRetry={handleRetryLoad}
          secondaryAction={
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.APP_HOME}>Lewati dulu</Link>
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: 'easeOut' }}
      className="mx-auto max-w-xl"
    >
      <Card>
        <CardHeader className="space-y-2 p-6 pb-0 sm:p-8 sm:pb-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-strong">
            LANGKAH 1 DARI 1
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-[26px]">
            Ceritakan sedikit tentang dirimu
          </h1>
          <CardDescription className="text-sm leading-relaxed text-text-muted">
            Cukup tiga hal ini. Sisanya bisa kamu lengkapi nanti, kapan saja.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <ValidationSummary errors={summaryErrors} />

            <FormField
              id="u01-display-name"
              label="Nama tampilan"
              required
              helperText="Nama ini tampil di dashboard kamu."
              error={fieldErrors.display_name}
            >
              <Input
                id="u01-display-name"
                name="display_name"
                value={form.display_name}
                onChange={(event) => {
                  setForm((prev) => ({ ...prev, display_name: event.target.value }))
                  clearFieldError('display_name')
                }}
                placeholder="Contoh: Rina"
                error={Boolean(fieldErrors.display_name)}
                autoComplete="name"
                disabled={isSubmitting}
              />
            </FormField>

            <FormField
              id="u01-education-status"
              label="Pendidikan terakhir atau status"
              required
              error={fieldErrors.education_status}
            >
              <Select
                id="u01-education-status"
                ariaLabel="Pendidikan terakhir atau status"
                value={form.education_status}
                onValueChange={(value) => {
                  setForm((prev) => ({ ...prev, education_status: value }))
                  clearFieldError('education_status')
                }}
                options={EDUCATION_STATUS_OPTIONS}
                placeholder="Pilih pendidikan atau status"
                error={Boolean(fieldErrors.education_status)}
                disabled={isSubmitting}
              />
            </FormField>

            <FormField
              id="u01-field-of-study"
              label="Jurusan atau bidang"
              required
              error={fieldErrors.field_of_study}
            >
              <Input
                id="u01-field-of-study"
                name="field_of_study"
                value={form.field_of_study}
                onChange={(event) => {
                  setForm((prev) => ({ ...prev, field_of_study: event.target.value }))
                  clearFieldError('field_of_study')
                }}
                placeholder="Contoh: Keperawatan"
                error={Boolean(fieldErrors.field_of_study)}
                disabled={isSubmitting}
              />
            </FormField>

            <section
              aria-label="Informasi opsional"
              className="space-y-4 rounded-xl border border-border bg-surface-muted/75 p-4 sm:p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-strong">
                Opsional
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  id="u01-age-range"
                  label="Rentang usia"
                  optional
                  error={fieldErrors.age_range}
                >
                  <Select
                    id="u01-age-range"
                    ariaLabel="Rentang usia"
                    value={form.age_range}
                    onValueChange={(value) => {
                      setForm((prev) => ({
                        ...prev,
                        age_range: value === AGE_RANGE_NONE_VALUE ? '' : value,
                      }))
                      clearFieldError('age_range')
                    }}
                    options={AGE_RANGE_OPTIONS}
                    placeholder="Pilih rentang"
                    error={Boolean(fieldErrors.age_range)}
                    disabled={isSubmitting}
                  />
                </FormField>

                <FormField
                  id="u01-location"
                  label="Wilayah"
                  optional
                  error={fieldErrors.location}
                >
                  <Input
                    id="u01-location"
                    name="location"
                    value={form.location}
                    onChange={(event) => {
                      setForm((prev) => ({ ...prev, location: event.target.value }))
                      clearFieldError('location')
                    }}
                    placeholder="Contoh: Pekanbaru, Riau"
                    error={Boolean(fieldErrors.location)}
                    disabled={isSubmitting}
                  />
                </FormField>
              </div>
            </section>

            <p className="text-xs text-text-muted">
              Kami tidak meminta NIK atau data sensitif lainnya.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                type="submit"
                variant="primary"
                isLoading={isSubmitting}
                loadingText="Menyimpan..."
              >
                Simpan dan Lanjut
              </Button>
              <Button asChild variant="secondary" disabled={isSubmitting}>
                <Link to={ROUTES.APP_HOME}>Lewati dulu</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  )
}

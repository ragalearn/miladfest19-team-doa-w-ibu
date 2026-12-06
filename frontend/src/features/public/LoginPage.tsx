import { motion } from 'motion/react'
import { AlertCircle, ArrowLeft, Eye, EyeOff } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  flattenValidationErrors,
  getFieldError,
  normalizeUnknownError,
} from '@/api'
import { useAuth } from '@/app/useAuth'
import {
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  FormField,
  Input,
  NoticeBanner,
  ValidationSummary,
} from '@/components/ui'
import { ROUTES, resolvePostAuthPath } from '@/config/routes'
import type { ValidationErrors } from '@/types/api'

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/

function validateLoginFields(email: string, password: string): ValidationErrors {
  const errors: ValidationErrors = {}
  const trimmedEmail = email.trim()

  if (!trimmedEmail) {
    errors.email = ['Email wajib diisi.']
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = ['Format email tidak valid.']
  }

  if (!password) {
    errors.password = ['Password wajib diisi.']
  }

  return errors
}

/**
 * P06 — Login (/masuk).
 * Uses Sanctum Personal Access Token (Bearer in sessionStorage) via AuthContext -> authApi.login.
 * Provides accessible field-level + summary validation, safe error handling without account enumeration,
 * loading indicator, and role-based post-login navigation (user -> U02 /app, admin -> A01 /admin).
 */
export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({})
  const [formError, setFormError] = useState<{
    message: string
    requestId: string | null
  } | null>(null)

  const redirectNotice =
    location.state &&
    typeof location.state === 'object' &&
    'from' in location.state &&
    typeof (location.state as { from?: unknown }).from === 'string'

  const emailError = getFieldError(fieldErrors, 'email')
  const passwordError = getFieldError(fieldErrors, 'password')
  const summaryErrors = flattenValidationErrors(fieldErrors)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) {
      return
    }

    const clientErrors = validateLoginFields(email, password)
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      setFormError(null)
      return
    }

    setFieldErrors({})
    setFormError(null)
    setIsSubmitting(true)

    try {
      const authenticatedUser = await login({
        email: email.trim(),
        password,
        device_name: 'careerpath-web',
      })

      const targetPath = resolvePostAuthPath(
        authenticatedUser.role,
        location.state,
      )
      navigate(targetPath, { replace: true })
    } catch (err: unknown) {
      const apiError = normalizeUnknownError(err)

      if (
        apiError.kind === 'validation' &&
        Object.keys(apiError.errors).length > 0
      ) {
        setFieldErrors(apiError.errors)
        setFormError(null)
      } else if (apiError.kind === 'unauthenticated') {
        setFormError({
          message: 'Email atau password tidak sesuai.',
          requestId: apiError.request_id,
        })
      } else if (apiError.kind === 'rate_limited') {
        const retryNote = apiError.retry_after
          ? ` Coba lagi setelah ${apiError.retry_after} detik.`
          : ' Tunggu sebentar sebelum mencoba lagi.'
        setFormError({
          message: `Terlalu banyak percobaan masuk.${retryNote}`,
          requestId: apiError.request_id,
        })
      } else {
        setFormError({
          message: apiError.message,
          requestId: apiError.request_id,
        })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumb
          items={[
            { label: 'Beranda', to: ROUTES.HOME },
            { label: 'Masuk' },
          ]}
        />

        <Link
          to={ROUTES.HOME}
          className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-teal-strong hover:text-teal-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Beranda</span>
        </Link>
      </div>

      <motion.section
        aria-labelledby="p06-heading"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="mx-auto w-full max-w-md pt-2"
      >
        <Card>
          <CardHeader className="space-y-2 p-6 pb-0 sm:p-8 sm:pb-0">
            <h1
              id="p06-heading"
              className="text-2xl font-bold leading-tight text-navy"
            >
              Masuk ke CareerPath
            </h1>
            <CardDescription className="text-sm leading-relaxed text-text-muted">
              Masuk dengan akun Anda untuk mengakses eksplorasi preferensi,
              pencocokan karier, dan roadmap belajar personal.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 p-6 sm:p-8 sm:pt-6">
            {redirectNotice && (
              <NoticeBanner
                tone="info"
                title="Masuk diperlukan untuk melanjutkan"
                description="Silakan masuk dengan akun Anda agar dapat mengakses halaman yang dituju."
              />
            )}

            <ValidationSummary errors={summaryErrors} />

            {formError && (
              <div
                role="alert"
                aria-live="assertive"
                className="rounded-lg border border-danger/35 bg-danger-bg px-4 py-3 text-sm text-danger"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="font-medium">{formError.message}</p>
                    {formError.requestId && (
                      <p className="font-mono text-xs opacity-85">
                        ID Referensi: {formError.requestId}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <form
              onSubmit={(event) => {
                void handleSubmit(event)
              }}
              noValidate
              className="space-y-4"
            >
              <FormField
                id="login-email"
                label="Email"
                required
                error={emailError}
              >
                <Input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@contoh.id"
                  value={email}
                  error={Boolean(emailError)}
                  disabled={isSubmitting}
                  aria-describedby={emailError ? 'login-email-error' : undefined}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => {
                        const next = { ...prev }
                        delete next.email
                        return next
                      })
                    }
                  }}
                />
              </FormField>

              <FormField
                id="login-password"
                label="Password"
                required
                error={passwordError}
              >
                <div className="relative">
                  <Input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Masukkan password Anda"
                    value={password}
                    error={Boolean(passwordError)}
                    disabled={isSubmitting}
                    aria-describedby={
                      passwordError ? 'login-password-error' : undefined
                    }
                    className="pr-11"
                    onChange={(event) => {
                      setPassword(event.target.value)
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => {
                          const next = { ...prev }
                          delete next.password
                          return next
                        })
                      }
                    }}
                  />
                  <button
                    type="button"
                    aria-label={
                      showPassword
                        ? 'Sembunyikan password'
                        : 'Tampilkan password'
                    }
                    aria-pressed={showPassword}
                    disabled={isSubmitting}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1.5 text-text-muted transition-colors hover:bg-surface-muted hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong disabled:pointer-events-none disabled:opacity-50"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </FormField>

              <div className="pt-1">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  isLoading={isSubmitting}
                  loadingText="Memproses..."
                  disabled={isSubmitting}
                  className="w-full"
                >
                  Masuk
                </Button>
              </div>
            </form>

            <div className="border-t border-border pt-4 text-center text-sm text-text-muted">
              <p>
                Belum punya akun?{' '}
                <Link
                  to={ROUTES.REGISTER}
                  state={location.state}
                  className="rounded-sm font-medium text-teal-strong hover:text-teal-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
                >
                  Daftar sekarang
                </Link>
              </p>
              <p className="mt-2 text-xs">
                Ingin melihat katalog profesi tanpa akun?{' '}
                <Link
                  to={ROUTES.EXPLORE}
                  className="rounded-sm font-medium text-navy hover:text-teal-strong hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
                >
                  Jelajahi Karier
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.section>
    </div>
  )
}

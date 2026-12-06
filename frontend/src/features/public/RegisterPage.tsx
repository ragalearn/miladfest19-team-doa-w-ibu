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
import { ROUTES } from '@/config/routes'
import { getAuthToken } from '@/lib/storage'
import type { ValidationErrors } from '@/types/api'
import type { AuthUser } from '@/types/auth'

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/

function validateRegisterFields(values: {
  displayName: string
  email: string
  password: string
  passwordConfirmation: string
}): ValidationErrors {
  const errors: ValidationErrors = {}
  const trimmedName = values.displayName.trim()
  const trimmedEmail = values.email.trim()

  if (!trimmedName) {
    errors.display_name = ['Nama wajib diisi.']
  } else if (trimmedName.length > 100) {
    errors.display_name = ['Nama maksimal 100 karakter.']
  }

  if (!trimmedEmail) {
    errors.email = ['Email wajib diisi.']
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = ['Format email tidak valid.']
  } else if (trimmedEmail.length > 255) {
    errors.email = ['Email maksimal 255 karakter.']
  }

  if (!values.password) {
    errors.password = ['Password wajib diisi.']
  } else if (values.password.length < 8) {
    errors.password = ['Password minimal 8 karakter.']
  }

  if (!values.passwordConfirmation) {
    errors.password_confirmation = ['Konfirmasi password wajib diisi.']
  } else if (values.passwordConfirmation !== values.password) {
    errors.password_confirmation = ['Konfirmasi password tidak cocok.']
  }

  return errors
}

/**
 * P07 — Register (/daftar).
 * Registers a CareerPath user with minimum fields via AuthContext -> authApi.register.
 * Handles both account-only registration (201 user summary without token, prompting login on /masuk)
 * and token-issuing registration (storing Sanctum Bearer token in sessionStorage -> U01 /app/onboarding).
 */
export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [showPasswordConfirmation, setShowPasswordConfirmation] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({})
  const [formError, setFormError] = useState<{
    message: string
    requestId: string | null
  } | null>(null)
  const [registeredUser, setRegisteredUser] = useState<AuthUser | null>(null)

  const displayNameError = getFieldError(fieldErrors, 'display_name')
  const emailError = getFieldError(fieldErrors, 'email')
  const passwordError = getFieldError(fieldErrors, 'password')
  const passwordConfirmationError = getFieldError(
    fieldErrors,
    'password_confirmation',
  )
  const summaryErrors = flattenValidationErrors(fieldErrors)

  const clearFieldError = (field: string) => {
    if (!fieldErrors[field]) {
      return
    }
    setFieldErrors((prev) => {
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) {
      return
    }

    const clientErrors = validateRegisterFields({
      displayName,
      email,
      password,
      passwordConfirmation,
    })

    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      setFormError(null)
      return
    }

    setFieldErrors({})
    setFormError(null)
    setIsSubmitting(true)

    try {
      const createdUser = await register({
        display_name: displayName.trim(),
        email: email.trim(),
        password,
        password_confirmation: passwordConfirmation,
      })

      setPassword('')
      setPasswordConfirmation('')

      // Token-issuing contract proceeds to U01 Onboarding; account-only 201 prompts explicit Login
      if (getAuthToken()) {
        navigate(ROUTES.APP_ONBOARDING, { replace: true })
        return
      }

      setRegisteredUser(createdUser)
    } catch (err: unknown) {
      const apiError = normalizeUnknownError(err)

      if (
        apiError.kind === 'validation' &&
        Object.keys(apiError.errors).length > 0
      ) {
        // Backend 'confirmed' rule emits validation error under 'password'
        setFieldErrors(apiError.errors)
        setFormError(null)
      } else if (apiError.kind === 'conflict') {
        setFormError({
          message: apiError.message,
          requestId: apiError.request_id,
        })
      } else if (apiError.kind === 'rate_limited') {
        const retryNote = apiError.retry_after
          ? ` Coba lagi setelah ${apiError.retry_after} detik.`
          : ' Tunggu sebentar sebelum mencoba lagi.'
        setFormError({
          message: `Terlalu banyak percobaan pendaftaran.${retryNote}`,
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
            { label: 'Daftar' },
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
        aria-labelledby="p07-heading"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="mx-auto w-full max-w-md pt-2"
      >
        <Card>
          <CardHeader className="space-y-2 p-6 pb-0 sm:p-8 sm:pb-0">
            <h1
              id="p07-heading"
              className="text-2xl font-bold leading-tight text-navy"
            >
              Buat Akun CareerPath
            </h1>
            <CardDescription className="text-sm leading-relaxed text-text-muted">
              Lengkapi informasi dasar di bawah ini untuk membuat akun pengguna
              dan mulai menyimpan profesi serta analisis kesiapanmu.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 p-6 sm:p-8 sm:pt-6">
            {registeredUser ? (
              <div className="space-y-5">
                <NoticeBanner
                  tone="success"
                  title="Akun berhasil didaftarkan"
                  description={`Akun atas nama ${registeredUser.display_name} (${registeredUser.email}) siap digunakan. Silakan masuk untuk melanjutkan ke ruang karier Anda.`}
                />

                <Button
                  asChild
                  variant="primary"
                  size="lg"
                  className="w-full"
                >
                  <Link to={ROUTES.LOGIN} state={location.state}>
                    Masuk ke CareerPath
                  </Link>
                </Button>
              </div>
            ) : (
              <>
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
                    id="register-display-name"
                    label="Nama tampilan"
                    required
                    error={displayNameError}
                  >
                    <Input
                      id="register-display-name"
                      name="display_name"
                      type="text"
                      autoComplete="name"
                      maxLength={100}
                      placeholder="Contoh: Rina Pratama"
                      value={displayName}
                      error={Boolean(displayNameError)}
                      disabled={isSubmitting}
                      aria-describedby={
                        displayNameError
                          ? 'register-display-name-error'
                          : undefined
                      }
                      onChange={(event) => {
                        setDisplayName(event.target.value)
                        clearFieldError('display_name')
                      }}
                    />
                  </FormField>

                  <FormField
                    id="register-email"
                    label="Email"
                    required
                    error={emailError}
                  >
                    <Input
                      id="register-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      maxLength={255}
                      placeholder="nama@contoh.id"
                      value={email}
                      error={Boolean(emailError)}
                      disabled={isSubmitting}
                      aria-describedby={
                        emailError ? 'register-email-error' : undefined
                      }
                      onChange={(event) => {
                        setEmail(event.target.value)
                        clearFieldError('email')
                      }}
                    />
                  </FormField>

                  <FormField
                    id="register-password"
                    label="Password"
                    required
                    helperText="Minimal 8 karakter."
                    error={passwordError}
                  >
                    <div className="relative">
                      <Input
                        id="register-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Buat password minimal 8 karakter"
                        value={password}
                        error={Boolean(passwordError)}
                        disabled={isSubmitting}
                        aria-describedby={
                          passwordError
                            ? 'register-password-error'
                            : 'register-password-helper'
                        }
                        className="pr-11"
                        onChange={(event) => {
                          setPassword(event.target.value)
                          clearFieldError('password')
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

                  <FormField
                    id="register-password-confirmation"
                    label="Konfirmasi password"
                    required
                    error={passwordConfirmationError}
                  >
                    <div className="relative">
                      <Input
                        id="register-password-confirmation"
                        name="password_confirmation"
                        type={showPasswordConfirmation ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Ulangi password Anda"
                        value={passwordConfirmation}
                        error={Boolean(passwordConfirmationError)}
                        disabled={isSubmitting}
                        aria-describedby={
                          passwordConfirmationError
                            ? 'register-password-confirmation-error'
                            : undefined
                        }
                        className="pr-11"
                        onChange={(event) => {
                          setPasswordConfirmation(event.target.value)
                          clearFieldError('password_confirmation')
                        }}
                      />
                      <button
                        type="button"
                        aria-label={
                          showPasswordConfirmation
                            ? 'Sembunyikan konfirmasi password'
                            : 'Tampilkan konfirmasi password'
                        }
                        aria-pressed={showPasswordConfirmation}
                        disabled={isSubmitting}
                        onClick={() =>
                          setShowPasswordConfirmation((prev) => !prev)
                        }
                        className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1.5 text-text-muted transition-colors hover:bg-surface-muted hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong disabled:pointer-events-none disabled:opacity-50"
                      >
                        {showPasswordConfirmation ? (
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
                      loadingText="Mendaftarkan akun..."
                      disabled={isSubmitting}
                      className="w-full"
                    >
                      Daftar
                    </Button>
                  </div>
                </form>

                <div className="border-t border-border pt-4 text-center text-sm text-text-muted">
                  <p>
                    Sudah punya akun?{' '}
                    <Link
                      to={ROUTES.LOGIN}
                      state={location.state}
                      className="rounded-sm font-medium text-teal-strong hover:text-teal-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
                    >
                      Masuk
                    </Link>
                  </p>
                  <p className="mt-2 text-xs">
                    Ingin melihat daftar profesi tanpa mendaftar?{' '}
                    <Link
                      to={ROUTES.EXPLORE}
                      className="rounded-sm font-medium text-navy hover:text-teal-strong hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-strong"
                    >
                      Jelajahi Karier
                    </Link>
                  </p>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </motion.section>
    </div>
  )
}

import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/app/useAuth'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'

interface ExplorationMethodItem {
  id: string
  title: string
  description: string
  actionLabel: string
  to: string
  state?: Record<string, string>
}

interface MainFeatureItem {
  id: string
  title: string
  description: string
  supportingText: string
}

const WORKFLOW_STEPS: readonly string[] = [
  'Jelajahi profesi tanpa login',
  'Daftar dan isi profil singkat',
  'Lihat profesi yang relevan dan alasannya',
  'Susun roadmap belajar langkah demi langkah',
] as const

const MAIN_FEATURES: readonly MainFeatureItem[] = [
  {
    id: 'kamu-mau-jadi-apa',
    title: 'Kamu Mau Jadi Apa?',
    description:
      'Jelajahi bidang dan profesi lewat preferensi aktivitas. Tidak ada skor kecocokan; kamu bebas melihat banyak pilihan.',
    supportingText: 'Analisis personal membutuhkan akun.',
  },
  {
    id: 'kamu-bisa-jadi-apa',
    title: 'Kamu Bisa Jadi Apa?',
    description:
      'Cocokkan pendidikan, skill, pengalaman, dan minatmu dengan profesi. Setiap hasil disertai alasan dan syarat yang masih perlu dipenuhi.',
    supportingText: 'Analisis personal membutuhkan akun.',
  },
] as const

/**
 * P01 — Public Landing Page.
 * Editorial layout using FE01-00 shared primitives and tokens without decorative graphics.
 */
export function LandingPage() {
  const { isAuthenticated, user } = useAuth()

  const preferencesTarget =
    isAuthenticated && user?.role === 'user'
      ? ROUTES.APP_EXPLORATION_PREFERENCES
      : ROUTES.LOGIN

  const explorationMethods: readonly ExplorationMethodItem[] = [
    {
      id: 'by-field',
      title: 'Telusuri per bidang',
      description:
        'Mulai dari bidang yang kamu kenal, lalu masuk ke subbidang dan kelompok profesi.',
      actionLabel: 'Telusuri bidang →',
      to: ROUTES.EXPLORE,
    },
    {
      id: 'by-name',
      title: 'Cari nama profesi',
      description:
        'Sudah punya gambaran? Cari profesi langsung dan baca penjelasan lengkapnya.',
      actionLabel: 'Buka daftar profesi →',
      to: ROUTES.PROFESSIONS,
    },
    {
      id: 'by-preference',
      title: 'Mulai dari preferensi',
      description:
        'Pilih jenis aktivitas yang kamu sukai, termasuk jika kamu belum tahu. Butuh akun.',
      actionLabel: 'Masuk untuk memulai →',
      to: preferencesTarget,
      state:
        preferencesTarget === ROUTES.LOGIN
          ? { from: ROUTES.APP_EXPLORATION_PREFERENCES }
          : undefined,
    },
  ]

  return (
    <div className="space-y-12 pb-4 sm:space-y-14">
      {/* Hero */}
      <motion.section
        aria-labelledby="p01-hero-heading"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="rounded-xl border border-border bg-surface px-6 py-8 sm:px-10 sm:py-12"
      >
        <div className="max-w-2xl space-y-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-strong">
            PLATFORM EKSPLORASI DAN PENGEMBANGAN KARIER
          </p>

          <h1
            id="p01-hero-heading"
            className="text-3xl font-bold leading-tight text-navy sm:text-[36px] sm:leading-[1.2]"
          >
            Kenali profesi yang cocok
            <br className="hidden sm:inline" /> untukmu, lalu tahu langkah
            <br className="hidden sm:inline" /> berikutnya.
          </h1>

          <p className="text-base leading-relaxed text-text">
            CareerPath membantu kamu menjelajahi profesi lintas bidang, memahami
            skill dan pendidikan yang dibutuhkan, dan menyusun langkah belajar
            yang jelas.
          </p>

          <div className="flex flex-col items-start gap-2.5 pt-1 sm:flex-row sm:items-center sm:gap-4">
            <Button asChild variant="primary" size="lg">
              <Link to={ROUTES.PROFESSIONS}>Jelajahi Profesi</Link>
            </Button>
            <p className="text-sm text-text-muted">
              Tanpa perlu masuk untuk mulai menjelajah.
            </p>
          </div>
        </div>
      </motion.section>

      {/* Section 1 — Tiga cara menjelajah */}
      <section aria-labelledby="p01-explore-heading" className="space-y-5">
        <h2
          id="p01-explore-heading"
          className="text-2xl font-semibold text-navy sm:text-[28px] sm:leading-snug"
        >
          Tiga cara menjelajah
        </h2>

        <div className="grid gap-5 md:grid-cols-3">
          {explorationMethods.map((method) => (
            <Card key={method.id} interactive className="flex flex-col justify-between">
              <CardHeader className="space-y-2 pb-4">
                <CardTitle className="text-lg font-semibold text-navy sm:text-[20px]">
                  {method.title}
                </CardTitle>
                <p className="text-sm leading-relaxed text-text-muted">
                  {method.description}
                </p>
              </CardHeader>
              <CardContent className="pt-0">
                <Link
                  to={method.to}
                  state={method.state}
                  className="inline-flex items-center rounded-sm text-sm font-medium text-teal-strong transition-colors hover:text-teal-hover hover:underline"
                >
                  {method.actionLabel}
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Section 2 — Dua fitur utama */}
      <section aria-labelledby="p01-features-heading" className="space-y-5">
        <h2
          id="p01-features-heading"
          className="text-2xl font-semibold text-navy sm:text-[28px] sm:leading-snug"
        >
          Dua fitur utama
        </h2>

        <div className="grid gap-5 md:grid-cols-2">
          {MAIN_FEATURES.map((feature) => (
            <Card key={feature.id} className="flex flex-col justify-between">
              <CardHeader className="space-y-2.5 pb-4">
                <CardTitle className="text-lg font-semibold text-navy sm:text-[20px]">
                  {feature.title}
                </CardTitle>
                <p className="text-sm leading-relaxed text-text">
                  {feature.description}
                </p>
              </CardHeader>
              <CardContent className="border-t border-border/70 pt-3.5 text-xs font-medium text-text-muted">
                {feature.supportingText}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Section 3 — Cara kerja */}
      <section aria-labelledby="p01-workflow-heading" className="space-y-5">
        <h2
          id="p01-workflow-heading"
          className="text-2xl font-semibold text-navy sm:text-[28px] sm:leading-snug"
        >
          Cara kerja
        </h2>

        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((step, index) => (
            <li
              key={step}
              className="flex items-start gap-3 rounded-xl border border-border bg-surface p-5 sm:flex-col sm:gap-2.5"
            >
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface-muted text-xs font-semibold text-navy"
              >
                {index + 1}
              </span>
              <p className="text-sm font-medium leading-snug text-navy">
                {step}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

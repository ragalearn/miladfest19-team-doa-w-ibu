import { ArrowRight, BookmarkCheck, Compass, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ForbiddenState,
  NotFoundState,
  NoticeBanner,
} from '@/components/ui'
import {
  FRAME_INVENTORY,
  ROUTES,
  type FrameMeta,
} from '@/config/routes'
import { useSelectiveSmoothScroll } from '@/hooks/useSelectiveSmoothScroll'

/**
 * P01 Landing Page Foundation Shell.
 * Selective Lenis smooth scroll enabled on P01 (disabled automatically under prefers-reduced-motion).
 * Single solid primary CTA ("Jelajahi Profesi") per screen rule.
 */
export function LandingFoundationPage() {
  useSelectiveSmoothScroll(true)

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="rounded-xl border border-border bg-surface p-6 sm:p-10">
        <div className="max-w-3xl space-y-5">
          <Badge tone="teal">Eksplorasi & Pengembangan Karier</Badge>
          <h1 className="text-3xl font-bold tracking-tight text-navy sm:text-4xl">
            Kenali Pilihan Profesi dan Peta Kesiapan Karier Anda Secara Terarah
          </h1>
          <p className="text-base text-text-muted">
            CareerPath membantu Anda memahami berbagai profesi lintas bidang,
            membandingkan kesesuaian profil dengan alasan yang transparan, serta
            menyusun langkah pengembangan skill dan pendidikan.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button asChild variant="primary" size="lg">
              <Link to={ROUTES.PROFESSIONS}>
                <span>Jelajahi Profesi</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link to={ROUTES.EXPLORE}>Telusuri Bidang Karier</Link>
            </Button>
          </div>
          <p className="text-xs text-text-muted">
            Informasi profesi tersedia tanpa wajib masuk. CareerPath bukan
            portal lowongan kerja dan tidak menjamin hasil penerimaan kerja.
          </p>
        </div>
      </section>

      {/* Two Main Feature Doors */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold text-navy">
            Dua Jalur Utama di CareerPath
          </h2>
          <p className="text-sm text-text-muted">
            Mulai dari rasa ingin tahu bidang pekerjaan atau mencocokkan profil
            yang sudah Anda miliki.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <Card interactive>
            <CardHeader>
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-teal-bg text-teal-strong">
                <Compass className="h-5 w-5" aria-hidden="true" />
              </div>
              <CardTitle>Kamu Mau Jadi Apa?</CardTitle>
              <CardDescription>
                Eksplorasi bidang pekerjaan berdasarkan preferensi aktivitas dan
                taksonomi profesi tanpa skor kecocokan personal.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <Button asChild variant="secondary" size="sm">
                <Link to={ROUTES.EXPLORE}>Mulai Telusuri Bidang</Link>
              </Button>
            </CardContent>
          </Card>

          <Card interactive>
            <CardHeader>
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-blue-bg text-blue-strong">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </div>
              <CardTitle>Kamu Bisa Jadi Apa?</CardTitle>
              <CardDescription>
                Pencocokan profil pendidikan, skill, pengalaman, dan minat untuk
                menemukan profesi yang relevan beserta alasannya.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <Button asChild variant="secondary" size="sm">
                <Link to={ROUTES.REGISTER}>Buat Akun untuk Analisis</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* How It Works */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-navy">Cara Kerja Singkat</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-strong">
                Langkah 1
              </p>
              <CardTitle className="text-base">Kenali Profesi Secara Utuh</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-text-muted">
              Pelajari aktivitas kerja, syarat wajib vs relevan, lingkungan kerja,
              serta sumber informasi yang terverifikasi.
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-strong">
                Langkah 2
              </p>
              <CardTitle className="text-base">Pahami Kesiapan & Skill Gap</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-text-muted">
              Data yang belum Anda isi tetap dicatat sebagai Belum Ada Informasi,
              bukan dianggap tidak memiliki kemampuan.
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-strong">
                Langkah 3
              </p>
              <CardTitle className="text-base">Susun Langkah Pengembangan</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-text-muted">
              Ikuti rekomendasi jalur pendidikan, latihan skill, serta tahapan
              roadmap pengembangan karier yang terstruktur.
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  )
}

export function FoundationRouteShell({ frameCode }: { frameCode: string }) {
  const frame: FrameMeta | undefined = FRAME_INVENTORY.find(
    (item) => item.code === frameCode,
  )

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="teal">{frame?.code ?? frameCode}</Badge>
            <Badge tone="neutral">{frame?.area.toUpperCase() ?? 'APP'}</Badge>
            <Badge tone="blue">Owner: {frame?.owner ?? 'FE-01'}</Badge>
          </div>
          <CardTitle className="pt-1 text-2xl">
            {frame?.name ?? `Halaman ${frameCode}`}
          </CardTitle>
          <CardDescription>
            {frame?.summary ??
              'Shell fondasi route FE01-00 siap diisi implementasi fitur pada fase berikutnya.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <NoticeBanner
            tone="info"
            title="Fondasi Route Terdaftar"
            description={`Route terdaftar (${frame?.path ?? '-'}) dan telah terhubung ke layout, provider, serta guard akses bersama. Implementasi fitur penuh mengikuti pembagian tugas FE-01 / FE-02.`}
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.HOME}>Ke Beranda</Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link to={ROUTES.PROFESSIONS}>Daftar Profesi</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link to={ROUTES.APP_HOME}>
                <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                <span>Ruang Pengguna</span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export function ForbiddenPage() {
  return (
    <div className="py-6">
      <ForbiddenState />
    </div>
  )
}

export function NotFoundPage() {
  return (
    <div className="py-6">
      <NotFoundState />
    </div>
  )
}

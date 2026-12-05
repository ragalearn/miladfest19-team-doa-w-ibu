import { BookmarkCheck } from 'lucide-react'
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

import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useToast } from '@/app/useToast'
import {
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  ErrorState,
  FormField,
  LoadingState,
  NoticeBanner,
  ResponsiveDataTable,
  SearchInput,
  Select,
  Textarea,
  type BadgeProps,
  type DataColumn,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import { formatDateWib } from '@/lib/formatDate'
import type { AccountStatus, AdminUserDto, UserRole } from '@/types'
import { ApiIntegrationHoldBanner } from '../components/ApiIntegrationHoldBanner'

export interface AdminUsersPageProps {
  initialUsers?: AdminUserDto[]
  isLoading?: boolean
  errorMessage?: string | null
  onRetry?: () => void
}

const ROLE_FILTER_OPTIONS = [
  { value: 'all', label: 'Semua role' },
  { value: 'user', label: 'User' },
  { value: 'admin', label: 'Admin' },
]

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'Semua status' },
  { value: 'active', label: 'Aktif' },
  { value: 'inactive', label: 'Nonaktif' },
  { value: 'suspended', label: 'Ditangguhkan' },
]

type BadgeTone = NonNullable<BadgeProps['tone']>

const ACCOUNT_STATUS_META: Record<
  AccountStatus,
  { label: string; tone: BadgeTone }
> = {
  active: { label: 'Aktif', tone: 'success' },
  inactive: { label: 'Nonaktif', tone: 'neutral' },
  suspended: { label: 'Ditangguhkan', tone: 'warning' },
}

const ROLE_LABEL: Record<UserRole, string> = {
  user: 'User',
  admin: 'Admin',
}

export function AdminUsersPage({
  initialUsers = [],
  isLoading = false,
  errorMessage = null,
  onRetry,
}: AdminUsersPageProps) {
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()

  const [users] = useState<AdminUserDto[]>(initialUsers)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [detailUser, setDetailUser] = useState<AdminUserDto | null>(null)
  const [statusTargetUser, setStatusTargetUser] = useState<AdminUserDto | null>(
    null,
  )
  const [statusReason, setStatusReason] = useState('')
  const [holdMessage, setHoldMessage] = useState<string | null>(null)

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase()
    return users.filter((item) => {
      const matchSearch =
        !query ||
        item.display_name.toLowerCase().includes(query) ||
        item.email.toLowerCase().includes(query)
      const matchRole = roleFilter === 'all' || item.role === roleFilter
      const matchStatus = statusFilter === 'all' || item.status === statusFilter
      return matchSearch && matchRole && matchStatus
    })
  }, [roleFilter, search, statusFilter, users])

  const notifyApiPending = (actionLabel: string) => {
    const msg = `Aksi "${actionLabel}" belum mengirim perubahan ke backend karena integrasi A15 (/api/admin/users) berstatus HOLD menunggu dukungan filter query dan finalisasi kontrak dari backend.`
    setHoldMessage(msg)
    showToast({
      variant: 'info',
      title: 'API integration pending',
      description: msg,
    })
  }

  const columns: DataColumn<AdminUserDto>[] = [
    {
      key: 'name',
      header: 'Nama',
      cell: (row) => (
        <span className="font-medium text-navy">{row.display_name}</span>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      cell: (row) => <span className="text-sm text-text">{row.email}</span>,
    },
    {
      key: 'role',
      header: 'Role',
      cell: (row) => (
        <Badge tone={row.role === 'admin' ? 'blue' : 'neutral'}>
          {ROLE_LABEL[row.role]}
        </Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status akun',
      cell: (row) => {
        const meta = ACCOUNT_STATUS_META[row.status]
        return <Badge tone={meta.tone}>{meta.label}</Badge>
      },
    },
    {
      key: 'created_at',
      header: 'Dibuat',
      headerClassName: 'hidden lg:table-cell',
      cellClassName: 'hidden lg:table-cell',
      cell: (row) => (
        <span className="text-xs text-text-muted">
          {formatDateWib(row.created_at)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: (row) => {
        const nextActionLabel =
          row.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'
        return (
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setDetailUser(row)}
            >
              Detail
            </Button>
            <Button
              type="button"
              size="sm"
              variant={row.status === 'active' ? 'danger' : 'primary'}
              onClick={() => {
                setStatusReason('')
                setStatusTargetUser(row)
              }}
            >
              {nextActionLabel}
            </Button>
          </div>
        )
      },
    },
  ]

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
      className="space-y-6"
    >
      <div className="space-y-2">
        <Breadcrumb
          items={[
            { label: 'Admin', to: ROUTES.ADMIN_HOME },
            { label: 'Manajemen Pengguna' },
          ]}
        />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-navy">
              Manajemen Pengguna
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Lihat daftar akun terdaftar serta kelola aktivasi atau penonaktifan
              status akun sesuai kebijakan privasi CareerPath.
            </p>
          </div>
          <Badge tone="neutral">A15 • User Governance</Badge>
        </div>
      </div>

      <ApiIntegrationHoldBanner
        frameCode="A15"
        holdSummary="Daftar pengguna serta pembaruan status akun (/api/admin/users) berstatus HOLD menunggu runtime backend dan kontrak filter role/status."
      />

      <NoticeBanner
        tone="warning"
        title="Kebijakan privasi & kontrol akses"
        description="Halaman ini hanya menampilkan informasi akun minimum dan kontrol status Aktifkan/Nonaktifkan. Perubahan role akun secara langsung tidak tersedia di antarmuka ini dan setiap aksi dicatat ke Audit Log."
      />

      {holdMessage ? (
        <NoticeBanner
          tone="info"
          title="API integration pending"
          description={holdMessage}
        />
      ) : null}

      {isLoading ? (
        <LoadingState title="Memuat daftar pengguna..." />
      ) : errorMessage ? (
        <ErrorState
          title="Gagal memuat daftar pengguna"
          message={errorMessage}
          onRetry={onRetry}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Daftar Akun Pengguna</CardTitle>
            <CardDescription>
              Saring pengguna berdasarkan nama/email, role, atau status akun.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
              <div className="md:col-span-6">
                <SearchInput
                  id="admin-users-search"
                  label="Cari nama atau email"
                  value={search}
                  onChange={setSearch}
                  placeholder="Cari nama atau email..."
                />
              </div>
              <div className="md:col-span-3">
                <FormField id="filter-user-role" label="Role">
                  <Select
                    id="filter-user-role"
                    value={roleFilter}
                    onValueChange={setRoleFilter}
                    options={ROLE_FILTER_OPTIONS}
                    ariaLabel="Filter role pengguna"
                  />
                </FormField>
              </div>
              <div className="md:col-span-3">
                <FormField id="filter-user-status" label="Status akun">
                  <Select
                    id="filter-user-status"
                    value={statusFilter}
                    onValueChange={setStatusFilter}
                    options={STATUS_FILTER_OPTIONS}
                    ariaLabel="Filter status akun pengguna"
                  />
                </FormField>
              </div>
            </div>

            <ResponsiveDataTable
              columns={columns}
              data={filteredUsers}
              getRowKey={(row) => String(row.id)}
              caption="Daftar akun pengguna terdaftar"
              emptyMessage="Belum ada data pengguna ditampilkan. Daftar akun akan dimuat otomatis setelah integrasi endpoint GET /api/admin/users dibuka."
            />
          </CardContent>
        </Card>
      )}

      <Dialog
        open={detailUser !== null}
        onOpenChange={(open) => {
          if (!open) setDetailUser(null)
        }}
        title="Detail Akun Pengguna"
        description="Informasi akun minimum sesuai DTO kontrak CareerPath."
        footer={
          <Button
            type="button"
            variant="secondary"
            onClick={() => setDetailUser(null)}
          >
            Tutup
          </Button>
        }
      >
        {detailUser ? (
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-text-muted">Nama tampilan</dt>
              <dd className="font-medium text-navy">{detailUser.display_name}</dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Email</dt>
              <dd className="font-medium text-navy">{detailUser.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Role</dt>
              <dd className="font-medium text-navy">
                {ROLE_LABEL[detailUser.role]}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Status akun</dt>
              <dd className="mt-0.5">
                <Badge tone={ACCOUNT_STATUS_META[detailUser.status].tone}>
                  {ACCOUNT_STATUS_META[detailUser.status].label}
                </Badge>
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-text-muted">Terdaftar sejak</dt>
              <dd className="font-medium text-navy">
                {formatDateWib(detailUser.created_at)}
              </dd>
            </div>
          </dl>
        ) : null}
      </Dialog>

      <Dialog
        open={statusTargetUser !== null}
        onOpenChange={(open) => {
          if (!open) setStatusTargetUser(null)
        }}
        title={
          statusTargetUser?.status === 'active'
            ? 'Nonaktifkan akun ini?'
            : 'Aktifkan akun ini?'
        }
        description={
          statusTargetUser
            ? `Konfirmasi perubahan status untuk ${statusTargetUser.display_name} (${statusTargetUser.email}).`
            : undefined
        }
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setStatusTargetUser(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant={
                statusTargetUser?.status === 'active' ? 'danger' : 'primary'
              }
              onClick={() => {
                const actionLabel =
                  statusTargetUser?.status === 'active'
                    ? 'Nonaktifkan akun'
                    : 'Aktifkan akun'
                setStatusTargetUser(null)
                notifyApiPending(actionLabel)
              }}
            >
              {statusTargetUser?.status === 'active'
                ? 'Konfirmasi Nonaktifkan'
                : 'Konfirmasi Aktifkan'}
            </Button>
          </>
        }
      >
        <FormField
          id="user-status-reason"
          label="Alasan perubahan status (opsional)"
          helperText="Jika backend mendukung alasan audit, catatan ini akan menyertai permintaan perubahan status."
        >
          <Textarea
            id="user-status-reason"
            value={statusReason}
            onChange={(e) => setStatusReason(e.target.value)}
            placeholder="Contoh: Permintaan peninjauan keamanan atau verifikasi akun..."
            rows={3}
          />
        </FormField>
      </Dialog>
    </motion.div>
  )
}

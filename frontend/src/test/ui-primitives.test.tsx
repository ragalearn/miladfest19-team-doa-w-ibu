import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  ConfirmDialog,
  FormField,
  Input,
  ResponsiveDataTable,
  StatusLabel,
  type DataColumn,
} from '@/components/ui'

interface Row {
  id: string
  skill: string
  status: 'Sesuai' | 'Belum Ada Informasi' | 'Belum Dimiliki'
}

describe('Shared UI Primitives', () => {
  it('renders StatusLabel with distinct Unknown vs Belum Dimiliki labels', () => {
    render(
      <div>
        <StatusLabel status="Belum Ada Informasi" />
        <StatusLabel status="Belum Dimiliki" />
      </div>,
    )

    expect(screen.getByText('Belum Ada Informasi')).toBeInTheDocument()
    expect(screen.getByText('Belum Dimiliki')).toBeInTheDocument()
  })

  it('renders StatusLabel with lowercase status keys from backend', () => {
    render(
      <div>
        <StatusLabel status="draft" />
        <StatusLabel status="review" />
        <StatusLabel status="published" />
        <StatusLabel status="archived" />
      </div>,
    )

    expect(screen.getByText('Draft')).toBeInTheDocument()
    expect(screen.getByText('Review')).toBeInTheDocument()
    expect(screen.getByText('Published')).toBeInTheDocument()
    expect(screen.getByText('Archived')).toBeInTheDocument()
  })

  it('renders StatusLabel with title case status keys', () => {
    render(
      <div>
        <StatusLabel status="Draft" />
        <StatusLabel status="Review" />
        <StatusLabel status="Published" />
        <StatusLabel status="Archived" />
      </div>,
    )

    expect(screen.getByText('Draft')).toBeInTheDocument()
    expect(screen.getByText('Review')).toBeInTheDocument()
    expect(screen.getByText('Published')).toBeInTheDocument()
    expect(screen.getByText('Archived')).toBeInTheDocument()
  })

  it('renders StatusLabel with Approved status separate from Published', () => {
    render(
      <div>
        <StatusLabel status="approved" />
        <StatusLabel status="Published" />
      </div>,
    )

    expect(screen.getByText('Disetujui')).toBeInTheDocument()
    expect(screen.getByText('Published')).toBeInTheDocument()
  })

  it('renders neutral fallback for empty or unknown status without crashing', () => {
    render(
      <div>
        <StatusLabel status="" />
        <StatusLabel status="unknown-status" />
        <StatusLabel status={undefined as unknown as string} />
      </div>,
    )

    expect(screen.getAllByText('Tidak Diketahui').length).toBeGreaterThanOrEqual(3)
  })

  it('renders FormField label and inline validation error', () => {
    render(
      <FormField id="email-field" label="Email" required error="Email wajib diisi">
        <Input id="email-field" error defaultValue="" />
      </FormField>,
    )

    expect(screen.getByLabelText(/Email/)).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Email wajib diisi')
  })

  it('triggers ConfirmDialog confirm callback cleanly', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onOpenChange = vi.fn()

    render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Hapus Profesi Tersimpan"
        description="Profesi ini akan dihapus dari daftar tersimpan Anda."
        confirmLabel="Ya, Hapus"
        onConfirm={onConfirm}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Ya, Hapus' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('renders ResponsiveDataTable rows', () => {
    const columns: DataColumn<Row>[] = [
      { key: 'skill', header: 'Skill', cell: (r) => r.skill },
      { key: 'status', header: 'Status', cell: (r) => <StatusLabel status={r.status} /> },
    ]
    const rows: Row[] = [
      { id: '1', skill: 'SQL Dasar', status: 'Belum Ada Informasi' },
    ]

    render(
      <ResponsiveDataTable
        data={rows}
        columns={columns}
        getRowKey={(r) => r.id}
      />,
    )

    expect(screen.getAllByText('SQL Dasar').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Belum Ada Informasi').length).toBeGreaterThanOrEqual(1)
  })
})

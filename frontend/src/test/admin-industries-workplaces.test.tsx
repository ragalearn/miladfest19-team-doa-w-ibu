import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/Providers'
import { RequireAuth, RequireRole } from '@/app/guards'
import { ROUTES } from '@/config/routes'
import { AdminIndustriesWorkplacesPage } from '@/features/admin/AdminIndustriesWorkplacesPage'
import { ForbiddenPage } from '@/features/shared/FoundationPages'
import { AdminLayout } from '@/layouts'
import { setAuthToken, setStoredUser } from '@/lib/storage'
import type { IndustryDto, WorkplaceTypeDto } from '@/types/workplace'

const SAMPLE_INDUSTRIES: IndustryDto[] = [
  {
    id: 1,
    code: 'IN-01',
    name: 'Layanan kesehatan',
    description: 'Unit perawatan pasien dan fasilitas medis.',
    publication_status: 'Published',
  },
  {
    id: 2,
    code: 'IN-02',
    name: 'Teknologi informasi',
    description: null,
    publication_status: 'Draft',
  },
]

const SAMPLE_WORKPLACES: WorkplaceTypeDto[] = [
  {
    id: 10,
    industry_id: 1,
    code: 'WP-01',
    name: 'Rumah sakit',
    description: 'Layanan rawat inap dan instalasi gawat darurat.',
    publication_status: 'Published',
  },
]

function jsonResponse(
  data: unknown,
  status = 200,
  message = 'OK',
  errors: Record<string, string[]> = {},
  meta: Record<string, unknown> = {},
) {
  return new Response(
    JSON.stringify({
      data,
      message,
      errors,
      meta,
      request_id: 'req_test_a08',
    }),
    {
      status,
      headers: { 'Content-Type': 'application/json' },
    },
  )
}

function seedSession(role: 'admin' | 'user' = 'admin') {
  setAuthToken(`tok_${role}_a08`)
  setStoredUser({
    id: role === 'admin' ? 1 : 9,
    display_name: role === 'admin' ? 'Admin Kurator' : 'Pengguna Biasa',
    email: `${role}@contoh.id`,
    role,
    status: 'active',
  })
}

function renderA08(initialPath = '/admin/industri-tempat-kerja') {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path={ROUTES.LOGIN} element={<div>Halaman Login P06</div>} />
          <Route path={ROUTES.FORBIDDEN} element={<ForbiddenPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<RequireRole allowedRoles={['admin']} />}>
              <Route element={<AdminLayout />}>
                <Route
                  path={ROUTES.ADMIN_INDUSTRY_WORKPLACE}
                  element={<AdminIndustriesWorkplacesPage />}
                />
                <Route
                  path={ROUTES.ADMIN_WORKPLACE_MAPPING}
                  element={<div>Pemetaan A09</div>}
                />
                <Route path={ROUTES.ADMIN_REVIEW} element={<div>Antrean Review A14</div>} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  )
}

async function selectRadixOption(
  user: ReturnType<typeof userEvent.setup>,
  container: HTMLElement | Document,
  label: RegExp,
  optionText: RegExp,
) {
  const trigger =
    container instanceof Document
      ? screen.getByRole('combobox', { name: label })
      : within(container).getByRole('combobox', { name: label })
  await user.click(trigger)
  const listbox = await screen.findByRole('listbox')
  await user.click(within(listbox).getByRole('option', { name: optionText }))
}

beforeAll(() => {
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
  }
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false
  }
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => {}
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {}
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {}
  }
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('A08 — Industry & Workplace Management (/admin/industri-tempat-kerja)', () => {
  it('redirects guests to /masuk and blocks non-admin user with 403', async () => {
    const { unmount } = renderA08()
    expect(await screen.findByText('Halaman Login P06')).toBeInTheDocument()
    unmount()

    seedSession('user')
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({
        id: 9,
        display_name: 'Pengguna Biasa',
        email: 'user@contoh.id',
        role: 'user',
        status: 'active',
      }),
    )

    renderA08()
    expect(await screen.findByText('Akses Tidak Diizinkan')).toBeInTheDocument()
  })

  it('shows loading state and renders both Industries and Workplace Types tables without recruitment copy', async () => {
    seedSession('admin')
    let resolveInd!: (res: Response) => void
    const pendingInd = new Promise<Response>((res) => {
      resolveInd = res
    })

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input)
      if (url.endsWith('/api/me')) {
        return jsonResponse({
          id: 1,
          display_name: 'Admin Kurator',
          email: 'admin@contoh.id',
          role: 'admin',
          status: 'active',
        })
      }
      if (url.includes('/api/admin/industries') && url.includes('per_page=100')) {
        return jsonResponse(SAMPLE_INDUSTRIES)
      }
      if (url.includes('/api/admin/industries')) {
        return pendingInd
      }
      if (url.includes('/api/admin/workplace-types')) {
        return jsonResponse(SAMPLE_WORKPLACES, 200, 'OK', {}, {
          current_page: 1,
          per_page: 20,
          total: 1,
          last_page: 1,
        })
      }
      return jsonResponse([])
    })

    renderA08()
    expect(
      await screen.findByText(/Memuat master industri/i),
    ).toBeInTheDocument()

    resolveInd(
      jsonResponse(SAMPLE_INDUSTRIES, 200, 'OK', {}, {
        current_page: 1,
        per_page: 20,
        total: 2,
        last_page: 1,
      }),
    )

    expect(
      await screen.findByRole('heading', { name: 'Industri dan tempat kerja' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Informasi lingkungan kerja, bukan lowongan.'),
    ).toBeInTheDocument()
    expect(
      (await screen.findAllByText('Layanan kesehatan')).length,
    ).toBeGreaterThanOrEqual(2)
    expect(
      (await screen.findAllByText('Rumah sakit')).length,
    ).toBeGreaterThanOrEqual(1)
    expect(screen.queryByText(/rekrutmen|melamar/i)).not.toBeInTheDocument()
  })

  it('handles error state retry and search/industry/status URL filtering', async () => {
    seedSession('admin')
    let shouldFail = true
    const capturedUrls: string[] = []

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input)
      if (url.endsWith('/api/me')) {
        return jsonResponse({
          id: 1,
          display_name: 'Admin Kurator',
          email: 'admin@contoh.id',
          role: 'admin',
          status: 'active',
        })
      }
      if (
        url.includes('/api/admin/industries') ||
        url.includes('/api/admin/workplace-types')
      ) {
        capturedUrls.push(url)
        if (shouldFail) {
          return jsonResponse(null, 500, 'Gangguan server')
        }
        if (url.includes('/industries')) {
          return jsonResponse(SAMPLE_INDUSTRIES)
        }
        return jsonResponse(SAMPLE_WORKPLACES)
      }
      return jsonResponse([])
    })

    const user = userEvent.setup()
    renderA08()

    expect(
      await screen.findByText('Data industri dan tempat kerja belum dapat dimuat'),
    ).toBeInTheDocument()

    shouldFail = false
    await user.click(screen.getByRole('button', { name: /Coba Lagi/i }))

    expect(
      (await screen.findAllByText('Rumah sakit')).length,
    ).toBeGreaterThanOrEqual(1)

    await user.type(
      screen.getByPlaceholderText('Cari kode atau nama...'),
      'Rumah',
    )
    await user.click(screen.getByRole('button', { name: 'Terapkan' }))
    await waitFor(() => {
      expect(capturedUrls.some((u) => u.includes('search=Rumah'))).toBe(true)
    })

    await selectRadixOption(user, document, /Filter status/i, /^Published$/i)
    await waitFor(() => {
      expect(capturedUrls.some((u) => u.includes('status=Published'))).toBe(true)
    })
  })

  it('validates and creates Industry and Workplace Type with parent industry relation', async () => {
    seedSession('admin')
    const postedUrls: string[] = []
    const postedBodies: Array<Record<string, unknown>> = []

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input)
      const method = (init?.method ?? 'GET').toUpperCase()
      if (url.endsWith('/api/me')) {
        return jsonResponse({
          id: 1,
          display_name: 'Admin Kurator',
          email: 'admin@contoh.id',
          role: 'admin',
          status: 'active',
        })
      }
      if (
        (url.includes('/api/admin/industries') ||
          url.includes('/api/admin/workplace-types')) &&
        method === 'POST'
      ) {
        postedUrls.push(url)
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>
        postedBodies.push(body)
        if (postedUrls.length === 1) {
          return jsonResponse(null, 422, 'Kode sudah dipakai.', {
            code: ['Kode industri harus unik.'],
          })
        }
        return jsonResponse({ id: 99, ...body, publication_status: 'Draft' }, 201, 'Berhasil dibuat')
      }
      if (url.includes('/api/admin/industries')) {
        return jsonResponse(SAMPLE_INDUSTRIES)
      }
      if (url.includes('/api/admin/workplace-types')) {
        return jsonResponse(SAMPLE_WORKPLACES)
      }
      return jsonResponse([])
    })

    const user = userEvent.setup()
    renderA08()

    expect(
      (await screen.findAllByText('Layanan kesehatan')).length,
    ).toBeGreaterThanOrEqual(1)

    // Create Industry -> validation + 422 + success
    await user.click(screen.getByRole('button', { name: /^Tambah$/i }))
    const dialog1 = await screen.findByRole('dialog')
    await user.click(within(dialog1).getByRole('button', { name: /Simpan Data/i }))
    expect(await within(dialog1).findByText(/Kode wajib diisi\./i)).toBeInTheDocument()
    expect(within(dialog1).getByText(/Nama industri wajib diisi\./i)).toBeInTheDocument()

    await user.type(within(dialog1).getByLabelText(/^Kode/i), 'IN-03')
    await user.type(within(dialog1).getByLabelText(/Nama Industri/i), 'Pendidikan Tinggi')
    await user.click(within(dialog1).getByRole('button', { name: /Simpan Data/i }))
    expect(
      (await within(dialog1).findAllByText(/Kode industri harus unik\./i)).length,
    ).toBeGreaterThanOrEqual(1)

    await user.click(within(dialog1).getByRole('button', { name: /Simpan Data/i }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(postedUrls[1]).toContain('/api/admin/industries')

    // Create Workplace Type with required parent industry
    await user.click(screen.getByRole('button', { name: /Tambah Tempat Kerja/i }))
    const dialog2 = await screen.findByRole('dialog')
    await selectRadixOption(user, dialog2, /Industri Induk/i, /IN-01 — Layanan kesehatan/)
    await user.type(within(dialog2).getByLabelText(/^Kode/i), 'WP-02')
    await user.type(within(dialog2).getByLabelText(/Nama Jenis Tempat Kerja/i), 'Klinik Pratama')
    await user.click(within(dialog2).getByRole('button', { name: /Simpan Data/i }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(postedUrls[2]).toContain('/api/admin/workplace-types')
    expect(postedBodies[2]?.industry_id).toBe('1')
  })

  it('edits and archives workplace type with ConfirmDialog via PUT /workplace-types/{id}', async () => {
    seedSession('admin')
    const updatedBodies: Array<{ url: string; body: Record<string, unknown> }> = []

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input)
      const method = (init?.method ?? 'GET').toUpperCase()
      if (url.endsWith('/api/me')) {
        return jsonResponse({
          id: 1,
          display_name: 'Admin Kurator',
          email: 'admin@contoh.id',
          role: 'admin',
          status: 'active',
        })
      }
      if (url.includes('/api/admin/workplace-types/10') && method === 'PUT') {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>
        updatedBodies.push({ url, body })
        return jsonResponse({ ...SAMPLE_WORKPLACES[0], ...body }, 200, 'Diperbarui')
      }
      if (url.includes('/api/admin/industries')) {
        return jsonResponse(SAMPLE_INDUSTRIES)
      }
      if (url.includes('/api/admin/workplace-types')) {
        return jsonResponse(SAMPLE_WORKPLACES)
      }
      return jsonResponse([])
    })

    const user = userEvent.setup()
    renderA08()

    expect(
      (await screen.findAllByText('Rumah sakit')).length,
    ).toBeGreaterThanOrEqual(1)

    await user.click(screen.getAllByRole('button', { name: /Ubah tempat kerja Rumah sakit/i })[0])
    const editDialog = await screen.findByRole('dialog')
    const nameInput = within(editDialog).getByLabelText(/Nama Jenis Tempat Kerja/i)
    await user.clear(nameInput)
    await user.type(nameInput, 'Rumah Sakit Umum Daerah')
    await user.click(within(editDialog).getByRole('button', { name: /Simpan Perubahan/i }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(updatedBodies[0]?.body.name).toBe('Rumah Sakit Umum Daerah')

    await user.click(screen.getAllByRole('button', { name: /Arsipkan tempat kerja Rumah sakit/i })[0])
    expect(await screen.findByText('Arsipkan Data Lingkungan Kerja?')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Ya, Arsipkan/i }))

    await waitFor(() => {
      expect(screen.queryByText('Arsipkan Data Lingkungan Kerja?')).not.toBeInTheDocument()
    })
    expect(updatedBodies[1]?.body.publication_status).toBe('Archived')
  })
})

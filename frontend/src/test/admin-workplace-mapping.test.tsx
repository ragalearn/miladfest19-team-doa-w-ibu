import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/Providers'
import { RequireAuth, RequireRole } from '@/app/guards'
import { ROUTES } from '@/config/routes'
import { AdminWorkplaceMappingPage } from '@/features/admin/AdminWorkplaceMappingPage'
import { ForbiddenPage } from '@/features/shared/FoundationPages'
import { AdminLayout } from '@/layouts'
import { setAuthToken, setStoredUser } from '@/lib/storage'
import type { OccupationWorkplaceMappingDto } from '@/types/workplace'

const SAMPLE_MAPPINGS: OccupationWorkplaceMappingDto[] = [
  {
    id: 1,
    occupation_id: 10,
    workplace_type_id: 100,
    occupation_name: 'Perawat Klinis',
    workplace_type_name: 'Rumah sakit',
    industry_name: 'Layanan kesehatan',
    relevance_reason: 'Merawat pasien rawat inap dalam sistem shift.',
    activity_example: 'Pemantauan tanda vital pasien.',
    source_id: 50,
    source_name: 'SKKNI Keperawatan',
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
      request_id: 'req_test_a09',
    }),
    {
      status,
      headers: { 'Content-Type': 'application/json' },
    },
  )
}

function seedSession(role: 'admin' | 'user' = 'admin') {
  setAuthToken(`tok_${role}_a09`)
  setStoredUser({
    id: role === 'admin' ? 1 : 9,
    display_name: role === 'admin' ? 'Admin Kurator' : 'Pengguna Biasa',
    email: `${role}@contoh.id`,
    role,
    status: 'active',
  })
}

function renderA09(initialPath = '/admin/pemetaan-tempat-kerja') {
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
                  path={ROUTES.ADMIN_WORKPLACE_MAPPING}
                  element={<AdminWorkplaceMappingPage />}
                />
                <Route path={ROUTES.ADMIN_OCCUPATIONS} element={<div>Daftar Profesi A03</div>} />
                <Route path={ROUTES.ADMIN_INDUSTRY_WORKPLACE} element={<div>Industri A08</div>} />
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
  label: RegExp,
  optionText: RegExp,
) {
  const trigger = screen.getByRole('combobox', { name: label })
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

describe('A09 — Occupation-Workplace Mapping (/admin/pemetaan-tempat-kerja)', () => {
  it('redirects guests to /masuk and blocks non-admin user with 403', async () => {
    const { unmount } = renderA09()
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

    renderA09()
    expect(await screen.findByText('Akses Tidak Diizinkan')).toBeInTheDocument()
  })

  it('shows loading state and renders existing mappings table', async () => {
    seedSession('admin')
    let resolveMap!: (res: Response) => void
    const pendingMap = new Promise<Response>((res) => {
      resolveMap = res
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
      if (url.includes('/api/admin/occupation-workplace-mappings')) {
        return pendingMap
      }
      return jsonResponse([])
    })

    renderA09()
    expect(
      await screen.findByText(/Memuat pemetaan profesi dan tempat kerja/i),
    ).toBeInTheDocument()

    resolveMap(
      jsonResponse(SAMPLE_MAPPINGS, 200, 'OK', {}, {
        current_page: 1,
        per_page: 20,
        total: 1,
        last_page: 1,
      }),
    )

    expect(
      await screen.findByRole('heading', { name: 'Pemetaan profesi dan tempat kerja' }),
    ).toBeInTheDocument()
    expect(
      (await screen.findAllByText('Merawat pasien rawat inap dalam sistem shift.')).length,
    ).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('SKKNI Keperawatan').length).toBeGreaterThanOrEqual(1)
  })

  it('handles error state retry and URL-synced search/filter queries', async () => {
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
      if (url.includes('/api/admin/occupations')) {
        return jsonResponse([{ id: 10, code: 'PR-01', name: 'Perawat Klinis', slug: 'perawat-klinis', category: null, short_description: null, activity_summary: null, workplace_summary: null }])
      }
      if (url.includes('/api/admin/occupation-workplace-mappings')) {
        capturedUrls.push(url)
        if (shouldFail) return jsonResponse(null, 500, 'Gangguan server')
        return jsonResponse(SAMPLE_MAPPINGS, 200, 'OK', {}, {
          current_page: 1,
          per_page: 20,
          total: 25,
          last_page: 2,
        })
      }
      return jsonResponse([])
    })

    const user = userEvent.setup()
    renderA09()

    expect(
      await screen.findByText('Data pemetaan profesi dan tempat kerja belum dapat dimuat'),
    ).toBeInTheDocument()

    shouldFail = false
    await user.click(screen.getByRole('button', { name: /Coba Lagi/i }))

    expect(
      (await screen.findAllByText('Perawat Klinis')).length,
    ).toBeGreaterThanOrEqual(1)

    await user.type(
      screen.getByPlaceholderText(/Cari profesi, tempat kerja, atau relevansi/i),
      'Rumah sakit',
    )
    await user.click(screen.getByRole('button', { name: 'Terapkan' }))
    await waitFor(() => {
      expect(capturedUrls.some((u) => u.includes('search=Rumah+sakit') || u.includes('search=Rumah%20sakit'))).toBe(true)
    })

    await user.click(screen.getByRole('button', { name: /Halaman berikutnya/i }))
    await waitFor(() => {
      expect(capturedUrls.some((u) => u.includes('page=2'))).toBe(true)
    })
  })

  it('validates form, displays 422 server conflict, and creates mapping via POST /occupation-workplace-mappings', async () => {
    seedSession('admin')
    let postAttempt = 0
    const createdBodies: Array<Record<string, unknown>> = []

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
      if (url.includes('/api/admin/occupations')) {
        return jsonResponse([{ id: 10, code: 'PR-01', name: 'Perawat Klinis', slug: 'perawat-klinis', category: null, short_description: null, activity_summary: null, workplace_summary: null }])
      }
      if (url.includes('/api/admin/workplace-types')) {
        return jsonResponse([{ id: 100, industry_id: 1, industry_name: 'Layanan kesehatan', code: 'WP-01', name: 'Rumah sakit', description: null }])
      }
      if (url.includes('/api/admin/data-sources')) {
        return jsonResponse([{ id: 50, source_name: 'SKKNI Keperawatan', source_type: 'Standar', source_url: null, verified_at: null }])
      }
      if (url.includes('/api/admin/occupation-workplace-mappings') && method === 'POST') {
        postAttempt += 1
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>
        if (postAttempt === 1) {
          return jsonResponse(null, 422, 'Pemetaan sudah ada.', {
            workplace_type_id: ['Kombinasi profesi dan tempat kerja sudah terdaftar.'],
          })
        }
        createdBodies.push(body)
        return jsonResponse({ id: 9, ...body }, 201, 'Tersimpan')
      }
      return jsonResponse([])
    })

    const user = userEvent.setup()
    renderA09()

    expect(
      await screen.findByText('Belum ada pemetaan profesi dan tempat kerja'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Simpan Pemetaan/i }))
    expect(await screen.findByText(/Profesi wajib dipilih\./i)).toBeInTheDocument()
    expect(screen.getByText(/Jenis tempat kerja wajib dipilih\./i)).toBeInTheDocument()
    expect(screen.getByText(/Deskripsi relevansi wajib diisi\./i)).toBeInTheDocument()

    await selectRadixOption(user, /^Profesi/i, /PR-01 — Perawat Klinis/)
    await selectRadixOption(user, /^Tempat kerja/i, /Rumah sakit \(Layanan kesehatan\)/)
    await selectRadixOption(user, /^Sumber/i, /SKKNI Keperawatan/)
    await user.type(
      screen.getByLabelText(/Deskripsi relevansi/i),
      'Pelayanan asuhan langsung pada bangsal rumah sakit.',
    )

    await user.click(screen.getByRole('button', { name: /Simpan Pemetaan/i }))
    expect(
      (await screen.findAllByText(/Kombinasi profesi dan tempat kerja sudah terdaftar\./i)).length,
    ).toBeGreaterThanOrEqual(1)

    await user.click(screen.getByRole('button', { name: /Simpan Pemetaan/i }))
    expect(
      await screen.findByText('Pemetaan profesi dan tempat kerja berhasil disimpan.'),
    ).toBeInTheDocument()
    expect(createdBodies[0]?.occupation_id).toBe('10')
    expect(createdBodies[0]?.workplace_type_id).toBe('100')
    expect(createdBodies[0]?.source_id).toBe('50')
  })

  it('edits existing mapping via PUT and deletes mapping with ConfirmDialog via DELETE', async () => {
    seedSession('admin')
    const updatedBodies: Array<Record<string, unknown>> = []
    let deletedUrl = ''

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
      if (url.includes('/api/admin/occupations')) {
        return jsonResponse([{ id: 10, code: 'PR-01', name: 'Perawat Klinis', slug: 'perawat-klinis', category: null, short_description: null, activity_summary: null, workplace_summary: null }])
      }
      if (url.includes('/api/admin/workplace-types')) {
        return jsonResponse([{ id: 100, industry_id: 1, code: 'WP-01', name: 'Rumah sakit', description: null }])
      }
      if (url.includes('/api/admin/occupation-workplace-mappings/1') && method === 'PUT') {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>
        updatedBodies.push(body)
        return jsonResponse({ ...SAMPLE_MAPPINGS[0], ...body }, 200, 'Diperbarui')
      }
      if (url.includes('/api/admin/occupation-workplace-mappings/1') && method === 'DELETE') {
        deletedUrl = url
        return jsonResponse(null, 200, 'Dihapus')
      }
      if (url.includes('/api/admin/occupation-workplace-mappings')) {
        return jsonResponse(SAMPLE_MAPPINGS)
      }
      return jsonResponse([])
    })

    const user = userEvent.setup()
    renderA09()

    expect(
      (await screen.findAllByText('Merawat pasien rawat inap dalam sistem shift.')).length,
    ).toBeGreaterThanOrEqual(1)

    await user.click(screen.getAllByRole('button', { name: /Ubah pemetaan Perawat Klinis/i })[0])
    expect(screen.getByText('Ubah Pemetaan Terpilih')).toBeInTheDocument()

    const relBox = screen.getByLabelText(/Deskripsi relevansi/i)
    await user.clear(relBox)
    await user.type(relBox, 'Asuhan keperawatan intensif dan rawat inap terpadu.')
    await user.click(screen.getByRole('button', { name: /Simpan Pemetaan/i }))

    expect(
      await screen.findByText('Pemetaan profesi dan tempat kerja berhasil diperbarui.'),
    ).toBeInTheDocument()
    expect(updatedBodies[0]?.relevance_reason).toBe(
      'Asuhan keperawatan intensif dan rawat inap terpadu.',
    )

    await user.click(screen.getAllByRole('button', { name: /Hapus pemetaan Perawat Klinis/i })[0])
    expect(await screen.findByText('Hapus Pemetaan Tempat Kerja?')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Ya, Hapus Pemetaan/i }))

    await waitFor(() => {
      expect(deletedUrl).toContain('/api/admin/occupation-workplace-mappings/1')
    })
  })
})

import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/Providers'
import { RequireAuth, RequireRole } from '@/app/guards'
import { ROUTES } from '@/config/routes'
import { AdminRoadmapsPage } from '@/features/admin/AdminRoadmapsPage'
import { ForbiddenPage } from '@/features/shared/FoundationPages'
import { AdminLayout } from '@/layouts'
import { setAuthToken, setStoredUser } from '@/lib/storage'
import type { AdminRoadmapDto } from '@/types/roadmap'

const SAMPLE_ROADMAPS: AdminRoadmapDto[] = [
  {
    id: 1,
    occupation_id: 10,
    occupation_name: 'Perawat Klinis',
    title: 'Roadmap Perawat Klinis',
    description: 'Alur terstruktur dari kompetensi dasar hingga praktik klinik.',
    version: 'v1.2',
    stages_count: 5,
    source_name: 'Kurikulum AIPNI',
    publication_status: 'Review',
  },
  {
    id: 2,
    occupation_id: 20,
    title: 'Roadmap Analis Data',
    description: null,
    version: null,
    stages_count: null,
    publication_status: 'draft',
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
      request_id: 'req_test_a10',
    }),
    {
      status,
      headers: { 'Content-Type': 'application/json' },
    },
  )
}

function seedSession(role: 'admin' | 'user' = 'admin') {
  setAuthToken(`tok_${role}_a10`)
  setStoredUser({
    id: role === 'admin' ? 1 : 9,
    display_name: role === 'admin' ? 'Admin Kurator' : 'Pengguna Biasa',
    email: `${role}@contoh.id`,
    role,
    status: 'active',
  })
}

function renderA10(initialPath = '/admin/roadmap') {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path={ROUTES.LOGIN} element={<div>Halaman Login P06</div>} />
          <Route path={ROUTES.FORBIDDEN} element={<ForbiddenPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<RequireRole allowedRoles={['admin']} />}>
              <Route element={<AdminLayout />}>
                <Route path={ROUTES.ADMIN_ROADMAPS} element={<AdminRoadmapsPage />} />
                <Route path={ROUTES.ADMIN_ROADMAP_NEW} element={<div>Form Roadmap Baru A11</div>} />
                <Route path={ROUTES.ADMIN_ROADMAP_EDIT} element={<div>Form Tahap Roadmap A11</div>} />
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

describe('A10 — Roadmap Management (/admin/roadmap)', () => {
  it('redirects guests to /masuk and blocks non-admin user with 403', async () => {
    const { unmount } = renderA10()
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

    renderA10()
    expect(await screen.findByText('Akses Tidak Diizinkan')).toBeInTheDocument()
  })

  it('shows loading state and renders compact roadmap table without fake counts or scoring', async () => {
    seedSession('admin')
    let resolveRm!: (res: Response) => void
    const pendingRm = new Promise<Response>((res) => {
      resolveRm = res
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
      if (url.includes('/api/admin/occupations')) {
        return jsonResponse([{ id: 20, code: 'PR-20', name: 'Analis Data', slug: 'analis-data', category: null, short_description: null, activity_summary: null, workplace_summary: null }])
      }
      if (url.includes('/api/admin/roadmaps')) {
        return pendingRm
      }
      return jsonResponse([])
    })

    renderA10()
    expect(
      await screen.findByText(/Memuat daftar template roadmap/i),
    ).toBeInTheDocument()

    resolveRm(
      jsonResponse(SAMPLE_ROADMAPS, 200, 'OK', {}, {
        current_page: 1,
        per_page: 20,
        total: 2,
        last_page: 1,
      }),
    )

    expect(
      await screen.findByRole('heading', { name: 'Roadmap' }),
    ).toBeInTheDocument()
    expect(
      (await screen.findAllByText('Roadmap Perawat Klinis')).length,
    ).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('v1.2').length).toBeGreaterThanOrEqual(1)
    // Honest fallback when version / stages_count omitted by BE-02 index()
    expect(screen.getAllByText('Belum tersedia').length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText('Analis Data').length).toBeGreaterThanOrEqual(1)
  })

  it('handles error state retry, search/filter URL syncing, and pagination', async () => {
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
      if (url.includes('/api/admin/roadmaps')) {
        capturedUrls.push(url)
        if (shouldFail) return jsonResponse(null, 500, 'Gangguan server')
        return jsonResponse(SAMPLE_ROADMAPS, 200, 'OK', {}, {
          current_page: 1,
          per_page: 20,
          total: 25,
          last_page: 2,
        })
      }
      return jsonResponse([])
    })

    const user = userEvent.setup()
    renderA10()

    expect(
      await screen.findByText('Daftar roadmap belum dapat dimuat'),
    ).toBeInTheDocument()

    shouldFail = false
    await user.click(screen.getByRole('button', { name: /Coba Lagi/i }))

    expect(
      (await screen.findAllByText('Roadmap Perawat Klinis')).length,
    ).toBeGreaterThanOrEqual(1)

    await user.type(
      screen.getByPlaceholderText('Cari roadmap atau profesi'),
      'Perawat',
    )
    await user.click(screen.getByRole('button', { name: 'Terapkan' }))
    await waitFor(() => {
      expect(capturedUrls.some((u) => u.includes('search=Perawat'))).toBe(true)
    })

    await selectRadixOption(user, document, /Filter status/i, /^Review$/i)
    await waitFor(() => {
      expect(capturedUrls.some((u) => u.includes('status=Review'))).toBe(true)
    })

    await user.click(screen.getByRole('button', { name: /Halaman berikutnya/i }))
    await waitFor(() => {
      expect(capturedUrls.some((u) => u.includes('page=2'))).toBe(true)
    })
  })

  it('validates create modal, handles server 422 error, and creates roadmap via POST /roadmaps', async () => {
    seedSession('admin')
    let postCount = 0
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
      if (url.includes('/api/admin/roadmaps') && method === 'POST') {
        postCount += 1
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>
        if (postCount === 1) {
          return jsonResponse(null, 422, 'Roadmap tanpa tahap tidak boleh dipublikasikan', {
            publication_status: ['Roadmap tanpa tahap tidak boleh dipublikasikan.'],
          })
        }
        createdBodies.push(body)
        return jsonResponse({ id: 50, ...body, publication_status: 'Draft' }, 201, 'Dibuat')
      }
      return jsonResponse([])
    })

    const user = userEvent.setup()
    renderA10()

    expect(
      await screen.findByText('Belum ada template roadmap'),
    ).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: /^Buat Roadmap$/i })[0])
    const dialog = await screen.findByRole('dialog')

    await user.click(within(dialog).getByRole('button', { name: /^Buat Roadmap$/i }))
    expect(await within(dialog).findByText(/Profesi target wajib dipilih\./i)).toBeInTheDocument()
    expect(within(dialog).getByText(/Judul roadmap wajib diisi\./i)).toBeInTheDocument()

    await selectRadixOption(user, dialog, /Profesi Target/i, /PR-01 — Perawat Klinis/)
    await user.type(within(dialog).getByLabelText(/Nama Roadmap/i), 'Roadmap Gawat Darurat')
    await user.type(within(dialog).getByLabelText(/^Versi/i), 'v1.0')

    await user.click(within(dialog).getByRole('button', { name: /^Buat Roadmap$/i }))
    expect(
      (await within(dialog).findAllByText(/Roadmap tanpa tahap tidak boleh dipublikasikan\./i)).length,
    ).toBeGreaterThanOrEqual(1)

    await user.click(within(dialog).getByRole('button', { name: /^Buat Roadmap$/i }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(
      await screen.findByText(/Roadmap "Roadmap Gawat Darurat" berhasil dibuat sebagai Draft\./i),
    ).toBeInTheDocument()
    expect(createdBodies[0]?.occupation_id).toBe('10')
    expect(createdBodies[0]?.title).toBe('Roadmap Gawat Darurat')
  })

  it('edits metadata and archives roadmap with ConfirmDialog via PUT /roadmaps/{id}', async () => {
    seedSession('admin')
    const updatedBodies: Array<Record<string, unknown>> = []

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
      if (url.includes('/api/admin/roadmaps/1') && method === 'PUT') {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>
        updatedBodies.push(body)
        return jsonResponse({ ...SAMPLE_ROADMAPS[0], ...body }, 200, 'Diperbarui')
      }
      if (url.includes('/api/admin/roadmaps')) {
        return jsonResponse(SAMPLE_ROADMAPS)
      }
      return jsonResponse([])
    })

    const user = userEvent.setup()
    renderA10()

    expect(
      (await screen.findAllByText('Roadmap Perawat Klinis')).length,
    ).toBeGreaterThanOrEqual(1)

    await user.click(screen.getAllByRole('button', { name: /Ubah roadmap Roadmap Perawat Klinis/i })[0])
    const editDialog = await screen.findByRole('dialog')
    const titleInput = within(editDialog).getByLabelText(/Nama Roadmap/i)
    await user.clear(titleInput)
    await user.type(titleInput, 'Roadmap Perawat Klinis Revisi')
    await user.click(within(editDialog).getByRole('button', { name: /Simpan Perubahan/i }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(updatedBodies[0]?.title).toBe('Roadmap Perawat Klinis Revisi')

    await user.click(screen.getAllByRole('button', { name: /Arsipkan roadmap Roadmap Perawat Klinis/i })[0])
    expect(await screen.findByText('Arsipkan Template Roadmap?')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Ya, Arsipkan/i }))

    await waitFor(() => {
      expect(screen.queryByText('Arsipkan Template Roadmap?')).not.toBeInTheDocument()
    })
    expect(updatedBodies[1]?.publication_status).toBe('Archived')
  })
})

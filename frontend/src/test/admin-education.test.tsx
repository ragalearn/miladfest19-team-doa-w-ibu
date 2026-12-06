import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/Providers'
import { RequireAuth, RequireRole } from '@/app/guards'
import { ROUTES } from '@/config/routes'
import { AdminEducationPage } from '@/features/admin/AdminEducationPage'
import { ForbiddenPage } from '@/features/shared/FoundationPages'
import { AdminLayout } from '@/layouts'
import { setAuthToken, setStoredUser } from '@/lib/storage'
import type { EducationProgramDto } from '@/types/education'

const SAMPLE_PROGRAMS: EducationProgramDto[] = [
  {
    id: 1,
    code: 'EDU-01',
    level: 'S1',
    field: 'Keperawatan',
    program_name: 'S1 Ilmu Keperawatan',
    institution: null,
    description: 'Program sarjana bidang asuhan keperawatan klinik.',
    related_occupations: [{ id: 10, name: 'Perawat Klinis' }],
    source_name: 'Kurikulum AIPNI',
    source_url: 'https://contoh.id/aipni',
    verified_at: '2026-02-01',
    publication_status: 'Published',
  },
  {
    id: 2,
    code: 'EDU-02',
    level: 'Profesi',
    field: 'Keperawatan',
    program_name: 'Pendidikan Profesi Ners',
    institution: null,
    description: null,
    related_occupations: [],
    source_name: null,
    publication_status: 'Draft',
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
      request_id: 'req_test_a07',
    }),
    {
      status,
      headers: { 'Content-Type': 'application/json' },
    },
  )
}

function seedSession(role: 'admin' | 'user' = 'admin') {
  setAuthToken(`tok_${role}_a07`)
  setStoredUser({
    id: role === 'admin' ? 1 : 9,
    display_name: role === 'admin' ? 'Admin Kurator' : 'Pengguna Biasa',
    email: `${role}@contoh.id`,
    role,
    status: 'active',
  })
}

function renderA07(initialPath = '/admin/pendidikan') {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path={ROUTES.LOGIN} element={<div>Halaman Login P06</div>} />
          <Route path={ROUTES.FORBIDDEN} element={<ForbiddenPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<RequireRole allowedRoles={['admin']} />}>
              <Route element={<AdminLayout />}>
                <Route path={ROUTES.ADMIN_EDUCATION} element={<AdminEducationPage />} />
                <Route path={ROUTES.ADMIN_REVIEW} element={<div>Antrean Review A14</div>} />
                <Route
                  path={ROUTES.ADMIN_OCCUPATION_REQUIREMENTS}
                  element={<div>Persyaratan Profesi</div>}
                />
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

describe('A07 — Education and Program Management (/admin/pendidikan)', () => {
  it('redirects guests to /masuk and blocks non-admin user with 403', async () => {
    const { unmount } = renderA07()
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

    renderA07()
    expect(await screen.findByText('Akses Tidak Diizinkan')).toBeInTheDocument()
  })

  it('shows loading state, renders education table with honest missing values and disclaimer', async () => {
    seedSession('admin')
    let resolveEdu!: (res: Response) => void
    const pendingEdu = new Promise<Response>((res) => {
      resolveEdu = res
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
      if (url.includes('/api/admin/education-programs')) {
        return pendingEdu
      }
      if (url.includes('/api/admin/occupations')) {
        return jsonResponse([{ id: 10, name: 'Perawat Klinis', slug: 'perawat-klinis', category: null, short_description: null, activity_summary: null, workplace_summary: null }])
      }
      return jsonResponse([])
    })

    renderA07()
    expect(
      await screen.findByText(/Memuat daftar program pendidikan/i),
    ).toBeInTheDocument()

    resolveEdu(
      jsonResponse(SAMPLE_PROGRAMS, 200, 'OK', {}, {
        current_page: 1,
        per_page: 20,
        total: 2,
        last_page: 1,
      }),
    )

    expect(
      await screen.findByRole('heading', { name: 'Pendidikan' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('S1 Ilmu Keperawatan').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Pendidikan Profesi Ners').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Perawat Klinis').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Belum tersedia').length).toBeGreaterThanOrEqual(1)
    expect(
      screen.getByText(
        /Tidak ada peringkat kampus, akreditasi, atau biaya karena belum ada data valid\./i,
      ),
    ).toBeInTheDocument()
  })

  it('handles search, level/status filters, pagination, and error retry', async () => {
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
      if (url.includes('/api/admin/education-programs')) {
        capturedUrls.push(url)
        if (shouldFail) {
          return jsonResponse(null, 500, 'Gangguan server')
        }
        return jsonResponse(SAMPLE_PROGRAMS, 200, 'OK', {}, {
          current_page: 1,
          per_page: 20,
          total: 25,
          last_page: 2,
        })
      }
      return jsonResponse([])
    })

    const user = userEvent.setup()
    renderA07()

    expect(
      await screen.findByText('Data pendidikan belum dapat dimuat'),
    ).toBeInTheDocument()

    shouldFail = false
    await user.click(screen.getByRole('button', { name: /Coba Lagi/i }))

    expect(
      (await screen.findAllByText('S1 Ilmu Keperawatan')).length,
    ).toBeGreaterThanOrEqual(1)

    const searchBox = screen.getByPlaceholderText('Cari jenjang atau program')
    await user.type(searchBox, 'Keperawatan')
    await user.click(screen.getByRole('button', { name: 'Terapkan' }))

    await waitFor(() => {
      expect(
        capturedUrls.some((u) => u.includes('search=Keperawatan')),
      ).toBe(true)
    })

    await selectRadixOption(user, document, /Filter status/i, /^Published$/i)
    await waitFor(() => {
      expect(
        capturedUrls.some((u) => u.includes('status=Published')),
      ).toBe(true)
    })

    await user.click(screen.getByRole('button', { name: /Halaman berikutnya/i }))
    await waitFor(() => {
      expect(capturedUrls.some((u) => u.includes('page=2'))).toBe(true)
    })
  })

  it('validates create form, displays 422 server errors, and creates program via POST /education-programs', async () => {
    seedSession('admin')
    let postAttempt = 0
    const createdPayloads: Array<Record<string, unknown>> = []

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
        return jsonResponse([{ id: 10, name: 'Perawat Klinis', slug: 'perawat-klinis', category: null, short_description: null, activity_summary: null, workplace_summary: null }])
      }
      if (url.includes('/api/admin/education-programs') && method === 'POST') {
        postAttempt += 1
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>
        if (postAttempt === 1) {
          return jsonResponse(null, 422, 'Duplikat kode program.', {
            code: ['Kode program pendidikan sudah terdaftar.'],
          })
        }
        createdPayloads.push(body)
        return jsonResponse({ id: 9, ...body, publication_status: 'Draft' }, 201, 'Program berhasil dibuat.')
      }
      return jsonResponse([])
    })

    const user = userEvent.setup()
    renderA07()

    expect(await screen.findByText('Belum ada data pendidikan')).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: /^Tambah$/i })[0])
    const dialog = await screen.findByRole('dialog')

    await user.click(within(dialog).getByRole('button', { name: /Simpan Program/i }))
    expect(await within(dialog).findByText(/Jenjang pendidikan wajib diisi\./i)).toBeInTheDocument()
    expect(within(dialog).getByText(/Bidang pendidikan wajib diisi\./i)).toBeInTheDocument()
    expect(within(dialog).getByText(/Nama program pendidikan wajib diisi\./i)).toBeInTheDocument()

    await user.type(within(dialog).getByLabelText(/Kode Program/i), 'EDU-09')
    await user.type(within(dialog).getByLabelText(/^Jenjang/i), 'D3')
    await user.type(within(dialog).getByLabelText(/^Bidang/i), 'Kebidanan')
    await user.type(within(dialog).getByLabelText(/Nama Program/i), 'D3 Kebidanan')
    await user.click(within(dialog).getByLabelText('Perawat Klinis'))
    await user.type(within(dialog).getByLabelText(/Sumber Referensi/i), 'Standar Dikti')

    await user.click(within(dialog).getByRole('button', { name: /Simpan Program/i }))
    expect(
      await within(dialog).findAllByText(/Kode program pendidikan sudah terdaftar\./i),
    ).not.toHaveLength(0)

    await user.click(within(dialog).getByRole('button', { name: /Simpan Program/i }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(
      await screen.findByText(/Program pendidikan "D3 Kebidanan" berhasil ditambahkan\./i),
    ).toBeInTheDocument()
    expect(createdPayloads[0]?.program_name).toBe('D3 Kebidanan')
  })

  it('edits and archives an education program with ConfirmDialog via PUT /education-programs/{id}', async () => {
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
      if (url.includes('/api/admin/education-programs/1') && method === 'PUT') {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>
        updatedBodies.push(body)
        return jsonResponse({ ...SAMPLE_PROGRAMS[0], ...body }, 200, 'Diperbarui')
      }
      if (url.includes('/api/admin/education-programs')) {
        return jsonResponse(SAMPLE_PROGRAMS, 200, 'OK', {}, {
          current_page: 1,
          per_page: 20,
          total: 2,
          last_page: 1,
        })
      }
      return jsonResponse([])
    })

    const user = userEvent.setup()
    renderA07()

    expect(
      (await screen.findAllByText('S1 Ilmu Keperawatan')).length,
    ).toBeGreaterThanOrEqual(1)

    // Edit
    await user.click(screen.getAllByRole('button', { name: /Ubah pendidikan S1 Ilmu Keperawatan/i })[0])
    const editDialog = await screen.findByRole('dialog')
    const nameInput = within(editDialog).getByLabelText(/Nama Program/i)
    await user.clear(nameInput)
    await user.type(nameInput, 'S1 Ilmu Keperawatan Terapan')
    await user.click(within(editDialog).getByRole('button', { name: /Simpan Perubahan/i }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(updatedBodies[0]?.program_name).toBe('S1 Ilmu Keperawatan Terapan')

    // Archive with confirmation
    await user.click(screen.getAllByRole('button', { name: /Arsipkan pendidikan S1 Ilmu Keperawatan/i })[0])
    expect(await screen.findByText('Arsipkan Program Pendidikan?')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Ya, Arsipkan/i }))

    await waitFor(() => {
      expect(screen.queryByText('Arsipkan Program Pendidikan?')).not.toBeInTheDocument()
    })
    expect(updatedBodies[1]?.publication_status).toBe('Archived')
  })
})

import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/Providers'
import { RequireAuth, RequireRole } from '@/app/guards'
import { ROUTES } from '@/config/routes'
import { AdminSkillsPage } from '@/features/admin/AdminSkillsPage'
import { ForbiddenPage } from '@/features/shared/FoundationPages'
import { AdminLayout } from '@/layouts'
import { setAuthToken, setStoredUser } from '@/lib/storage'
import type { SkillDto } from '@/types/skill'

const SAMPLE_SKILLS: SkillDto[] = [
  {
    id: 1,
    code: 'SKL-SQL-01',
    name: 'Analisis Data SQL',
    category: 'Teknis Data',
    description: 'Menulis kueri relasional dan agregasi untuk analisis operasional.',
    level_framework_ref: 'SKALA-0-4',
    publication_status: 'Published',
  },
  {
    id: 2,
    code: 'SKL-KOM-02',
    name: 'Komunikasi Klinis',
    category: 'Komunikasi',
    description: 'Menyampaikan edukasi kesehatan secara empatik kepada pasien.',
    level_framework_ref: null,
    publication_status: 'Draft',
  },
]

function jsonResponse(
  data: unknown,
  status = 200,
  message = 'OK',
  errors: Record<string, string[]> = {},
  meta: Record<string, unknown> = {
    current_page: 1,
    per_page: 20,
    total: Array.isArray(data) ? data.length : 0,
    last_page: 1,
  },
) {
  return new Response(
    JSON.stringify({
      data,
      message,
      errors,
      meta,
      request_id: 'req_test_a05',
    }),
    {
      status,
      headers: { 'Content-Type': 'application/json' },
    },
  )
}

function seedSession(role: 'admin' | 'user' = 'admin') {
  setAuthToken(`tok_${role}_a05`)
  setStoredUser({
    id: role === 'admin' ? 1 : 9,
    display_name: role === 'admin' ? 'Admin Kurator' : 'Pengguna Biasa',
    email: `${role}@contoh.id`,
    role,
    status: 'active',
  })
}

function renderA05(initialPath: string = ROUTES.ADMIN_SKILLS) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path={ROUTES.LOGIN} element={<div>Halaman Login P06</div>} />
          <Route path={ROUTES.FORBIDDEN} element={<ForbiddenPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<RequireRole allowedRoles={['admin']} />}>
              <Route element={<AdminLayout />}>
                <Route path={ROUTES.ADMIN_SKILLS} element={<AdminSkillsPage />} />
                <Route path={ROUTES.ADMIN_REVIEW} element={<div>Halaman Review A14</div>} />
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

describe('A05 (Figma) / A06 (DOC-04) — Skill Management (/admin/skill)', () => {
  it('redirects unauthenticated guest to /masuk and blocks non-admin user with 403', async () => {
    const { unmount } = renderA05(ROUTES.ADMIN_SKILLS)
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

    renderA05(ROUTES.ADMIN_SKILLS)
    expect(await screen.findByText('Akses Tidak Diizinkan')).toBeInTheDocument()
  })

  it('renders loading state, skills table columns, and configured skill level framework reference', async () => {
    seedSession('admin')
    let resolveSkills!: (res: Response) => void
    const pendingSkills = new Promise<Response>((resolve) => {
      resolveSkills = resolve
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
      return pendingSkills
    })

    const user = userEvent.setup()
    renderA05()

    expect(await screen.findByText(/Memuat daftar master skill\.\.\./i)).toBeInTheDocument()
    resolveSkills(jsonResponse(SAMPLE_SKILLS))

    expect(await screen.findByRole('heading', { name: 'Skill' })).toBeInTheDocument()
    expect(
      screen.getByText(
        /Master skill beserta kerangka levelnya\. Sistem mengecek duplikat sebelum skill baru dibuat\./i,
      ),
    ).toBeInTheDocument()

    expect(screen.getAllByText('SKL-SQL-01').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Analisis Data SQL').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Teknis Data').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('SKALA-0-4').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Belum ditetapkan').length).toBeGreaterThanOrEqual(1)

    // Toggle configured skill level framework reference (API-OD-04)
    await user.click(screen.getByRole('button', { name: /Lihat Skala Level/i }))
    expect(await screen.findByText(/Belum Ada Informasi \(Unknown\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Level 0 — Belum Dimiliki/i)).toBeInTheDocument()
  })

  it('forwards search, category filter, status filter, and pagination params to API and handles retry on error', async () => {
    seedSession('admin')
    let failNext = true
    const requestedUrls: string[] = []

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input)
      requestedUrls.push(url)

      if (url.endsWith('/api/me')) {
        return jsonResponse({
          id: 1,
          display_name: 'Admin Kurator',
          email: 'admin@contoh.id',
          role: 'admin',
          status: 'active',
        })
      }

      if (failNext) {
        return jsonResponse(null, 500, 'Gangguan server sementara')
      }

      if (url.includes('search=tidak-ada')) {
        return jsonResponse([], 200, 'OK', {}, {
          current_page: 1,
          per_page: 20,
          total: 0,
          last_page: 1,
        })
      }

      return jsonResponse(SAMPLE_SKILLS, 200, 'OK', {}, {
        current_page: url.includes('page=2') ? 2 : 1,
        per_page: 20,
        total: 25,
        last_page: 2,
      })
    })

    const user = userEvent.setup()
    renderA05()

    expect(
      await screen.findByText('Daftar skill belum dapat dimuat'),
    ).toBeInTheDocument()

    failNext = false
    await user.click(screen.getByRole('button', { name: /Coba Lagi/i }))

    expect((await screen.findAllByText('Analisis Data SQL')).length).toBeGreaterThanOrEqual(1)

    // Filter by category and status
    await selectRadixOption(user, /Kategori/i, /^Teknis Data$/)
    await selectRadixOption(user, /Status Publikasi/i, /^Published$/)

    // Pagination page 2
    await user.click(screen.getByRole('button', { name: '2' }))

    await waitFor(() => {
      expect(
        requestedUrls.some(
          (u) =>
            u.includes('/api/admin/skills') &&
            u.includes('category=Teknis+Data') &&
            u.includes('status=Published') &&
            u.includes('page=2'),
        ),
      ).toBe(true)
    })

    // Search -> filtered empty state -> reset
    await user.type(screen.getByLabelText(/Cari kode atau nama skill/i), 'tidak-ada')
    await user.click(screen.getByRole('button', { name: /^Cari$/i }))

    expect(
      await screen.findByText('Tidak ada skill yang sesuai dengan filter'),
    ).toBeInTheDocument()
  })

  it('validates create form, shows server duplicate conflict options, and succeeds on valid create', async () => {
    seedSession('admin')
    const skills = [...SAMPLE_SKILLS]
    let postAttempt = 0
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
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

      if (url.includes('/api/admin/skills') && method === 'POST') {
        postAttempt += 1
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>
        if (postAttempt === 1) {
          return jsonResponse(
            null,
            409,
            'Skill dengan kode atau nama tersebut sudah terdaftar.',
            { code: ['Kode SKL-SQL-01 sudah terdaftar pada master skill.'] },
          )
        }
        const created = {
          id: 3,
          code: String(body.code),
          name: String(body.name),
          category: (body.category as string | null) ?? null,
          description: (body.description as string | null) ?? null,
          level_framework_ref: (body.level_framework_ref as string | null) ?? null,
          publication_status: 'Draft' as const,
        }
        skills.push(created)
        return jsonResponse(created, 201, 'Skill berhasil dibuat')
      }

      return jsonResponse(skills)
    })

    const user = userEvent.setup()
    renderA05()

    expect(await screen.findByRole('heading', { name: 'Skill' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Tambah Skill/i }))

    const dialog = await screen.findByRole('dialog')

    // Invalid submit blocks POST
    await user.click(within(dialog).getByRole('button', { name: /Simpan Skill/i }))
    expect(
      (await within(dialog).findAllByText(/Kode skill wajib diisi\./i)).length,
    ).toBeGreaterThanOrEqual(2)
    expect(
      fetchSpy.mock.calls.filter(([, i]) => (i?.method ?? 'GET').toUpperCase() === 'POST'),
    ).toHaveLength(0)

    // Submit duplicate -> triggers 409 conflict alert with "Cari Skill Terkait di Daftar"
    await user.type(within(dialog).getByLabelText(/Kode Skill/i), 'SKL-SQL-01')
    await user.type(within(dialog).getByLabelText(/Nama Skill/i), 'Analisis Data SQL')
    await user.click(within(dialog).getByRole('button', { name: /Simpan Skill/i }))

    expect(
      await within(dialog).findByText(/Potensi Duplikat Skill Terdeteksi/i),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: /Cari Skill Terkait di Daftar/i }),
    ).toBeInTheDocument()

    // Click inspect duplicate -> closes dialog & searches table
    await user.click(
      within(dialog).getByRole('button', { name: /Cari Skill Terkait di Daftar/i }),
    )
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(screen.getByLabelText(/Cari kode atau nama skill/i)).toHaveValue('Analisis Data SQL')

    // Open again and create non-duplicate skill
    await user.click(screen.getByRole('button', { name: /Tambah Skill/i }))
    const createDialog = await screen.findByRole('dialog')
    await user.type(within(createDialog).getByLabelText(/Kode Skill/i), 'SKL-PY-03')
    await user.type(within(createDialog).getByLabelText(/Nama Skill/i), 'Pemrograman Python')
    await user.type(within(createDialog).getByLabelText(/Kategori/i), 'Teknis Data')
    await user.type(
      within(createDialog).getByLabelText(/Referensi Kerangka Level/i),
      'SKALA-0-4',
    )
    await user.click(within(createDialog).getByRole('button', { name: /Simpan Skill/i }))

    expect(
      await screen.findByText(/Skill baru berhasil ditambahkan\./i),
    ).toBeInTheDocument()
  })

  it('edits a skill via PUT and archives a skill after ConfirmDialog confirmation', async () => {
    seedSession('admin')
    let skills = [...SAMPLE_SKILLS]
    const putBodies: Array<Record<string, unknown>> = []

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

      if (/\/api\/admin\/skills\/\d+$/.test(url) && method === 'PUT') {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>
        putBodies.push(body)
        const targetId = Number(url.split('/').pop())
        skills = skills.map((s) =>
          s.id === targetId
            ? {
                ...s,
                ...body,
                publication_status: (body.publication_status ?? s.publication_status) as
                  | 'Draft'
                  | 'Review'
                  | 'Published'
                  | 'Archived',
              }
            : s,
        )
        return jsonResponse(skills.find((s) => s.id === targetId), 200, 'Skill diperbarui')
      }

      return jsonResponse(skills)
    })

    const user = userEvent.setup()
    renderA05()

    expect((await screen.findAllByText('Analisis Data SQL')).length).toBeGreaterThanOrEqual(1)

    // Edit first skill
    const editButtons = screen.getAllByRole('button', { name: /Edit skill Analisis Data SQL/i })
    await user.click(editButtons[0])

    const editDialog = await screen.findByRole('dialog')
    const nameInput = within(editDialog).getByLabelText(/Nama Skill/i)
    await user.clear(nameInput)
    await user.type(nameInput, 'Analisis Data SQL Lanjutan')
    await user.click(within(editDialog).getByRole('button', { name: /Simpan Perubahan/i }))

    expect(
      await screen.findByText(/Data skill berhasil diperbarui\./i),
    ).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(putBodies[0]).toMatchObject({
      code: 'SKL-SQL-01',
      name: 'Analisis Data SQL Lanjutan',
    })

    // Archive second skill with ConfirmDialog
    const archiveButtons = screen.getAllByRole('button', { name: /Arsipkan skill Komunikasi Klinis/i })
    await user.click(archiveButtons[0])

    expect(await screen.findByText('Arsipkan Skill Ini?')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Ya, Arsipkan Skill/i }))

    expect(await screen.findByText(/Skill berhasil diarsipkan\./i)).toBeInTheDocument()
    expect(putBodies[1]).toMatchObject({
      code: 'SKL-KOM-02',
      publication_status: 'Archived',
    })
  })
})

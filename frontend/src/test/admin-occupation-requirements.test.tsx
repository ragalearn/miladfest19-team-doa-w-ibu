import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/Providers'
import { RequireAuth, RequireRole } from '@/app/guards'
import { ROUTES } from '@/config/routes'
import { AdminOccupationRequirementsPage } from '@/features/admin/AdminOccupationRequirementsPage'
import { ForbiddenPage } from '@/features/shared/FoundationPages'
import { AdminLayout } from '@/layouts'
import { setAuthToken, setStoredUser } from '@/lib/storage'
import type { OccupationRequirementsDto } from '@/types/occupation'

const INITIAL_REQUIREMENTS: OccupationRequirementsDto = {
  occupation: {
    id: 21,
    code: 'OCC-21',
    name: 'Analis Data Kesehatan',
    publication_status: 'Draft',
  },
  education_requirements: [
    {
      id: 10,
      education_program_id: 100,
      program_name: 'S1 Statistika / Informatika Kesehatan',
      education_level: 'S1',
      relationship_type: 'Formal',
      is_mandatory: true,
      requirement_type: 'Required',
      rationale: 'Fondasi analisis kuantitatif data klinis.',
      source_name: 'SKKNI Data Kesehatan',
      source_url: 'https://contoh.id/skkni',
      verified_at: '2026-01-20',
    },
  ],
  skill_requirements: [
    {
      id: 20,
      skill_id: 200,
      skill_name: 'Kueri SQL Analitik',
      requirement_type: 'Required',
      target_level: 3,
      priority: 'Tinggi',
      rationale: 'Ekstraksi data pasien secara akurat.',
      source_name: 'Panduan Kompetensi Analis',
    },
    {
      id: 21,
      skill_id: 201,
      skill_name: 'Visualisasi Dasbor Kesehatan',
      requirement_type: 'Recommended',
      target_level: null,
      priority: 'Sedang',
      rationale: 'Mendukung pelaporan lintas unit.',
      source_name: null,
    },
  ],
  experience_requirements: [
    {
      id: 30,
      description: 'Proyek analisis data operasional atau riset kampus',
      requirement_type: 'Recommended',
      source_name: 'Kurikulum Terapan',
    },
  ],
}

function jsonResponse(
  data: unknown,
  status = 200,
  message = 'OK',
  errors: Record<string, string[]> = {},
) {
  return new Response(
    JSON.stringify({
      data,
      message,
      errors,
      meta: {},
      request_id: 'req_test_req_mgmt',
    }),
    {
      status,
      headers: { 'Content-Type': 'application/json' },
    },
  )
}

function seedSession(role: 'admin' | 'user' = 'admin') {
  setAuthToken(`tok_${role}_req`)
  setStoredUser({
    id: role === 'admin' ? 1 : 9,
    display_name: role === 'admin' ? 'Admin Kurator' : 'Pengguna Biasa',
    email: `${role}@contoh.id`,
    role,
    status: 'active',
  })
}

function renderRequirements(
  initialPath = '/admin/profesi/21/persyaratan',
) {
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
                  path={ROUTES.ADMIN_OCCUPATIONS}
                  element={<div>Halaman Daftar Profesi A03</div>}
                />
                <Route
                  path={ROUTES.ADMIN_OCCUPATION_EDIT}
                  element={<div>Halaman Form Profesi A04</div>}
                />
                <Route
                  path={ROUTES.ADMIN_OCCUPATION_REQUIREMENTS}
                  element={<AdminOccupationRequirementsPage />}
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
  container: HTMLElement,
  label: RegExp,
  optionText: RegExp,
) {
  const trigger = within(container).getByRole('combobox', { name: label })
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

describe('Occupation Requirement Management (/admin/profesi/:id/persyaratan)', () => {
  it('redirects unauthenticated guests to /masuk and blocks non-admin user with 403', async () => {
    const { unmount } = renderRequirements()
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

    renderRequirements()
    expect(await screen.findByText('Akses Tidak Diizinkan')).toBeInTheDocument()
  })

  it('shows loading state, renders profession heading and separated Required vs Recommended sections with distinct Unknown level', async () => {
    seedSession('admin')
    let resolveReq!: (r: Response) => void
    const pendingReq = new Promise<Response>((res) => {
      resolveReq = res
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
      if (url.includes('/requirements')) {
        return pendingReq
      }
      return jsonResponse([])
    })

    renderRequirements()
    expect(
      await screen.findByLabelText(/Memuat persyaratan profesi/i),
    ).toBeInTheDocument()

    resolveReq(jsonResponse(INITIAL_REQUIREMENTS))

    expect(
      await screen.findByRole('heading', { name: 'Persyaratan: Analis Data Kesehatan' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Bedakan Required \(wajib\) dari Recommended \(disarankan\)\. Setiap baris punya sumber\./i),
    ).toBeInTheDocument()

    expect(screen.getAllByText('S1 Statistika / Informatika Kesehatan').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Level 3 — Terampil').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Belum Ada Informasi').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Belum tersedia').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Tinggi').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Proyek analisis data operasional atau riset kampus').length).toBeGreaterThanOrEqual(1)

    // Ensure no forbidden certification input exists
    expect(screen.queryByText(/sertifikasi/i)).not.toBeInTheDocument()
  })

  it('handles 404 NotFound, error retry, and empty sections cleanly', async () => {
    seedSession('admin')
    let mode: '404' | '500' | 'empty' = '404'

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
      if (url.includes('/requirements')) {
        if (mode === '404') return jsonResponse(null, 404, 'Tidak ditemukan')
        if (mode === '500') return jsonResponse(null, 500, 'Gangguan server')
        return jsonResponse({
          occupation: { id: 21, name: 'Analis Data Kesehatan' },
          education_requirements: [],
          skill_requirements: [],
          experience_requirements: [],
        })
      }
      return jsonResponse([])
    })

    const user = userEvent.setup()
    const { unmount } = renderRequirements()
    expect(
      await screen.findByText('Persyaratan Profesi Tidak Ditemukan'),
    ).toBeInTheDocument()
    unmount()

    mode = '500'
    renderRequirements()
    expect(
      await screen.findByText('Persyaratan profesi belum dapat dimuat'),
    ).toBeInTheDocument()

    mode = 'empty'
    await user.click(screen.getByRole('button', { name: /Coba Lagi/i }))

    expect(await screen.findByText('Belum ada persyaratan pendidikan')).toBeInTheDocument()
    expect(screen.getByText('Belum ada skill target')).toBeInTheDocument()
    expect(
      screen.getByText('Belum ada persyaratan pengalaman dan portofolio'),
    ).toBeInTheDocument()
  })

  it('adds, validates, edits, and deletes rows with ConfirmDialog across sections', async () => {
    seedSession('admin')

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
      if (url.includes('/api/admin/skills')) {
        return jsonResponse([{ id: 300, code: 'SKL-PY', name: 'Pemrograman Python' }])
      }
      if (url.includes('/api/admin/education-programs')) {
        return jsonResponse([
          { id: 400, code: 'EDU-01', level: 'S1', field: 'Kesehatan', program_name: 'S1 Kesehatan Masyarakat' },
        ])
      }
      if (url.includes('/requirements')) {
        return jsonResponse(INITIAL_REQUIREMENTS)
      }
      return jsonResponse([])
    })

    const user = userEvent.setup()
    renderRequirements()

    expect(
      await screen.findByRole('heading', { name: 'Persyaratan: Analis Data Kesehatan' }),
    ).toBeInTheDocument()

    // Add education dialog validation + Escape close + valid add
    await user.click(screen.getByRole('button', { name: /Tambah pendidikan/i }))
    const eduDialog = await screen.findByRole('dialog')
    await user.click(within(eduDialog).getByRole('button', { name: /Terapkan ke Daftar/i }))
    expect(
      await within(eduDialog).findByText(/Jenjang atau nama program pendidikan wajib diisi\./i),
    ).toBeInTheDocument()

    await user.keyboard('{Escape}')
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: /Tambah pendidikan/i }))
    const eduDialog2 = await screen.findByRole('dialog')
    await selectRadixOption(user, eduDialog2, /Pilih dari Master Pendidikan/i, /S1 — S1 Kesehatan Masyarakat/)
    await user.type(within(eduDialog2).getByLabelText(/Sumber Referensi/i), 'Standar Kurikulum FKM')
    await user.click(within(eduDialog2).getByRole('button', { name: /Terapkan ke Daftar/i }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(screen.getAllByText('S1 Kesehatan Masyarakat').length).toBeGreaterThanOrEqual(1)

    // Edit existing Skill Target row
    const editSkillBtn = screen.getAllByRole('button', { name: /Edit skill target Kueri SQL Analitik/i })[0]
    await user.click(editSkillBtn)
    const editSkillDialog = await screen.findByRole('dialog')
    await selectRadixOption(user, editSkillDialog, /Level Target/i, /Level 4 — Mahir/)
    await user.click(within(editSkillDialog).getByRole('button', { name: /Terapkan ke Daftar/i }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(screen.getAllByText('Level 4 — Mahir').length).toBeGreaterThanOrEqual(1)

    // Add Skill Target with explicit Level 0 distinct from Unknown
    await user.click(screen.getByRole('button', { name: /Tambah skill/i }))
    const skillDialog = await screen.findByRole('dialog')
    await selectRadixOption(user, skillDialog, /Pilih dari Master Skill/i, /SKL-PY — Pemrograman Python/)
    await selectRadixOption(user, skillDialog, /Level Target/i, /Level 0 — Belum Dimiliki/)
    await selectRadixOption(user, skillDialog, /Tipe Persyaratan/i, /Recommended/)
    await user.type(within(skillDialog).getByLabelText(/Kepentingan/i), 'Sedang')
    await user.type(within(skillDialog).getByLabelText(/Sumber Referensi/i), 'Pedoman Kompetensi')
    await user.click(within(skillDialog).getByRole('button', { name: /Terapkan ke Daftar/i }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(screen.getAllByText('Pemrograman Python').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Level 0 — Belum Dimiliki').length).toBeGreaterThanOrEqual(1)

    // Delete experience row using ConfirmDialog
    const delExpBtns = screen.getAllByRole('button', {
      name: /Hapus pengalaman Proyek analisis data operasional/i,
    })
    await user.click(delExpBtns[0])
    expect(await screen.findByText('Hapus Baris Persyaratan?')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Ya, Hapus Baris/i }))
    await waitFor(() => {
      expect(screen.queryByText('Hapus Baris Persyaratan?')).not.toBeInTheDocument()
    })
    expect(screen.queryByText('Proyek analisis data operasional atau riset kampus')).not.toBeInTheDocument()
  })

  it('displays unsaved notice, maps 422 validation errors on Simpan, and persists via PUT /requirements', async () => {
    seedSession('admin')
    let putCount = 0
    const savedRef: {
      current: { experience_requirements?: Array<{ description: string }> } | null
    } = { current: null }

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
      if (url.includes('/requirements') && method === 'PUT') {
        putCount += 1
        const parsed = JSON.parse(String(init?.body ?? '{}')) as {
          experience_requirements?: Array<{ description: string }>
        }
        if (putCount === 1) {
          return jsonResponse(
            null,
            422,
            'Validasi persyaratan gagal.',
            { skill_requirements: ['Minimal satu skill Required harus memiliki sumber valid.'] },
          )
        }
        savedRef.current = parsed
        return jsonResponse(
          {
            occupation: INITIAL_REQUIREMENTS.occupation,
            ...parsed,
          },
          200,
          'Persyaratan profesi berhasil diperbarui.',
        )
      }
      if (url.includes('/requirements')) {
        return jsonResponse(INITIAL_REQUIREMENTS)
      }
      return jsonResponse([])
    })

    const user = userEvent.setup()
    renderRequirements()

    expect(
      await screen.findByRole('heading', { name: 'Persyaratan: Analis Data Kesehatan' }),
    ).toBeInTheDocument()

    // Add experience row to trigger unsaved state
    await user.click(screen.getAllByRole('button', { name: /Tambah pengalaman/i })[0])
    const expDialog = await screen.findByRole('dialog')
    await user.type(
      within(expDialog).getByLabelText(/Keterangan Pengalaman \/ Portofolio/i),
      'Magang pengolahan rekam data rumah sakit',
    )
    await user.type(within(expDialog).getByLabelText(/Sumber Referensi/i), 'Standar Profesi')
    await user.click(within(expDialog).getByRole('button', { name: /Terapkan ke Daftar/i }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    expect(
      screen.getByText(/Terdapat perubahan yang belum disimpan ke server\./i),
    ).toBeInTheDocument()

    // First Simpan -> 422 ValidationSummary (unsaved state preserved)
    await user.click(screen.getByRole('button', { name: /^Simpan$/i }))
    expect(
      await screen.findByText(/Minimal satu skill Required harus memiliki sumber valid\./i),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Terdapat perubahan yang belum disimpan ke server\./i),
    ).toBeInTheDocument()

    // Second Simpan -> 200 success & clears unsaved notice
    await user.click(screen.getByRole('button', { name: /^Simpan$/i }))
    expect(
      await screen.findByText(/Persyaratan profesi berhasil disimpan\./i),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(/Terdapat perubahan yang belum disimpan ke server\./i),
    ).not.toBeInTheDocument()
    expect(savedRef.current?.experience_requirements?.[1]?.description).toBe(
      'Magang pengolahan rekam data rumah sakit',
    )
  })
})

import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/Providers'
import { RequireAuth, RequireRole } from '@/app/guards'
import { ROUTES } from '@/config/routes'
import { AdminOccupationFormPage } from '@/features/admin/AdminOccupationFormPage'
import { ForbiddenPage } from '@/features/shared/FoundationPages'
import { AdminLayout } from '@/layouts'
import { setAuthToken, setStoredUser } from '@/lib/storage'

const CATEGORIES = [
  { id: 1, code: 'CAT-TEK', slug: 'teknologi-data', name: 'Teknologi & Data', publication_status: 'Published' },
  { id: 2, code: 'CAT-KES', slug: 'kesehatan', name: 'Kesehatan', publication_status: 'Published' },
]

const SUBCATEGORIES = [
  { id: 11, parent_id: 1, category_id: 1, code: 'SUB-DAT', slug: 'analitik-data', name: 'Analitik Data' },
  { id: 12, parent_id: 2, category_id: 2, code: 'SUB-KLI', slug: 'pelayanan-klinis', name: 'Pelayanan Klinis' },
]

const GROUPS = [
  { id: 101, subcategory_id: 11, code: 'GRP-BI', slug: 'business-intelligence', name: 'Business Intelligence' },
  { id: 102, subcategory_id: 12, code: 'GRP-PRW', slug: 'keperawatan', name: 'Keperawatan' },
]

const DATA_SOURCES = [
  {
    id: 501,
    source_name: 'SKKNI Bidang Data & Analitik',
    source_type: 'Regulasi Pemerintah',
    url: 'https://contoh.id/skkni-data',
    verified_at: '2026-01-15',
  },
]

const EXISTING_OCCUPATION = {
  id: 21,
  code: 'OCC-21',
  slug: 'analis-data-bisnis',
  name: 'Analis Data Bisnis',
  summary: 'Mengolah data operasional menjadi informasi pengambilan keputusan.',
  description: 'Profesi ini merancang metrik, laporan, dan analisis tren kinerja organisasi.',
  category: { id: 1, name: 'Teknologi & Data', slug: 'teknologi-data' },
  subcategory: { id: 11, name: 'Analitik Data', slug: 'analitik-data' },
  group: { id: 101, name: 'Business Intelligence', slug: 'business-intelligence' },
  activities: ['Membersihkan himpunan data penjualan', 'Menyusun dasbor metrik mingguan'],
  responsibilities: ['Menjaga konsistensi definisi indikator kinerja'],
  workplace_summary: 'Lingkungan kerja perkantoran dan kolaborasi lintas divisi secara hybrid.',
  education_requirements: [],
  skill_requirements: [],
  experience_notes: null,
  development_summary: null,
  regulation_note: null,
  related_occupations: [],
  sources: [
    {
      source_name: 'SKKNI Bidang Data & Analitik',
      source_type: 'Regulasi Pemerintah',
      source_url: 'https://contoh.id/skkni-data',
      verified_at: '2026-01-15',
    },
  ],
  publication_status: 'Draft' as const,
}

function jsonResponse(data: unknown, status = 200, message = 'OK', errors: Record<string, string[]> = {}) {
  return new Response(
    JSON.stringify({
      data,
      message,
      errors,
      meta: {},
      request_id: 'req_test_a04',
    }),
    {
      status,
      headers: { 'Content-Type': 'application/json' },
    },
  )
}

function seedSession(role: 'admin' | 'user' = 'admin') {
  setAuthToken(`tok_${role}_a04`)
  setStoredUser({
    id: role === 'admin' ? 1 : 9,
    display_name: role === 'admin' ? 'Admin Kurator' : 'Pengguna Biasa',
    email: `${role}@contoh.id`,
    role,
    status: 'active',
  })
}

function renderA04(initialPath: string) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path={ROUTES.LOGIN} element={<div>Halaman Login P06</div>} />
          <Route path={ROUTES.FORBIDDEN} element={<ForbiddenPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<RequireRole allowedRoles={['admin']} />}>
              <Route element={<AdminLayout />}>
                <Route path={ROUTES.ADMIN_OCCUPATIONS} element={<div>Halaman Daftar Profesi A03</div>} />
                <Route path={ROUTES.ADMIN_OCCUPATION_NEW} element={<AdminOccupationFormPage />} />
                <Route path={ROUTES.ADMIN_OCCUPATION_EDIT} element={<AdminOccupationFormPage />} />
                <Route
                  path={ROUTES.ADMIN_OCCUPATION_REQUIREMENTS}
                  element={<div>Halaman Persyaratan Profesi A05</div>}
                />
                <Route path={ROUTES.ADMIN_REVIEW} element={<div>Halaman Antrean Review A14</div>} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  )
}

function mockStandardFetch(overrides?: {
  onPostOccupation?: (body: Record<string, unknown>) => Response
  onPutOccupation?: (body: Record<string, unknown>) => Response
  onArchiveOccupation?: () => Response
  occupationDetail?: Response
  taxonomyFail?: boolean
}) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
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

    if (url.includes('/api/admin/categories')) {
      if (overrides?.taxonomyFail) {
        return jsonResponse(null, 500, 'Gagal memuat kategori')
      }
      return jsonResponse(CATEGORIES)
    }
    if (url.includes('/api/admin/subcategories')) {
      if (overrides?.taxonomyFail) {
        return jsonResponse(null, 500, 'Gagal memuat subkategori')
      }
      return jsonResponse(SUBCATEGORIES)
    }
    if (url.includes('/api/admin/occupation-groups')) {
      if (overrides?.taxonomyFail) {
        return jsonResponse(null, 500, 'Gagal memuat grup')
      }
      return jsonResponse(GROUPS)
    }
    if (url.includes('/api/admin/data-sources')) {
      return jsonResponse(DATA_SOURCES)
    }

    if (url.endsWith('/api/admin/occupations') && method === 'POST') {
      const parsed = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {}
      if (overrides?.onPostOccupation) {
        return overrides.onPostOccupation(parsed)
      }
      return jsonResponse({ ...EXISTING_OCCUPATION, ...parsed, id: 99 }, 201, 'Profesi dibuat')
    }

    if (/\/api\/admin\/occupations\/\d+\/archive$/.test(url) && method === 'POST') {
      if (overrides?.onArchiveOccupation) {
        return overrides.onArchiveOccupation()
      }
      return jsonResponse({ ...EXISTING_OCCUPATION, publication_status: 'Archived' }, 200, 'Diarsipkan')
    }

    if (/\/api\/admin\/occupations\/\d+$/.test(url) && method === 'GET') {
      return overrides?.occupationDetail ?? jsonResponse(EXISTING_OCCUPATION)
    }

    if (/\/api\/admin\/occupations\/\d+$/.test(url) && method === 'PUT') {
      const parsed = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {}
      if (overrides?.onPutOccupation) {
        return overrides.onPutOccupation(parsed)
      }
      return jsonResponse({ ...EXISTING_OCCUPATION, ...parsed }, 200, 'Diperbarui')
    }

    return jsonResponse(null, 404, 'Not found')
  })
}

async function selectRadixOption(user: ReturnType<typeof userEvent.setup>, label: RegExp, optionText: RegExp) {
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

describe('A04 — Occupation Form (/admin/profesi/baru & /admin/profesi/:id)', () => {
  it('blocks non-admin user role with 403 Forbidden', async () => {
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

    renderA04(ROUTES.ADMIN_OCCUPATION_NEW)
    expect(await screen.findByText('Akses Tidak Diizinkan')).toBeInTheDocument()
  })

  it('auto-generates slug, enforces parent-child taxonomy reset, and prevents mutation on invalid submission', async () => {
    seedSession('admin')
    const fetchSpy = mockStandardFetch()
    const user = userEvent.setup()

    renderA04(ROUTES.ADMIN_OCCUPATION_NEW)

    expect(await screen.findByRole('heading', { name: 'Tambah Profesi Baru' })).toBeInTheDocument()
    expect(screen.getByText('Draft')).toBeInTheDocument()

    // Try sending empty form -> blocks POST mutation & shows validation summary
    await user.click(screen.getByRole('button', { name: /Kirim untuk Review/i }))
    expect(
      (await screen.findAllByText(/Nama profesi wajib diisi\./i)).length,
    ).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText(/Kode profesi wajib diisi\./i).length).toBeGreaterThanOrEqual(2)

    const postCalls = fetchSpy.mock.calls.filter(([, init]) => (init?.method ?? 'GET').toUpperCase() === 'POST')
    expect(postCalls).toHaveLength(0)

    // Auto-slug from name
    const nameInput = screen.getByLabelText(/Nama Profesi/i)
    await user.type(nameInput, 'Analis Data Kesehatan')
    expect(screen.getByLabelText(/Slug URL/i)).toHaveValue('analis-data-kesehatan')

    // Cascading taxonomy: select category 1 -> sub 11 -> group 101 -> change to category 2 resets children
    await selectRadixOption(user, /Kategori Bidang/i, /CAT-TEK — Teknologi & Data/)
    await selectRadixOption(user, /Subkategori/i, /SUB-DAT — Analitik Data/)
    await selectRadixOption(user, /Grup Profesi/i, /GRP-BI — Business Intelligence/)

    await selectRadixOption(user, /Kategori Bidang/i, /CAT-KES — Kesehatan/)
    expect(screen.getByRole('combobox', { name: /Subkategori/i })).toHaveTextContent(/Pilih subkategori/i)
    expect(screen.getByRole('combobox', { name: /Grup Profesi/i })).toBeDisabled()
  })

  it('distinguishes Simpan sebagai Draft vs Kirim untuk Review and navigates on draft creation', async () => {
    seedSession('admin')
    let capturedPayload: Record<string, unknown> | null = null
    mockStandardFetch({
      onPostOccupation: (body) => {
        capturedPayload = body
        return jsonResponse(
          {
            ...EXISTING_OCCUPATION,
            id: 77,
            code: String(body.code),
            slug: String(body.slug),
            name: String(body.name),
            publication_status: 'Draft',
          },
          201,
          'Draft tersimpan',
        )
      },
    })
    const user = userEvent.setup()

    renderA04(ROUTES.ADMIN_OCCUPATION_NEW)
    expect(await screen.findByRole('heading', { name: 'Tambah Profesi Baru' })).toBeInTheDocument()

    await user.type(screen.getByLabelText(/Nama Profesi/i), 'Perawat Komunitas')
    await user.type(screen.getByLabelText(/Kode Profesi/i), 'OCC-77')
    await selectRadixOption(user, /Kategori Bidang/i, /CAT-KES — Kesehatan/)
    await selectRadixOption(user, /Subkategori/i, /SUB-KLI — Pelayanan Klinis/)
    await selectRadixOption(user, /Grup Profesi/i, /GRP-PRW — Keperawatan/)

    // Clicking Kirim untuk Review without description/activities/sources blocks submission
    await user.click(screen.getByRole('button', { name: /Kirim untuk Review/i }))
    expect(
      (await screen.findAllByText(/Deskripsi profesi wajib diisi sebelum mengirim review\./i)).length,
    ).toBeGreaterThanOrEqual(2)
    expect(capturedPayload).toBeNull()

    // Clicking Simpan sebagai Draft succeeds with minimal required fields
    await user.click(screen.getByRole('button', { name: /Simpan sebagai Draft/i }))

    await waitFor(() => {
      expect(capturedPayload).not.toBeNull()
    })
    expect(capturedPayload).toMatchObject({
      code: 'OCC-77',
      slug: 'perawat-komunitas',
      name: 'Perawat Komunitas',
      category_id: 2,
      subcategory_id: 12,
      group_id: 102,
      publication_status: 'Draft',
    })

    // Transitions cleanly to edit route /admin/profesi/77 with Kelola Persyaratan (A05)
    expect(
      await screen.findByRole('link', { name: /Kelola Persyaratan/i }),
    ).toHaveAttribute('href', '/admin/profesi/77/persyaratan')
    expect(screen.getByText(/Draft profesi berhasil disimpan\./i)).toBeInTheDocument()
  })

  it('loads edit mode prefill, maps server 422 errors, submits Review, and supports Archive confirmation', async () => {
    seedSession('admin')
    let putCalls = 0
    mockStandardFetch({
      onPutOccupation: (body) => {
        putCalls += 1
        if (putCalls === 1) {
          return jsonResponse(
            null,
            422,
            'Validasi server gagal.',
            { code: ['Kode profesi sudah dipakai oleh entri lain.'] },
          )
        }
        return jsonResponse(
          {
            ...EXISTING_OCCUPATION,
            ...body,
            publication_status: 'Review',
          },
          200,
          'Dikirim ke antrean review.',
        )
      },
    })
    const user = userEvent.setup()

    renderA04('/admin/profesi/21')

    expect(await screen.findByRole('heading', { name: 'Analis Data Bisnis' })).toBeInTheDocument()
    expect(screen.getByLabelText(/Kode Profesi/i)).toHaveValue('OCC-21')
    expect(screen.getByRole('textbox', { name: /^Aktivitas 1$/i })).toHaveValue(
      'Membersihkan himpunan data penjualan',
    )
    expect(screen.getByRole('textbox', { name: /^Tanggung jawab 1$/i })).toHaveValue(
      'Menjaga konsistensi definisi indikator kinerja',
    )
    expect(screen.getByLabelText(/Nama Sumber/i)).toHaveValue('SKKNI Bidang Data & Analitik')

    // First submit triggers 422 mapping
    await user.click(screen.getByRole('button', { name: /Kirim untuk Review/i }))
    expect(
      (await screen.findAllByText(/Kode profesi sudah dipakai oleh entri lain\./i)).length,
    ).toBeGreaterThanOrEqual(1)

    // Second submit succeeds & updates StatusLabel to Review
    await user.click(screen.getByRole('button', { name: /Kirim untuk Review/i }))
    expect(await screen.findByText(/Profesi dikirim ke antrean review\./i)).toBeInTheDocument()
    expect(screen.getByText('Review')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Lihat Antrean Review/i })).toHaveAttribute(
      'href',
      ROUTES.ADMIN_REVIEW,
    )

    // Archive confirmation flow
    await user.click(screen.getByRole('button', { name: /Arsipkan Profesi/i }))
    expect(await screen.findByText('Arsipkan Profesi Ini?')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Ya, Arsipkan Profesi/i }))

    expect(await screen.findByText(/Profesi berhasil diarsipkan\./i)).toBeInTheDocument()
    expect(screen.getByText('Archived')).toBeInTheDocument()
  })

  it('renders 404 NotFoundState when occupation does not exist', async () => {
    seedSession('admin')
    mockStandardFetch({
      occupationDetail: jsonResponse(null, 404, 'Profesi tidak ditemukan'),
    })

    renderA04('/admin/profesi/999')
    expect(await screen.findByText('Profesi Tidak Ditemukan')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Kembali ke Daftar Profesi/i })).toHaveAttribute(
      'href',
      ROUTES.ADMIN_OCCUPATIONS,
    )
  })

  it('displays taxonomy load warning and allows retrying when taxonomy fails', async () => {
    seedSession('admin')
    let shouldFailTaxonomy = true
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
      if (url.includes('/api/admin/categories')) {
        return shouldFailTaxonomy
          ? jsonResponse(null, 500, 'Taksonomi belum tersedia')
          : jsonResponse(CATEGORIES)
      }
      if (url.includes('/api/admin/subcategories')) {
        return shouldFailTaxonomy
          ? jsonResponse(null, 500, 'Taksonomi belum tersedia')
          : jsonResponse(SUBCATEGORIES)
      }
      if (url.includes('/api/admin/occupation-groups')) {
        return shouldFailTaxonomy
          ? jsonResponse(null, 500, 'Taksonomi belum tersedia')
          : jsonResponse(GROUPS)
      }
      return jsonResponse([])
    })
    const user = userEvent.setup()

    renderA04(ROUTES.ADMIN_OCCUPATION_NEW)
    expect(
      await screen.findByText(/Daftar taksonomi belum berhasil dimuat dari server\./i),
    ).toBeInTheDocument()

    shouldFailTaxonomy = false
    await user.click(screen.getByRole('button', { name: /Muat Ulang Taksonomi/i }))
    await waitFor(() => {
      expect(
        screen.queryByText(/Daftar taksonomi belum berhasil dimuat dari server\./i),
      ).not.toBeInTheDocument()
    })
  })
})

import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError, adminApi, authApi } from '@/api'
import { AppProviders } from '@/app/Providers'
import { RequireAuth, RequireRole } from '@/app/guards'
import { ROUTES } from '@/config/routes'
import { AdminTaxonomyPage } from '@/features/admin/AdminTaxonomyPage'
import { ForbiddenPage } from '@/features/shared/FoundationPages'
import { AdminLayout } from '@/layouts'
import { setAuthToken, setStoredUser } from '@/lib/storage'

function seedAdminSession() {
  setAuthToken('tok_admin_a02')
  setStoredUser({
    id: 1,
    display_name: 'Admin CareerPath',
    email: 'admin@contoh.id',
    role: 'admin',
    status: 'active',
  })

  vi.spyOn(authApi, 'getMe').mockResolvedValue({
    data: {
      id: 1,
      display_name: 'Admin CareerPath',
      email: 'admin@contoh.id',
      role: 'admin',
      status: 'active',
    },
    message: 'OK',
    meta: {},
    request_id: 'req_me_admin_a02',
  })
}

function renderA02(initialEntry = ROUTES.ADMIN_TAXONOMY) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path={ROUTES.FORBIDDEN} element={<ForbiddenPage />} />
          <Route path={ROUTES.LOGIN} element={<div>P06 Login Target</div>} />
          <Route element={<RequireAuth />}>
            <Route element={<RequireRole allowedRoles={['admin']} />}>
              <Route element={<AdminLayout pageTitle="Panel Administrasi CareerPath" />}>
                <Route path={ROUTES.ADMIN_HOME} element={<div>A01 Admin Home</div>} />
                <Route path={ROUTES.ADMIN_TAXONOMY} element={<AdminTaxonomyPage />} />
                <Route
                  path={ROUTES.ADMIN_OCCUPATIONS}
                  element={<div>A03 Occupation Management Target</div>}
                />
              </Route>
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  )
}

function mockInitialTaxonomyApis() {
  const catSpy = vi.spyOn(adminApi, 'getCategories').mockResolvedValue({
    data: [
      {
        id: 'cat-1',
        code: 'CAT-KES',
        name: 'Kesehatan',
        description: 'Bidang perawatan dan kesehatan.',
        publication_status: 'Published',
      },
    ],
    message: 'OK',
    meta: { current_page: 1, per_page: 20, total: 1, last_page: 1 },
    request_id: 'req_cat',
  })

  const subSpy = vi.spyOn(adminApi, 'getSubcategories').mockResolvedValue({
    data: [
      {
        id: 'sub-10',
        parent_id: 'cat-1',
        category_id: 'cat-1',
        code: 'SUB-KEP',
        name: 'Keperawatan',
        description: 'Asuhan keperawatan klinis.',
        publication_status: 'Published',
      },
    ],
    message: 'OK',
    meta: { current_page: 1, per_page: 20, total: 1, last_page: 1 },
    request_id: 'req_sub',
  })

  const grpSpy = vi.spyOn(adminApi, 'getOccupationGroups').mockResolvedValue({
    data: [
      {
        id: 'grp-100',
        subcategory_id: 'sub-10',
        code: 'GRP-PKL',
        name: 'Perawat Klinis',
        description: 'Kelompok tenaga keperawatan fasilitas klinis.',
        publication_status: 'Draft',
      },
    ],
    message: 'OK',
    meta: { current_page: 1, per_page: 20, total: 1, last_page: 1 },
    request_id: 'req_grp',
  })

  return { catSpy, subSpy, grpSpy }
}

describe('A02 Admin Taxonomy Management', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    window.sessionStorage.clear()
  })

  it('rejects non-admin users via RequireRole with ForbiddenState', async () => {
    setAuthToken('tok_user_a02')
    setStoredUser({
      id: 7,
      display_name: 'Rina',
      email: 'rina@contoh.id',
      role: 'user',
      status: 'active',
    })
    vi.spyOn(authApi, 'getMe').mockResolvedValue({
      data: {
        id: 7,
        display_name: 'Rina',
        email: 'rina@contoh.id',
        role: 'user',
        status: 'active',
      },
      message: 'OK',
      meta: {},
      request_id: 'req_user_403',
    })

    renderA02()
    expect(await screen.findByText('Akses Tidak Diizinkan')).toBeInTheDocument()
  })

  it('loads hierarchy from API and supports drill-down from Category -> Subcategory -> Group without uncontracted archive on children', async () => {
    const user = userEvent.setup()
    seedAdminSession()
    const { catSpy, subSpy, grpSpy } = mockInitialTaxonomyApis()

    renderA02()

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Manajemen Taksonomi Karier',
      }),
    ).toBeInTheDocument()
    expect(
      (await screen.findAllByText('Kesehatan')).length,
    ).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('CAT-KES').length).toBeGreaterThanOrEqual(1)

    // Verify AdminLayout stays intact without Analitik Produk
    expect(screen.queryByText(/Analitik Produk/i)).not.toBeInTheDocument()

    // Drill down Category -> Subcategory
    const subButtons = await screen.findAllByRole('button', {
      name: /Lihat Subkategori/,
    })
    await user.click(subButtons[0])

    expect(
      await screen.findByText(/Menampilkan subkategori pada kategori: Kesehatan/),
    ).toBeInTheDocument()
    expect(
      (await screen.findAllByText('Keperawatan')).length,
    ).toBeGreaterThanOrEqual(1)
    expect(
      screen.queryByRole('button', { name: /Arsip subkategori/i }),
    ).not.toBeInTheDocument()

    // Drill down Subcategory -> Group
    const grpButtons = await screen.findAllByRole('button', {
      name: /Lihat Grup/,
    })
    await user.click(grpButtons[0])

    expect(
      await screen.findByText(/Menampilkan grup profesi pada subkategori: Keperawatan/),
    ).toBeInTheDocument()
    expect(
      (await screen.findAllByText('Perawat Klinis')).length,
    ).toBeGreaterThanOrEqual(1)
    expect(
      screen.queryByRole('button', { name: /Arsip grup/i }),
    ).not.toBeInTheDocument()

    expect(catSpy).toHaveBeenCalled()
    expect(subSpy).toHaveBeenCalled()
    expect(grpSpy).toHaveBeenCalled()
  })

  it('validates create form client-side (zero API mutation on invalid), creates category, handles 422, edits, and archives with ConfirmDialog', async () => {
    const user = userEvent.setup()
    seedAdminSession()
    mockInitialTaxonomyApis()

    const createSpy = vi
      .spyOn(adminApi, 'createCategory')
      .mockRejectedValueOnce(
        new ApiClientError({
          kind: 'validation',
          status: 422,
          message: 'Validasi gagal',
          errors: { code: ['Kode sudah digunakan.'] },
          request_id: 'req_422_cat',
        }),
      )
      .mockResolvedValueOnce({
        data: {
          id: 'cat-2',
          code: 'CAT-DIG',
          name: 'Teknologi dan Digital',
          description: 'Pengembangan sistem dan data.',
          publication_status: 'Draft',
        },
        message: 'Created',
        meta: {},
        request_id: 'req_cat_create',
      })

    const updateSpy = vi.spyOn(adminApi, 'updateCategory').mockResolvedValue({
      data: {
        id: 'cat-1',
        code: 'CAT-KES',
        name: 'Kesehatan Masyarakat',
        description: 'Diperbarui.',
        publication_status: 'Published',
      },
      message: 'Updated',
      meta: {},
      request_id: 'req_cat_update',
    })

    const archiveSpy = vi.spyOn(adminApi, 'archiveCategory').mockResolvedValue({
      data: {
        id: 'cat-1',
        code: 'CAT-KES',
        name: 'Kesehatan',
        description: null,
        publication_status: 'Archived',
      },
      message: 'Archived',
      meta: {},
      request_id: 'req_cat_archive',
    })

    renderA02()
    await screen.findAllByText('CAT-KES')

    // 1. Open Create Category dialog & submit empty -> validation blocks API call
    await user.click(screen.getByRole('button', { name: 'Tambah Kategori' }))
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(screen.getAllByText('Kode wajib diisi.').length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText('Nama wajib diisi.').length).toBeGreaterThanOrEqual(2)
    expect(createSpy).not.toHaveBeenCalled()

    // 2. Fill fields -> first call triggers 422, second succeeds
    await user.type(screen.getByLabelText(/^Kode/), 'CAT-DIG')
    await user.type(screen.getByLabelText(/^Nama/), 'Teknologi dan Digital')
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(
      (await screen.findAllByText('Kode sudah digunakan.')).length,
    ).toBeGreaterThanOrEqual(2)

    await user.click(screen.getByRole('button', { name: 'Simpan' }))
    expect(
      await screen.findByText('Kategori berhasil ditambahkan'),
    ).toBeInTheDocument()
    expect(createSpy).toHaveBeenCalledTimes(2)

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    // 3. Edit existing category
    const editButtons = await screen.findAllByRole('button', {
      name: 'Edit kategori Kesehatan',
    })
    await user.click(editButtons[0])
    const nameInput = await screen.findByLabelText(/^Nama/)
    await user.clear(nameInput)
    await user.type(nameInput, 'Kesehatan Masyarakat')
    await user.click(screen.getByRole('button', { name: 'Perbarui' }))

    expect(
      await screen.findByText('Kategori berhasil diperbarui'),
    ).toBeInTheDocument()
    expect(updateSpy).toHaveBeenCalledWith('cat-1', {
      code: 'CAT-KES',
      name: 'Kesehatan Masyarakat',
      description: 'Bidang perawatan dan kesehatan.',
      publication_status: 'Published',
    })

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    // 4. Archive Category opens ConfirmDialog -> confirms
    const archiveButtons = await screen.findAllByRole('button', {
      name: 'Arsip kategori Kesehatan',
    })
    await user.click(archiveButtons[0])
    expect(
      await screen.findByText('Arsipkan Kategori "Kesehatan"?'),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Ya, Arsipkan' }))

    await waitFor(() => {
      expect(archiveSpy).toHaveBeenCalledWith('cat-1')
    })
    expect(
      await screen.findByText('Kategori berhasil diarsipkan'),
    ).toBeInTheDocument()
  })

  it('handles EmptyState and ErrorState with retry cleanly when API fails or returns zero items', async () => {
    const user = userEvent.setup()
    seedAdminSession()

    const catSpy = vi
      .spyOn(adminApi, 'getCategories')
      .mockRejectedValueOnce(
        new ApiClientError({
          kind: 'network',
          status: null,
          message: 'Koneksi ke server terganggu.',
          errors: {},
          request_id: null,
        }),
      )
      .mockRejectedValueOnce(
        new ApiClientError({
          kind: 'network',
          status: null,
          message: 'Koneksi ke server terganggu.',
          errors: {},
          request_id: null,
        }),
      )
      .mockResolvedValue({
        data: [],
        message: 'OK',
        meta: { current_page: 1, per_page: 20, total: 0, last_page: 1 },
        request_id: 'req_empty_a02',
      })

    vi.spyOn(adminApi, 'getSubcategories').mockResolvedValue({
      data: [],
      message: 'OK',
      meta: { current_page: 1, per_page: 20, total: 0, last_page: 1 },
      request_id: 'req_sub_empty',
    })
    vi.spyOn(adminApi, 'getOccupationGroups').mockResolvedValue({
      data: [],
      message: 'OK',
      meta: { current_page: 1, per_page: 20, total: 0, last_page: 1 },
      request_id: 'req_grp_empty',
    })

    renderA02()

    expect(
      await screen.findByText('Daftar kategori belum dapat dimuat'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }))

    expect(
      await screen.findByText('Belum ada kategori taksonomi'),
    ).toBeInTheDocument()
    expect(catSpy).toHaveBeenCalled()
  })
})

import { ArrowRight } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiClientError, normalizeUnknownError, publicApi, userApi } from '@/api'
import { useToast } from '@/app/useToast'
import {
  Breadcrumb,
  Button,
  Card,
  CardContent,
  ErrorState,
  FormField,
  LoadingState,
  NoticeBanner,
  Select,
  type SelectOption,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import type {
  CategoryDto,
  OccupationGroupDto,
  OpaqueId,
  PublicationStatus,
  SubcategoryDto,
} from '@/types'
import {
  loadExplorationDraft,
  saveExplorationDraft,
} from './explorationDraftStorage'

function isPublishedOrPublicVisible(status?: PublicationStatus): boolean {
  return status === undefined || status === 'Published'
}

type SubmitMode = 'filter' | 'all' | 'undecided'

export function HierarchicalCareerFilterPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const prefersReducedMotion = useReducedMotionPreference()

  const initialDraft = useMemo(() => loadExplorationDraft(), [])

  const [activityPreferences] = useState<string[]>(
    () => initialDraft.activity_preferences,
  )
  const [categoryId, setCategoryId] = useState<OpaqueId | null>(
    () => initialDraft.category_id,
  )
  const [subcategoryId, setSubcategoryId] = useState<OpaqueId | null>(
    () => initialDraft.subcategory_id,
  )
  const [groupId, setGroupId] = useState<OpaqueId | null>(
    () => initialDraft.group_id,
  )

  const [categories, setCategories] = useState<CategoryDto[]>([])
  const [subcategories, setSubcategories] = useState<SubcategoryDto[]>([])
  const [groups, setGroups] = useState<OccupationGroupDto[]>([])

  const [reloadNonce, setReloadNonce] = useState(0)
  const [isLoadingCategories, setIsLoadingCategories] = useState(true)
  const [isLoadingSubcategories, setIsLoadingSubcategories] = useState(
    () => initialDraft.category_id !== null && initialDraft.category_id !== '',
  )
  const [isLoadingGroups, setIsLoadingGroups] = useState(
    () => initialDraft.subcategory_id !== null && initialDraft.subcategory_id !== '',
  )

  const [categoriesError, setCategoriesError] = useState<ApiClientError | null>(null)
  const [childrenError, setChildrenError] = useState<ApiClientError | null>(null)
  const [proposedGroupsUnavailable, setProposedGroupsUnavailable] = useState(false)
  const [submitError, setSubmitError] = useState<ApiClientError | null>(null)
  const [submittingMode, setSubmittingMode] = useState<SubmitMode | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      try {
        const response = await publicApi.getCategories(undefined, controller.signal)
        if (controller.signal.aborted) {
          return
        }
        const published = (response.data ?? []).filter((item) =>
          isPublishedOrPublicVisible(item.publication_status),
        )
        setCategories(published)
      } catch (error) {
        if (!controller.signal.aborted) {
          setCategoriesError(normalizeUnknownError(error))
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingCategories(false)
        }
      }
    })()
    return () => controller.abort()
  }, [reloadNonce])

  const handleRetryCategories = () => {
    setIsLoadingCategories(true)
    setCategoriesError(null)
    setReloadNonce((n) => n + 1)
  }

  useEffect(() => {
    if (categoryId === null || categoryId === '') {
      return
    }

    const controller = new AbortController()
    void (async () => {
      try {
        const response = await publicApi.getSubcategories(categoryId, controller.signal)
        if (controller.signal.aborted) {
          return
        }
        const published = (response.data ?? []).filter((item) =>
          isPublishedOrPublicVisible(item.publication_status),
        )
        setSubcategories(published)
      } catch (error) {
        if (!controller.signal.aborted) {
          setSubcategories([])
          setChildrenError(normalizeUnknownError(error))
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingSubcategories(false)
        }
      }
    })()

    return () => controller.abort()
  }, [categoryId])

  useEffect(() => {
    if (subcategoryId === null || subcategoryId === '') {
      return
    }

    const controller = new AbortController()
    void (async () => {
      try {
        // DOC-04 §6.1 / Table 17: GET /api/public/subcategories/{subcategoryId}/groups is PROPOSED
        // and requires BE-01 approval. If unavailable yet (404/501), allow exploration by category/subcategory.
        const response = await publicApi.getOccupationGroups(
          subcategoryId,
          controller.signal,
        )
        if (controller.signal.aborted) {
          return
        }
        const published = (response.data ?? []).filter((item) =>
          isPublishedOrPublicVisible(item.publication_status),
        )
        setProposedGroupsUnavailable(false)
        setGroups(published)
      } catch (error) {
        if (!controller.signal.aborted) {
          const normalized = normalizeUnknownError(error)
          setGroups([])
          if (normalized.status === 404 || normalized.status === 501) {
            setProposedGroupsUnavailable(true)
          } else {
            setChildrenError(normalized)
          }
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingGroups(false)
        }
      }
    })()

    return () => controller.abort()
  }, [subcategoryId])

  const categoryOptions: SelectOption[] = useMemo(
    () => categories.map((item) => ({ value: String(item.id), label: item.name })),
    [categories],
  )

  const subcategoryOptions: SelectOption[] = useMemo(
    () => subcategories.map((item) => ({ value: String(item.id), label: item.name })),
    [subcategories],
  )

  const groupOptions: SelectOption[] = useMemo(
    () => groups.map((item) => ({ value: String(item.id), label: item.name })),
    [groups],
  )

  const handleCategoryChange = (selectedValue: string) => {
    const matched = categories.find((item) => String(item.id) === selectedValue)
    const nextCategoryId = matched ? matched.id : selectedValue || null

    setCategoryId(nextCategoryId)
    setSubcategoryId(null)
    setGroupId(null)
    setSubcategories([])
    setGroups([])
    setIsLoadingSubcategories(nextCategoryId !== null && nextCategoryId !== '')
    setIsLoadingGroups(false)
    setChildrenError(null)
    setProposedGroupsUnavailable(false)
    setSubmitError(null)

    saveExplorationDraft({
      category_id: nextCategoryId,
      subcategory_id: null,
      group_id: null,
    })
  }

  const handleSubcategoryChange = (selectedValue: string) => {
    const matched = subcategories.find((item) => String(item.id) === selectedValue)
    const nextSubcategoryId = matched ? matched.id : selectedValue || null

    setSubcategoryId(nextSubcategoryId)
    setGroupId(null)
    setGroups([])
    setIsLoadingGroups(nextSubcategoryId !== null && nextSubcategoryId !== '')
    setChildrenError(null)
    setProposedGroupsUnavailable(false)
    setSubmitError(null)

    saveExplorationDraft({
      subcategory_id: nextSubcategoryId,
      group_id: null,
    })
  }

  const handleGroupChange = (selectedValue: string) => {
    const matched = groups.find((item) => String(item.id) === selectedValue)
    const nextGroupId = matched ? matched.id : selectedValue || null
    setGroupId(nextGroupId)
    setSubmitError(null)

    saveExplorationDraft({
      group_id: nextGroupId,
    })
  }

  const handleCreateSession = async (mode: SubmitMode) => {
    setSubmittingMode(mode)
    setSubmitError(null)

    try {
      const payload =
        mode === 'all'
          ? {
              activity_preferences: activityPreferences,
              category_id: null,
              subcategory_id: null,
              group_id: null,
              explore_all: true,
              undecided: false,
            }
          : mode === 'undecided'
            ? {
                activity_preferences: activityPreferences,
                category_id: null,
                subcategory_id: null,
                group_id: null,
                explore_all: false,
                undecided: true,
              }
            : {
                activity_preferences: activityPreferences,
                category_id: categoryId,
                subcategory_id: subcategoryId,
                group_id: groupId,
                explore_all: false,
                undecided: false,
              }

      const response = await userApi.createExplorationSession(payload)
      const sessionData = response.data
      saveExplorationDraft({
        last_session_id: sessionData.session_id,
      })

      navigate(
        `${ROUTES.APP_EXPLORATION_RESULTS}?sessionId=${encodeURIComponent(
          String(sessionData.session_id),
        )}`,
        {
          state: {
            sessionResponse: sessionData,
          },
        },
      )
    } catch (error) {
      const normalized = normalizeUnknownError(error)
      setSubmitError(normalized)
      showToast({
        variant: 'error',
        title: 'Gagal memulai sesi eksplorasi',
        description: normalized.message,
      })
    } finally {
      setSubmittingMode(null)
    }
  }

  const isBusy = submittingMode !== null

  const subcategoryPlaceholder = isLoadingSubcategories
    ? 'Memuat subkategori...'
    : categoryId === null
      ? 'Pilih kategori terlebih dahulu'
      : subcategoryOptions.length === 0
        ? 'Belum tersedia'
        : 'Pilih subkategori'

  const groupPlaceholder = isLoadingGroups
    ? 'Memuat grup profesi...'
    : subcategoryId === null
      ? 'Pilih subkategori terlebih dahulu'
      : groupOptions.length === 0
        ? 'Belum tersedia'
        : 'Pilih grup profesi'

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: 'easeOut' }}
      className="space-y-6"
    >
      <Breadcrumb
        items={[
          { label: 'Kamu Mau Jadi Apa?', to: ROUTES.APP_EXPLORATION_PREFERENCES },
          { label: 'Pilih bidang' },
        ]}
      />

      <header className="space-y-2">
        <h1 className="break-words text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          Pilih bidang yang ingin kamu jelajahi
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-text-muted sm:text-base">
          Mulai dari bidang besar, lalu persempit. Kamu juga bisa melihat semua
          bidang sekaligus.
        </p>
      </header>

      {activityPreferences.length > 0 && (
        <NoticeBanner
          tone="info"
          title="Preferensi aktivitas aktif"
          description={`Menyaring dengan preferensi: ${activityPreferences.join(', ')}`}
        />
      )}

      {isLoadingCategories ? (
        <LoadingState
          title="Memuat taksonomi bidang..."
          description="Mengambil kategori bidang karier berstatus Published."
        />
      ) : categoriesError ? (
        <ErrorState
          title="Daftar kategori bidang gagal dimuat"
          message={categoriesError.message}
          requestId={categoriesError.request_id}
          onRetry={handleRetryCategories}
        />
      ) : (
        <Card>
          <CardContent className="space-y-4 p-5 sm:p-6">
            <div className="grid gap-4 lg:grid-cols-3">
              <FormField id="u04-category" label="Kategori" optional>
                <Select
                  id="u04-category"
                  ariaLabel="Kategori"
                  value={categoryId !== null ? String(categoryId) : ''}
                  onValueChange={handleCategoryChange}
                  options={categoryOptions}
                  placeholder={
                    categoryOptions.length === 0
                      ? 'Belum tersedia'
                      : 'Pilih kategori'
                  }
                  disabled={isBusy || categoryOptions.length === 0}
                />
              </FormField>

              <FormField id="u04-subcategory" label="Subkategori" optional>
                <Select
                  id="u04-subcategory"
                  ariaLabel="Subkategori"
                  value={subcategoryId !== null ? String(subcategoryId) : ''}
                  onValueChange={handleSubcategoryChange}
                  options={subcategoryOptions}
                  placeholder={subcategoryPlaceholder}
                  disabled={
                    isBusy ||
                    categoryId === null ||
                    isLoadingSubcategories ||
                    subcategoryOptions.length === 0
                  }
                />
              </FormField>

              <FormField id="u04-group" label="Grup profesi" optional>
                <Select
                  id="u04-group"
                  ariaLabel="Grup profesi"
                  value={groupId !== null ? String(groupId) : ''}
                  onValueChange={handleGroupChange}
                  options={groupOptions}
                  placeholder={groupPlaceholder}
                  disabled={
                    isBusy ||
                    subcategoryId === null ||
                    isLoadingGroups ||
                    groupOptions.length === 0
                  }
                />
              </FormField>
            </div>

            <p className="text-xs text-text-muted">
              Mengubah kategori akan mengosongkan subkategori dan grup di bawahnya.
            </p>

            {proposedGroupsUnavailable && (
              <NoticeBanner
                tone="info"
                title="Filter grup profesi belum aktif di backend"
                description="Endpoint grup profesi (Proposed, menunggu persetujuan BE-01) belum tersedia. Kamu tetap bisa menekan Lihat Hasil berdasarkan Kategori dan Subkategori."
              />
            )}

            {childrenError && (
              <ErrorState
                title="Sebagian daftar turunan gagal dimuat"
                message={childrenError.message}
                requestId={childrenError.request_id}
                secondaryAction={
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleCategoryChange(String(categoryId ?? ''))}
                  >
                    Muat Ulang Filter
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>
      )}

      {submitError && (
        <ErrorState
          title="Gagal membuat sesi eksplorasi"
          message={submitError.message}
          requestId={submitError.request_id}
          onRetry={() => {
            void handleCreateSession('filter')
          }}
        />
      )}

      {/* Shortcut Options (PDF: stack 1-col full width on mobile, inline on sm+) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <Button
          type="button"
          variant="secondary"
          className="w-full sm:w-auto"
          isLoading={submittingMode === 'all'}
          loadingText="Memuat semua bidang..."
          disabled={isBusy}
          onClick={() => {
            void handleCreateSession('all')
          }}
        >
          Jelajahi Semua Bidang
        </Button>

        <Button
          type="button"
          variant="secondary"
          className="w-full sm:w-auto"
          isLoading={submittingMode === 'undecided'}
          loadingText="Menyiapkan eksplorasi..."
          disabled={isBusy}
          onClick={() => {
            void handleCreateSession('undecided')
          }}
        >
          Belum tahu, bantu saya menjelajah
        </Button>
      </div>

      {/* Primary Navigation Row */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button
          type="button"
          variant="primary"
          isLoading={submittingMode === 'filter'}
          loadingText="Menyiapkan hasil..."
          disabled={isBusy}
          onClick={() => {
            void handleCreateSession('filter')
          }}
        >
          <span>Lihat Hasil</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>

        <Button asChild variant="secondary" disabled={isBusy}>
          <Link to={ROUTES.APP_EXPLORATION_PREFERENCES}>Kembali</Link>
        </Button>
      </div>
    </motion.div>
  )
}

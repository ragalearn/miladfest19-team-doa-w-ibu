import { Suspense, lazy, type ComponentType, type ReactElement } from 'react'
import { createBrowserRouter } from 'react-router-dom'
import {
  GuestOnly,
  RequireAuth,
  RequireDesignBoardEnabled,
  RequireRole,
} from '@/app/guards'
import { LoadingState } from '@/components/ui/States'
import { ROUTES } from '@/config/routes'
import { AdminEducationPage } from '@/features/admin/AdminEducationPage'
import { AdminIndustriesWorkplacesPage } from '@/features/admin/AdminIndustriesWorkplacesPage'
import { AdminOccupationFormPage } from '@/features/admin/AdminOccupationFormPage'
import { AdminOccupationRequirementsPage } from '@/features/admin/AdminOccupationRequirementsPage'
import { AdminOccupationsPage } from '@/features/admin/AdminOccupationsPage'
import { AdminOverviewPage } from '@/features/admin/AdminOverviewPage'
import { AdminRoadmapsPage } from '@/features/admin/AdminRoadmapsPage'
import { AdminSkillsPage } from '@/features/admin/AdminSkillsPage'
import { AdminTaxonomyPage } from '@/features/admin/AdminTaxonomyPage'
import { AdminWorkplaceMappingPage } from '@/features/admin/AdminWorkplaceMappingPage'
import { LazyDesignSystemPage } from '@/features/design-system/LazyDesignSystemPage'
import { ExploreFieldsPage } from '@/features/public/ExploreFieldsPage'
import { FieldExplorerPage } from '@/features/public/FieldExplorerPage'
import { LandingPage } from '@/features/public/LandingPage'
import { LoginPage } from '@/features/public/LoginPage'
import { ProfessionDetailPage } from '@/features/public/ProfessionDetailPage'
import { ProfessionDirectoryPage } from '@/features/public/ProfessionDirectoryPage'
import { RegisterPage } from '@/features/public/RegisterPage'
import { ForbiddenPage, NotFoundPage } from '@/features/shared/FoundationPages'
import {
  AdminLayout,
  DevDesignLayout,
  PublicLayout,
  UserLayout,
} from '@/layouts'

function lazyRoute(
  loader: () => Promise<ComponentType>,
  loadingTitle: string,
): ReactElement {
  const LazyComponent = lazy(async () => ({
    default: await loader(),
  }))
  return (
    <Suspense fallback={<LoadingState title={loadingTitle} />}>
      <LazyComponent />
    </Suspense>
  )
}

export const appRouter = createBrowserRouter([
  // P00 Design System Board (Developer only)
  {
    element: <RequireDesignBoardEnabled />,
    children: [
      {
        path: ROUTES.DESIGN_BOARD,
        element: <DevDesignLayout />,
        children: [{ index: true, element: <LazyDesignSystemPage /> }],
      },
    ],
  },

  // Public Pages P01-P07 + Access State Pages
  {
    element: <PublicLayout />,
    children: [
      { path: ROUTES.HOME, element: <LandingPage /> },
      { path: ROUTES.EXPLORE, element: <ExploreFieldsPage /> },
      { path: ROUTES.EXPLORE_CATEGORY, element: <FieldExplorerPage /> },
      { path: ROUTES.PROFESSIONS, element: <ProfessionDirectoryPage /> },
      { path: ROUTES.PROFESSION_DETAIL, element: <ProfessionDetailPage /> },

      {
        element: <GuestOnly />,
        children: [
          { path: ROUTES.LOGIN, element: <LoginPage /> },
          { path: ROUTES.REGISTER, element: <RegisterPage /> },
        ],
      },

      { path: ROUTES.FORBIDDEN, element: <ForbiddenPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },

  // User Application U01-U18
  {
    element: <RequireAuth />,
    children: [
      {
        element: <RequireRole allowedRoles={['user']} />,
        children: [
          // U01 uses minimal topbar variant of UserLayout
          {
            path: ROUTES.APP_ONBOARDING,
            element: <UserLayout variant="minimal" pageTitle="Onboarding Profil" />,
            children: [
              {
                index: true,
                element: lazyRoute(
                  () => import('@/features/user').then((m) => m.InitialOnboardingPage),
                  'Memuat onboarding profil...',
                ),
              },
            ],
          },

          // U02-U18 use full UserLayout sidebar + topbar
          {
            element: <UserLayout pageTitle="Ruang Karier Pengguna" />,
            children: [
              {
                path: ROUTES.APP_HOME,
                element: lazyRoute(
                  () => import('@/features/user').then((m) => m.UserDashboardPage),
                  'Memuat ringkasan karier...',
                ),
              },
              {
                path: ROUTES.APP_EXPLORATION_PREFERENCES,
                element: lazyRoute(
                  () =>
                    import('@/features/user').then(
                      (m) => m.WorkActivityPreferencesPage,
                    ),
                  'Memuat preferensi aktivitas...',
                ),
              },
              {
                path: ROUTES.APP_EXPLORATION_FILTER,
                element: lazyRoute(
                  () =>
                    import('@/features/user').then(
                      (m) => m.HierarchicalCareerFilterPage,
                    ),
                  'Memuat filter bidang karier...',
                ),
              },
              {
                path: ROUTES.APP_EXPLORATION_RESULTS,
                element: lazyRoute(
                  () =>
                    import('@/features/user').then((m) => m.ExplorationResultsPage),
                  'Memuat hasil eksplorasi...',
                ),
              },
              {
                path: ROUTES.APP_READINESS,
                element: lazyRoute(
                  () =>
                    import('@/features/user').then((m) => m.CareerGoalReadinessPage),
                  'Memuat kesiapan karier...',
                ),
              },
              {
                path: ROUTES.APP_MATCHING,
                element: lazyRoute(
                  () =>
                    import('@/features/user').then((m) => m.CareerMatchingFormPage),
                  'Memuat form pencocokan karier...',
                ),
              },
              {
                path: ROUTES.APP_MATCHING_REVIEW,
                element: lazyRoute(
                  () =>
                    import('@/features/user').then((m) => m.CareerMatchingReviewPage),
                  'Memuat tinjauan profil matching...',
                ),
              },
              {
                path: ROUTES.APP_MATCHING_RESULTS,
                element: lazyRoute(
                  () =>
                    import('@/features/user').then(
                      (m) => m.CareerMatchingResultsPage,
                    ),
                  'Memuat hasil pencocokan karier...',
                ),
              },
              {
                path: ROUTES.APP_WORKPLACE,
                element: lazyRoute(
                  () =>
                    import('@/features/user').then(
                      (m) => m.WorkplaceRecommendationsPage,
                    ),
                  'Memuat informasi tempat kerja...',
                ),
              },
              {
                path: ROUTES.APP_SKILL_GAP,
                element: lazyRoute(
                  () => import('@/features/user').then((m) => m.SkillGapAnalysisPage),
                  'Memuat analisis skill gap...',
                ),
              },
              {
                path: ROUTES.APP_EDUCATION,
                element: lazyRoute(
                  () =>
                    import('@/features/user').then((m) => m.EducationPathFinderPage),
                  'Memuat jalur pendidikan...',
                ),
              },
              {
                path: ROUTES.APP_SKILL_DEVELOPMENT,
                element: lazyRoute(
                  () => import('@/features/user').then((m) => m.SkillDevelopmentPage),
                  'Memuat rekomendasi pengembangan skill...',
                ),
              },
              {
                path: ROUTES.APP_ROADMAP,
                element: lazyRoute(
                  () =>
                    import('@/features/user').then((m) => m.PersonalizedRoadmapPage),
                  'Memuat roadmap personal...',
                ),
              },
              {
                path: ROUTES.APP_SAVED,
                element: lazyRoute(
                  () => import('@/features/user').then((m) => m.SavedCareersPage),
                  'Memuat profesi tersimpan...',
                ),
              },
              {
                path: ROUTES.APP_HISTORY,
                element: lazyRoute(
                  () => import('@/features/user').then((m) => m.AnalysisHistoryPage),
                  'Memuat riwayat analisis...',
                ),
              },
              {
                path: ROUTES.APP_PROFILE,
                element: lazyRoute(
                  () => import('@/features/user').then((m) => m.MyProfilePage),
                  'Memuat profil pengguna...',
                ),
              },
              {
                path: ROUTES.APP_AI_ASSISTANT,
                element: lazyRoute(
                  () => import('@/features/user').then((m) => m.AiAssistantPage),
                  'Memuat asisten karier...',
                ),
              },
            ],
          },
        ],
      },
    ],
  },

  // Admin Panel A01-A20
  {
    element: <RequireAuth />,
    children: [
      {
        element: <RequireRole allowedRoles={['admin']} />,
        children: [
          {
            element: <AdminLayout pageTitle="Panel Administrasi CareerPath" />,
            children: [
              {
                path: ROUTES.ADMIN_HOME,
                element: <AdminOverviewPage />,
              },
              {
                path: ROUTES.ADMIN_TAXONOMY,
                element: <AdminTaxonomyPage />,
              },
              {
                path: ROUTES.ADMIN_OCCUPATIONS,
                element: <AdminOccupationsPage />,
              },
              {
                path: ROUTES.ADMIN_OCCUPATION_NEW,
                element: <AdminOccupationFormPage />,
              },
              {
                path: ROUTES.ADMIN_OCCUPATION_EDIT,
                element: <AdminOccupationFormPage />,
              },
              {
                path: ROUTES.ADMIN_OCCUPATION_REQUIREMENTS,
                element: <AdminOccupationRequirementsPage />,
              },
              {
                path: ROUTES.ADMIN_SKILLS,
                element: <AdminSkillsPage />,
              },
              {
                path: ROUTES.ADMIN_EDUCATION,
                element: <AdminEducationPage />,
              },
              {
                path: ROUTES.ADMIN_INDUSTRY_WORKPLACE,
                element: <AdminIndustriesWorkplacesPage />,
              },
              {
                path: ROUTES.ADMIN_WORKPLACE_MAPPING,
                element: <AdminWorkplaceMappingPage />,
              },
              {
                path: ROUTES.ADMIN_ROADMAPS,
                element: <AdminRoadmapsPage />,
              },
              {
                path: ROUTES.ADMIN_ROADMAP_NEW,
                element: lazyRoute(
                  () => import('@/features/admin').then((m) => m.RoadmapFormPage),
                  'Memuat form roadmap...',
                ),
              },
              {
                path: ROUTES.ADMIN_ROADMAP_EDIT,
                element: lazyRoute(
                  () => import('@/features/admin').then((m) => m.RoadmapFormPage),
                  'Memuat edit roadmap...',
                ),
              },
              {
                path: ROUTES.ADMIN_LEARNING_RESOURCES,
                element: lazyRoute(
                  () =>
                    import('@/features/admin').then((m) => m.LearningResourcesPage),
                  'Memuat panduan dan sumber belajar...',
                ),
              },
              {
                path: ROUTES.ADMIN_SOURCES,
                element: lazyRoute(
                  () => import('@/features/admin').then((m) => m.DataSourcesPage),
                  'Memuat sumber dan verifikasi...',
                ),
              },
              {
                path: ROUTES.ADMIN_REVIEW,
                element: lazyRoute(
                  () => import('@/features/admin').then((m) => m.ContentReviewPage),
                  'Memuat antrean review konten...',
                ),
              },
              {
                path: ROUTES.ADMIN_USERS,
                element: lazyRoute(
                  () => import('@/features/admin').then((m) => m.AdminUsersPage),
                  'Memuat daftar pengguna...',
                ),
              },
              {
                path: ROUTES.ADMIN_AUDIT,
                element: lazyRoute(
                  () => import('@/features/admin').then((m) => m.AuditLogsPage),
                  'Memuat audit log...',
                ),
              },
              {
                path: ROUTES.ADMIN_IMPORT,
                element: lazyRoute(
                  () => import('@/features/admin').then((m) => m.BulkImportPage),
                  'Memuat import data...',
                ),
              },
              {
                path: ROUTES.ADMIN_IMPORT_PREVIEW,
                element: lazyRoute(
                  () => import('@/features/admin').then((m) => m.ImportPreviewPage),
                  'Memuat pratinjau import...',
                ),
              },
              {
                path: ROUTES.ADMIN_IMPORT_RESULT,
                element: lazyRoute(
                  () => import('@/features/admin').then((m) => m.ImportResultPage),
                  'Memuat hasil import...',
                ),
              },
              {
                path: ROUTES.ADMIN_IMPORT_HISTORY,
                element: lazyRoute(
                  () => import('@/features/admin').then((m) => m.ImportHistoryPage),
                  'Memuat riwayat import...',
                ),
              },
            ],
          },
        ],
      },
    ],
  },
])

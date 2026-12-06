import { createBrowserRouter } from 'react-router-dom'
import {
  GuestOnly,
  RequireAuth,
  RequireDesignBoardEnabled,
  RequireRole,
} from '@/app/guards'
import { ROUTES } from '@/config/routes'
import { ExploreFieldsPage } from '@/features/public/ExploreFieldsPage'
import { LazyDesignSystemPage } from '@/features/design-system/LazyDesignSystemPage'
import { LandingPage } from '@/features/public/LandingPage'
import {
  AiAssistantPage,
  AnalysisHistoryPage,
  CareerGoalReadinessPage,
  CareerMatchingFormPage,
  CareerMatchingResultsPage,
  CareerMatchingReviewPage,
  EducationPathFinderPage,
  ExplorationResultsPage,
  HierarchicalCareerFilterPage,
  InitialOnboardingPage,
  MyProfilePage,
  PersonalizedRoadmapPage,
  SavedCareersPage,
  SkillDevelopmentPage,
  SkillGapAnalysisPage,
  UserDashboardPage,
  WorkActivityPreferencesPage,
  WorkplaceRecommendationsPage,
} from '@/features/user'
import {
  AdminUsersPage,
  AuditLogsPage,
  BulkImportPage,
  ContentReviewPage,
  DataSourcesPage,
  ImportHistoryPage,
  ImportPreviewPage,
  ImportResultPage,
  LearningResourcesPage,
  RoadmapFormPage,
} from '@/features/admin'
import {
  ForbiddenPage,
  FoundationRouteShell,
  NotFoundPage,
} from '@/features/shared/FoundationPages'
import {
  AdminLayout,
  DevDesignLayout,
  PublicLayout,
  UserLayout,
} from '@/layouts'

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
      {
        path: ROUTES.EXPLORE_CATEGORY,
        element: <FoundationRouteShell frameCode="P03" />,
      },
      {
        path: ROUTES.PROFESSIONS,
        element: <FoundationRouteShell frameCode="P04" />,
      },
      {
        path: ROUTES.PROFESSION_DETAIL,
        element: <FoundationRouteShell frameCode="P05" />,
      },

      {
        element: <GuestOnly />,
        children: [
          { path: ROUTES.LOGIN, element: <FoundationRouteShell frameCode="P06" /> },
          {
            path: ROUTES.REGISTER,
            element: <FoundationRouteShell frameCode="P07" />,
          },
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
              { index: true, element: <InitialOnboardingPage /> },
            ],
          },

          // U02-U18 use full UserLayout sidebar + topbar
          {
            element: <UserLayout pageTitle="Ruang Karier Pengguna" />,
            children: [
              {
                path: ROUTES.APP_HOME,
                element: <UserDashboardPage />,
              },
              {
                path: ROUTES.APP_EXPLORATION_PREFERENCES,
                element: <WorkActivityPreferencesPage />,
              },
              {
                path: ROUTES.APP_EXPLORATION_FILTER,
                element: <HierarchicalCareerFilterPage />,
              },
              {
                path: ROUTES.APP_EXPLORATION_RESULTS,
                element: <ExplorationResultsPage />,
              },
              {
                path: ROUTES.APP_READINESS,
                element: <CareerGoalReadinessPage />,
              },
              {
                path: ROUTES.APP_MATCHING,
                element: <CareerMatchingFormPage />,
              },
              {
                path: ROUTES.APP_MATCHING_REVIEW,
                element: <CareerMatchingReviewPage />,
              },
              {
                path: ROUTES.APP_MATCHING_RESULTS,
                element: <CareerMatchingResultsPage />,
              },
              {
                path: ROUTES.APP_WORKPLACE,
                element: <WorkplaceRecommendationsPage />,
              },
              {
                path: ROUTES.APP_SKILL_GAP,
                element: <SkillGapAnalysisPage />,
              },
              {
                path: ROUTES.APP_EDUCATION,
                element: <EducationPathFinderPage />,
              },
              {
                path: ROUTES.APP_SKILL_DEVELOPMENT,
                element: <SkillDevelopmentPage />,
              },
              {
                path: ROUTES.APP_ROADMAP,
                element: <PersonalizedRoadmapPage />,
              },
              {
                path: ROUTES.APP_SAVED,
                element: <SavedCareersPage />,
              },
              {
                path: ROUTES.APP_HISTORY,
                element: <AnalysisHistoryPage />,
              },
              {
                path: ROUTES.APP_PROFILE,
                element: <MyProfilePage />,
              },
              {
                path: ROUTES.APP_AI_ASSISTANT,
                element: <AiAssistantPage />,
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
                element: <FoundationRouteShell frameCode="A01" />,
              },
              {
                path: ROUTES.ADMIN_TAXONOMY,
                element: <FoundationRouteShell frameCode="A02" />,
              },
              {
                path: ROUTES.ADMIN_OCCUPATIONS,
                element: <FoundationRouteShell frameCode="A03" />,
              },
              {
                path: ROUTES.ADMIN_OCCUPATION_NEW,
                element: <FoundationRouteShell frameCode="A04" />,
              },
              {
                path: ROUTES.ADMIN_OCCUPATION_EDIT,
                element: <FoundationRouteShell frameCode="A04" />,
              },
              {
                path: ROUTES.ADMIN_OCCUPATION_REQUIREMENTS,
                element: <FoundationRouteShell frameCode="A05" />,
              },
              {
                path: ROUTES.ADMIN_SKILLS,
                element: <FoundationRouteShell frameCode="A06" />,
              },
              {
                path: ROUTES.ADMIN_EDUCATION,
                element: <FoundationRouteShell frameCode="A07" />,
              },
              {
                path: ROUTES.ADMIN_INDUSTRY_WORKPLACE,
                element: <FoundationRouteShell frameCode="A08" />,
              },
              {
                path: ROUTES.ADMIN_WORKPLACE_MAPPING,
                element: <FoundationRouteShell frameCode="A09" />,
              },
              {
                path: ROUTES.ADMIN_ROADMAPS,
                element: <FoundationRouteShell frameCode="A10" />,
              },
              {
                path: ROUTES.ADMIN_ROADMAP_NEW,
                element: <RoadmapFormPage />,
              },
              {
                path: ROUTES.ADMIN_ROADMAP_EDIT,
                element: <RoadmapFormPage />,
              },
              {
                path: ROUTES.ADMIN_LEARNING_RESOURCES,
                element: <LearningResourcesPage />,
              },
              {
                path: ROUTES.ADMIN_SOURCES,
                element: <DataSourcesPage />,
              },
              {
                path: ROUTES.ADMIN_REVIEW,
                element: <ContentReviewPage />,
              },
              {
                path: ROUTES.ADMIN_USERS,
                element: <AdminUsersPage />,
              },
              {
                path: ROUTES.ADMIN_AUDIT,
                element: <AuditLogsPage />,
              },
              {
                path: ROUTES.ADMIN_IMPORT,
                element: <BulkImportPage />,
              },
              {
                path: ROUTES.ADMIN_IMPORT_PREVIEW,
                element: <ImportPreviewPage />,
              },
              {
                path: ROUTES.ADMIN_IMPORT_RESULT,
                element: <ImportResultPage />,
              },
              {
                path: ROUTES.ADMIN_IMPORT_HISTORY,
                element: <ImportHistoryPage />,
              },
            ],
          },
        ],
      },
    ],
  },
])

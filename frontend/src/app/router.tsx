import { createBrowserRouter } from 'react-router-dom'
import {
  GuestOnly,
  RequireAuth,
  RequireDesignBoardEnabled,
  RequireRole,
} from '@/app/guards'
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
              { index: true, element: <FoundationRouteShell frameCode="U01" /> },
            ],
          },

          // U02-U18 use full UserLayout sidebar + topbar
          {
            element: <UserLayout pageTitle="Ruang Karier Pengguna" />,
            children: [
              {
                path: ROUTES.APP_HOME,
                element: <FoundationRouteShell frameCode="U02" />,
              },
              {
                path: ROUTES.APP_EXPLORATION_PREFERENCES,
                element: <FoundationRouteShell frameCode="U03" />,
              },
              {
                path: ROUTES.APP_EXPLORATION_FILTER,
                element: <FoundationRouteShell frameCode="U04" />,
              },
              {
                path: ROUTES.APP_EXPLORATION_RESULTS,
                element: <FoundationRouteShell frameCode="U05" />,
              },
              {
                path: ROUTES.APP_READINESS,
                element: <FoundationRouteShell frameCode="U06" />,
              },
              {
                path: ROUTES.APP_MATCHING,
                element: <FoundationRouteShell frameCode="U07" />,
              },
              {
                path: ROUTES.APP_MATCHING_REVIEW,
                element: <FoundationRouteShell frameCode="U08" />,
              },
              {
                path: ROUTES.APP_MATCHING_RESULTS,
                element: <FoundationRouteShell frameCode="U09" />,
              },
              {
                path: ROUTES.APP_WORKPLACE,
                element: <FoundationRouteShell frameCode="U10" />,
              },
              {
                path: ROUTES.APP_SKILL_GAP,
                element: <FoundationRouteShell frameCode="U11" />,
              },
              {
                path: ROUTES.APP_EDUCATION,
                element: <FoundationRouteShell frameCode="U12" />,
              },
              {
                path: ROUTES.APP_SKILL_DEVELOPMENT,
                element: <FoundationRouteShell frameCode="U13" />,
              },
              {
                path: ROUTES.APP_ROADMAP,
                element: <FoundationRouteShell frameCode="U14" />,
              },
              {
                path: ROUTES.APP_SAVED,
                element: <FoundationRouteShell frameCode="U15" />,
              },
              {
                path: ROUTES.APP_HISTORY,
                element: <FoundationRouteShell frameCode="U16" />,
              },
              {
                path: ROUTES.APP_PROFILE,
                element: <FoundationRouteShell frameCode="U17" />,
              },
              {
                path: ROUTES.APP_AI_ASSISTANT,
                element: <FoundationRouteShell frameCode="U18" />,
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
                element: <FoundationRouteShell frameCode="A11" />,
              },
              {
                path: ROUTES.ADMIN_ROADMAP_EDIT,
                element: <FoundationRouteShell frameCode="A11" />,
              },
              {
                path: ROUTES.ADMIN_LEARNING_RESOURCES,
                element: <FoundationRouteShell frameCode="A12" />,
              },
              {
                path: ROUTES.ADMIN_SOURCES,
                element: <FoundationRouteShell frameCode="A13" />,
              },
              {
                path: ROUTES.ADMIN_REVIEW,
                element: <FoundationRouteShell frameCode="A14" />,
              },
              {
                path: ROUTES.ADMIN_USERS,
                element: <FoundationRouteShell frameCode="A15" />,
              },
              {
                path: ROUTES.ADMIN_AUDIT,
                element: <FoundationRouteShell frameCode="A16" />,
              },
              {
                path: ROUTES.ADMIN_IMPORT,
                element: <FoundationRouteShell frameCode="A17" />,
              },
              {
                path: ROUTES.ADMIN_IMPORT_PREVIEW,
                element: <FoundationRouteShell frameCode="A18" />,
              },
              {
                path: ROUTES.ADMIN_IMPORT_RESULT,
                element: <FoundationRouteShell frameCode="A19" />,
              },
              {
                path: ROUTES.ADMIN_IMPORT_HISTORY,
                element: <FoundationRouteShell frameCode="A20" />,
              },
            ],
          },
        ],
      },
    ],
  },
])

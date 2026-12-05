# CareerPath — FE-02 Foundation Handover Guide

- **Baseline:** `FE01-00` (`G0` & `G1` Frozen)
- **Owner Foundation:** `FE-01`
- **Consumer:** `FE-02` (`U01–U18`, `A11–A20`)

This document explains how **FE-02** integrates with the shared CareerPath frontend foundation under `frontend/` **without** creating duplicate layouts, UI primitives, routers, API clients, or types.

---

## 1. Frozen Rules to Respect

1. **Auth (`API-OD-01`):** Sanctum Personal Access Token (`Authorization: Bearer <token>`), stored in `sessionStorage`, `credentials: 'omit'` (`supports_credentials = false`). Do NOT introduce cookies or CSRF flows.
2. **Environment (`API-OD-10`):** Use `VITE_API_BASE_URL` via `src/config/env.ts` (`http://127.0.0.1:8000/api`). Never hardcode `localhost` URLs in feature pages.
3. **API Payload (`API-OD-03`):** All request/response DTOs use `snake_case`. Treat `id` values as `OpaqueId` (`number | string`).
4. **Scope (`DS-OD-01`):** Strictly 46 frames. **`Analitik Produk` is OUT OF SCOPE** and must remain absent from `AdminLayout`.
5. **Domain Separation (`DOC-02` & `AGENTS.md`):**
   - Never compute matching scores, readiness, or skill gaps in React — render backend responses only.
   - Never treat `null` (`Belum Ada Informasi`) as `0` (`Belum Dimiliki`).
   - Use `src/config/skillLevels.ts` (`CONFIGURED_SKILL_LEVELS`) instead of hardcoding skill level numbers/labels until `API-OD-04` is closed.

---

## 2. How FE-02 Uses Shared Foundations

### A. Shared Layouts (`src/layouts/`)
- `UserLayout` (`U02–U18`): already wraps `/app/*` in `src/app/router.tsx`.
  - Use `<UserLayout variant="minimal">` for `U01` (`'/app/onboarding'`).
  - Sidebar items come from `USER_NAV_ITEMS` (`src/config/navigation.ts`).
- `AdminLayout` (`A11–A20`): already wraps `/admin/*` in `src/app/router.tsx`.
  - Grouped sidebar uses `ADMIN_NAV_GROUPS` (`Ringkasan`, `Master Data`, `Kurasi dan Publikasi`, `Pengguna`, `Import Data`).
- Do **NOT** create duplicate sidebar, header, or drawer components inside feature folders.

### B. Router & Route Guards (`src/app/router.tsx`, `src/app/guards.tsx`, `src/config/routes.ts`)
- All 46 Indonesian route paths are already registered in `ROUTES` and `buildPath` (`src/config/routes.ts`).
- Replace `<FoundationRouteShell frameCode="Uxx" />` / `<FoundationRouteShell frameCode="Axx" />` inside `src/app/router.tsx` with your implemented feature page component as you complete each feature.
- Guards (`RequireAuth`, `RequireRole`, `GuestOnly`) are UX navigation controls only; backend middleware/policy enforces real authorization.

### C. Shared UI Primitives (`src/components/ui`)
Import directly from `@/components/ui`:
- Form & Actions: `Button`, `Input`, `Textarea`, `Select`, `Checkbox`, `RadioGroup`, `FormField`, `ValidationSummary`, `SearchInput`
- Data & Navigation: `Card`, `Table` / `ResponsiveDataTable` (auto mobile stack `<768px`), `Pagination`, `Breadcrumb`, `Tabs`, `Stepper`, `Badge`, `StatusLabel` (always icon + text)
- Feedback & States: `Dialog`, `ConfirmDialog`, `Toast` (`useToast()` from `@/app/useToast`), `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `ForbiddenState`, `NotFoundState`, `NoticeBanner`

### D. Single API Client, Services & Types (`src/api/`, `src/types/`)
- **Single Client:** `src/api/client.ts` (`apiClient`) automatically handles `VITE_API_BASE_URL`, `Authorization: Bearer`, `Accept: application/json`, `credentials: 'omit'`, backend envelope `{ data, message, meta, request_id }`, and `401` session cleanup.
- **Typed Service Modules:** Extend or import from `@/api` (`authApi`, `publicApi`, `userApi`, `adminApi`, `importApi`). Add new endpoint paths only in `src/api/endpoints.ts`.
- **Shared DTOs:** Import domain DTOs from `@/types` (`snake_case`). Add missing contract fields in `src/types/*` instead of redefining inline types inside pages.
- **Shared Errors:** Catch `ApiClientError` (`@/api`) and pass `err.message`, `err.request_id`, and `getFieldError(err.errors, 'field_name')` into `<ErrorState />` or `<FormField error={...} />`.

### E. Design Tokens & Motion (`src/styles/tokens.css`, `src/index.css`)
- Use Tailwind color classes mapped in `@theme inline` (`bg-surface`, `bg-bg`, `text-navy`, `text-text`, `text-text-muted`, `bg-teal-strong`, `border-border`, `border-border-strong`, `text-success`, `text-warning`, `text-danger`).
- Motion is wrapped in `<MotionConfig reducedMotion="user">` at root (`src/app/Providers.tsx`). Keep admin forms snappy and restrained; use `useSelectiveSmoothScroll` only on suitable public pages.

---

## 3. Useful Commands

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173 (P00 Board at /_design)
npm run typecheck  # TypeScript check
npm run lint       # oxlint
npm run test       # Vitest + Testing Library
npm run build      # Production build
```

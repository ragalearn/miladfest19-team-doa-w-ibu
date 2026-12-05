# CareerPath Frontend (`frontend/`)

React + TypeScript + Vite + Tailwind CSS + Radix UI frontend application for CareerPath.

## Prerequisites

- Node.js `>= 22` (`v24` verified)
- `npm` (`11.x` verified; frozen package manager per G1)

## Setup & Scripts

```bash
npm install
cp .env.example .env
npm run dev
```

Default frozen environment values (`G1`):
- Frontend origin: `http://localhost:5173`
- Backend API base URL (`VITE_API_BASE_URL`): `http://127.0.0.1:8000/api`
- Developer Design System Board (`P00`): `http://localhost:5173/_design`

Available scripts:
- `npm run dev` — Start Vite dev server on `http://localhost:5173`
- `npm run typecheck` — Run `tsc -b --noEmit`
- `npm run lint` — Run `oxlint`
- `npm run test` — Run Vitest unit & component tests
- `npm run build` — Typecheck and build production bundle to `dist/`

## Architecture Overview

- `src/app/` — `AppProviders`, `AuthContext` (`sessionStorage` Bearer token), `ToastContext`, route `guards.tsx`, `router.tsx`
- `src/layouts/` — `PublicLayout`, `UserLayout` (default + minimal onboarding), `AdminLayout` (5 groups), `DevDesignLayout`
- `src/components/ui/` — Shared CareerPath-styled Radix/Tailwind primitives & UI states
- `src/api/` — Centralized `apiClient`, `endpoints.ts`, `errorMapper.ts`, and domain API services
- `src/types/` — Shared `snake_case` API DTOs matching `DOC-04`
- `src/config/` — Frozen environment, 46-frame `ROUTES`, navigation, status definitions, skill levels placeholder
- `src/styles/` — Authoritative CareerPath CSS custom properties (`tokens.css`)

See [FE02_FOUNDATION_HANDOVER.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/FE02_FOUNDATION_HANDOVER.md) for FE-02 integration details.

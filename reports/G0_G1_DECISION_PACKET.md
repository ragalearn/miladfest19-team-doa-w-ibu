# CareerPath FE-01 — G0 & G1 Decision Packet

- **Prepared By:** `FE-01` (Frontend Lead, Shared Foundation, Public P01–P07, Admin A01–A10)
- **Based On:** [FE01-00_PREFLIGHT_REPORT.md](file:///d:/Projects/careerpath-frontend/reports/FE01-00_PREFLIGHT_REPORT.md) and audited project documentation (`DOC-00`–`DOC-06` v1.0, `00_MULAI_DI_SINI/` v1.1, `MASTER_PROMPT_UI_CareerPath.md`, `CareerPath_UI_Figma_Export.pdf`, `AGENTS.md`, `.agents/rules/fe01.md`)
- **Date:** 2026-12-05
- **Status:** `DECISION PACKET ONLY — NO OPEN DECISIONS MADE, NO CODE WRITTEN`

---

## 1. Structural & Scope Guardrails Recorded for Approval

Before closing G0 and G1, the following baseline facts and guardrails from the pre-flight audit are explicitly recorded for Project Lead confirmation:

1. **Monorepo Directory Structure (`DOC-03` §4 + verified `origin/feature/be01-career-domain`):**
   - Frontend SPA must live under **`frontend/`**.
   - Laravel 13 REST API lives under **`backend/`** (already initialized on `origin/feature/be01-career-domain`).
   - Do **not** initialize React/Vite at the repository root (correcting the stale `README.md` / `ANTIGRAVITY_START_HERE.md` note referencing a non-existent `app/` folder).
2. **Figma PDF Status (`CareerPath_UI_Figma_Export.pdf`):**
   - The 230-page Figma PDF is a **visual design reference**, not permission to add unscoped features, invent API endpoints, or treat `[CONTOH]` sample values as production data.
   - Authoritative requirements, API contracts, ownership, and open decisions remain in `DOC-00`–`DOC-05`.
3. **`Analitik Produk` Scope Boundary (Figma PDF pp. 150–170, 200, 230):**
   - **`Analitik Produk` is outside the current locked 46-frame scope (`P00`, `P01`–`P07`, `U01`–`U18`, `A01`–`A20`)** unless explicitly approved via formal Scope Change Request by the Project Lead.
   - It also conflicts with `DOC-01`/`DOC-02` (no decorative charts/statistics on `A01`) and `DOC-04` (no analytics endpoints exist).

---

## 2. G0 Readiness Status (Preflight Gate)

| G0 Criterion (`DOC-00` §13.1, `DOC-05` §7, `DOC-03` §19.1) | Current Status | Notes / Evidence |
|---|---|---|
| Documents `DOC-00`–`DOC-06`, Role Prompt, Master UI Prompt, Figma PDF read | **PASS** | Verified in [FE01-00_PREFLIGHT_REPORT.md](file:///d:/Projects/careerpath-frontend/reports/FE01-00_PREFLIGHT_REPORT.md). |
| Repository, branches, and local toolchain inspected | **PASS** | Branch `feature/fe01-foundation`; `node v24.21.0`, `npm 11.19.0`; `pnpm` not installed; `backend/` verified on `origin/feature/be01-career-domain`. |
| Official hackathon countdown reached (5 Dec 2026, 10:00 WIB) | **PASS** | Local time is 5 Dec 2026 after 10:00 WIB. |
| Formal Project Lead baseline approval of `DOC-00`–`DOC-06` (`DRAFT`) | **PENDING** | All source docs (`DOC-00`–`DOC-06`) still show `DRAFT — PROJECT LEAD REVIEW`. |
| Legacy code / clean implementation ruling (`API-OD-12` / `DOC05-OD-06`) | **PENDING** | No written committee permission recorded; clean-room implementation is mandatory by default. |
| Monorepo root (`frontend/` + `backend/`) & branch naming (`DOC05-OD-07`) confirmed | **PENDING** | Current branch is `feature/fe01-foundation` vs `DOC-05` `feature/fe01-shared-public-admin`; `README.md` mentions missing `app/`. |

**G0 Overall Status:** **CONDITIONAL / PENDING APPROVAL** — Technical preflight inspection is complete, but Project Lead sign-off on the draft baseline, `API-OD-12`, `frontend/` + `backend/` layout, and branch policy (`DOC05-OD-07`) is required to formally close G0.

---

## 3. G1 Readiness Status (Contract Freeze Gate)

| G1 Criterion (`DOC-00` §13.1, `DOC-05` §7) | Current Status | Blocking Decisions |
|---|---|---|
| Auth mode & CORS (`API-OD-01`, `API-OD-10`) | **BLOCKED** | Sanctum Bearer vs stateful cookie/session not locked; `backend/config/cors.php` missing; `backend/.env.example` still `sqlite`. |
| Admin/Curator roles & permissions (`API-OD-02`) | **BLOCKED** | Single `admin` vs `admin` + `curator` split and endpoint permission matrix not locked. |
| API envelope, `id`/`slug`, `snake_case`, nullable, pagination & sort (`API-OD-03`) | **BLOCKED** | `P05` `:slug` vs `{occupationId}`, `P04` `sort`/`per_page`, and `GET /api/user` vs `GET /api/me` envelope mismatch. |
| Skill-level framework (`API-OD-04` / `DS-OD-05`) | **PENDING** | Range/labels not locked (frontend can stay config-driven via `config/skillLevels.ts` if temporary config is approved). |
| Design variances & UI library (`DS-OD-01`, `DS-OD-02`, `DS-OD-03`) | **BLOCKED** | `Analitik Produk` exclusion, `"bukan informasi rekrutmen"` wording, radius (`8`/`10`/`12px`), `npm` vs `pnpm`, UI primitive library (`shadcn/ui`/Radix vs custom), motion libraries. |
| Admin `A01`–`A20` split & cross-domain APIs (`DOC05-OD-01`, `API-OD-11`) | **PENDING** | Confirm `DOC-05` §3 ownership (`FE-01`: `A01`–`A10`; `FE-02`: `A11`–`A20`) and `A01` dashboard / archive semantics. |

**G1 Overall Status:** **NOT READY (BLOCKED)** — `FE01-00` implementation (initializing `frontend/`, installing packages, writing `api/client.ts`, `auth`, `router`, `AdminLayout`, and `Public` pages) must wait until the G1 blockers below are answered.

---

## 4. Complete Register of OPEN Decisions

Every `OPEN` decision across `DOC-01` (`OD-*`), `DOC-02` (`DS-OD-*`), `DOC-03` (`TB-OD-*`), `DOC-04` (`API-OD-*`), and `DOC-05` (`DOC05-OD-*`) is listed below. **Recommendations are advisory only and do not constitute final decisions.**

---

### Group A — Critical G0 / G1 Blockers for `FE01-00` Initialization & Foundation

#### 1. `API-OD-01` (cross-ref: `TB-OD-01`, `DOC05-OD-02`, `MASTER_PROMPT` #5) — Sanctum Auth Mode & Lifecycle
- **Why it affects FE-01:** Governs `api/client.ts` request headers/credentials, `AuthProvider`, `P06` login payload (`device_name`), `P07` register auto-login/token storage, logout revocation, and `RequireAuth`.
- **Owner/team responsible:** Project Lead + `BE-01` (with `FE-01` for client contract).
- **Exact decision required:** Choose **Bearer personal access token** (`Authorization: Bearer <token>`) or **Stateful cookie/session**, plus token TTL, client storage mechanism, and logout behavior.
- **Documented options:**
  - *Option A:* Sanctum **Bearer Token** (e.g., 7-day TTL candidate noted in `DOC-03` §9.2, stored in `sessionStorage` or memory, `device_name` on login, `POST /api/auth/logout` revokes token).
  - *Option B:* Sanctum **Stateful Cookie/Session** (`withCredentials: true`, `/sanctum/csrf-cookie`, `SANCTUM_STATEFUL_DOMAINS`, session cookie flags).
- **RECOMMENDATION only:** **Option A (Bearer Token, `sessionStorage`, explicit TTL e.g. 7 days)** — `personal_access_tokens` migration is already present on `origin/feature/be01-career-domain`, and Bearer avoids cross-port CSRF cookie pitfalls between Vite and Laravel during a 24h hackathon.
- **Blocked by this decision:** `api/client.ts` auth adapter, `AuthProvider`, `P06`, `P07`, logout handler, and authenticated `Admin`/`User` API calls.
- **Safe to continue without it:** Design token definitions, static UI primitives (`Button`, `Input`, `Table`, `StatusLabel`), and `P00` board structure (if G0/DS-OD-03 are cleared).

---

#### 2. `API-OD-10` (cross-ref: `OD-08`, `TB-OD-10`, `DOC05-OD-05`) — API Base URL, Ports, CORS & Demo Environment
- **Why it affects FE-01:** Determines `frontend/.env.example` (`VITE_API_BASE_URL`), Vite dev proxy or CORS origin headers, and whether `frontend/` and `backend/` can communicate locally and during demo.
- **Owner/team responsible:** `FE-01` + `BE-01` (Project Lead for demo/hosting environment).
- **Exact decision required:** Lock local dev ports for frontend and backend, `VITE_API_BASE_URL`, allowed `CORS` origins in Laravel (`backend/config/cors.php`), and target demo setup (local single-machine vs LAN vs hosted).
- **Documented options:**
  - *Option A:* Standard local dev ports (e.g., Vite `http://localhost:5173`, Laravel `http://127.0.0.1:8000` / `http://localhost:8000`) with explicit `CORS` allowlist (`Access-Control-Allow-Origin: http://localhost:5173`, no wildcard with credentials).
  - *Option B:* Same-origin Vite dev server proxy (`/api -> http://127.0.0.1:8000`) for local dev + explicit CORS for production/demo build.
  - *Option C:* Deployed staging/demo URLs.
- **RECOMMENDATION only:** **Option A + Option B compatible config** — Use `VITE_API_BASE_URL` in `frontend/.env.example` defaulting to `http://localhost:8000/api` (or `/api` with Vite proxy) and publish `backend/config/cors.php` explicitly allowing `http://localhost:5173` and `http://127.0.0.1:5173`. Confirm exact port values with `BE-01`.
- **Blocked by this decision:** Live HTTP integration (`FE01-01`..`FE01-05`), `frontend/.env.example`, and `G4` integration testing.
- **Safe to continue without it:** Typing `env.ts` to read `import.meta.env.VITE_API_BASE_URL` and running UI against dev-labeled mock adapters (`FE01-00`).

---

#### 3. `API-OD-03` (cross-ref: `TB-OD-07`, `DOC05-OD-03`) — Identifier Format, JSON Casing, Nullability & Pagination/Sort
- **Why it affects FE-01:** Controls all TypeScript DTO interfaces (`src/types/`), `P05` route parameter (`/profesi/:slug` vs `/profesi/:id`), `P04` pagination/sort controls (`per_page=10` vs `20`, `Urutkan: A–Z`), and `ApiResponse` envelope parsing.
- **Owner/team responsible:** `BE-01` + `BE-02` + `FE-01`.
- **Exact decision required:** Lock:
  1. JSON field casing (`snake_case` everywhere vs adapter camelCase).
  2. `P05` lookup identifier (`slug` vs numeric `id` on `GET /api/public/occupations/{idOrSlug}`).
  3. `P04` default `per_page` (`10` per Figma PDF vs `20` per `DOC-02`/`DOC-04`) and allowed `sort` / `sort_direction` whitelist.
  4. Standard `ApiResponse` envelope confirmation (`{ data, message, meta?, errors?, request_id }`) and `GET /api/me` vs `GET /api/user`.
- **Documented options:**
  - *Casing:* `snake_case` in API & DTOs (`DOC-04` §2.1 proposal) OR adapter transform to `camelCase` in `api/client.ts`.
  - *P05 param:* Numeric `id` only (`DOC-04` §6.2) OR `slug` supported (`DOC-02` §8.1 + `DOC-04` Lampiran A1).
  - *Pagination:* `per_page=20` (`DOC-02`/`DOC-04`) OR `per_page=10` (Figma PDF p. 128).
- **RECOMMENDATION only:** Keep **`snake_case` in API and DTOs** (zero mapping drift across 4 devs), support **`slug` or `id` resolution** on `P05` (with `BE-01` supporting slug lookup), standardize `GET /api/me` with `ApiResponse::success`, and agree on `per_page=10` or `20` + `sort=name_asc|name_desc` with `BE-01`.
- **Blocked by this decision:** Finalizing `src/types/*`, `P04` query params, `P05` API fetch, and `FE01-01`/`FE01-03`/`FE01-04` API bindings.
- **Safe to continue without it:** Base `ApiSuccess<T>` / `ApiError` / `PaginationMeta` wrapper types matching `backend/.../ApiResponse.php` and `DOC-04` §3.1–3.4.

---

#### 4. `API-OD-12` (cross-ref: `OD-09`, `TB-OD-12`, `DOC05-OD-06`) — Written Committee Permission for Legacy Code / Repo Reuse
- **Why it affects FE-01:** Determines whether any legacy CareerPath components/code/seeders may be referenced/reused or whether 100% clean-room implementation after countdown is required.
- **Owner/team responsible:** Project Lead (with competition committee as granting authority).
- **Exact decision required:** Confirm whether written committee permission exists for reusing any prior CareerPath source code/backend, or confirm **clean-room implementation**.
- **Documented options:**
  - *Option A:* Written permission obtained and archived -> reuse only within permitted scope.
  - *Option B:* No written permission -> strict clean-room implementation only (`DOC-00` §6.2).
- **RECOMMENDATION only:** **Option B (Strict clean-room implementation)** unless written committee approval is explicitly produced and attached to the repo. Note `origin/feature/be01-career-domain` already started from a fresh Laravel 13 skeleton (`457f53b`).
- **Blocked by this decision:** All product implementation authorization (`G0` gate).
- **Safe to continue without it:** Pre-flight auditing, documentation, planning, and design review only.

---

#### 5. `DS-OD-01` — Design Variances (Figma PDF vs `DOC-02` / `DOC-04` Baseline)
- **Why it affects FE-01:** Directly affects `AdminLayout` sidebar items, `A01`, `A08`, `A14`, `P00` tokens, and `U01` layout wrapper provided by FE-01.
- **Owner/team responsible:** `FE-01` + `FE-02` + Project Lead (and `BE-01` where API-impacting).
- **Exact decision required:** Resolve 5 concrete variances found in `CareerPath_UI_Figma_Export.pdf`:
  1. **`Analitik Produk` (PDF pp. 150–170, 200, 230):** Exclude from `AdminLayout` & `A01` (matching locked 46 frames & `DOC-04`) OR add via Scope CR?
  2. **Workplace wording (`A08` PDF p. 157, `U10` PDF p. 141):** Enforce `DOC-01`/`DOC-02` neutral wording (`"Informasi ini menjelaskan lingkungan kerja profesi, bukan informasi rekrutmen."`) OR keep PDF wording (`"bukan lowongan"`)?
  3. **Default border radius (`P00` / `DOC-02` §3.2):** Lock `8px`, `10px`, or `12px` as default card/control radius (within `8–12px` range).
  4. **`A14` Publish flow (PDF p. 163 vs `DOC-04` §11.3):** Separate `Approve` then `Publish` actions vs single `POST /api/admin/reviews/{reviewId}/approve` (affects shared `StatusLabel`/API types, though `A14` UI is FE-02).
  5. **`U01` Onboarding layout (PDF p. 132):** Minimal topbar (`CareerPath` + `Lewati dulu`) vs full `UserLayout` sidebar.
- **Documented options:** Follow authoritative `DOC-01`/`DOC-02`/`DOC-04` rules vs adopt specific Figma PDF deviations via Change Request.
- **RECOMMENDATION only:**
  1. **Exclude `Analitik Produk`** (outside locked 46-frame scope, violates no-chart rule, has no `DOC-04` API).
  2. Use **`DOC-01`/`DOC-02` neutral wording** without `"lowongan"`.
  3. Lock **`10px` (or `8px` inputs / `12px` cards)** and adopt PDF p. 124's **`#0B7476` (Teal Strong)** and **`#7B8A97` (Border Strong)** tokens for WCAG AA compliance.
  4. Provide a `minimal` header mode for `U01` matching PDF p. 132.
- **Blocked by this decision:** Final `AdminLayout` navigation group `RINGKASAN`, `A01` shortcuts, `A08` copy, and `P00` token/radius spec.
- **Safe to continue without it:** Core color/typography tokens (`#18324B`, `#0F8B8D`, `#0B7476`, `#3D78A8`, `#F7F9FA`, `#FFFFFF`, `#22313F`, `#D8E1E7`, `#7B8A97`).

---

#### 6. `DS-OD-03` (cross-ref: `OD-07` part 2) — Frontend Package Manager, UI Primitives & Motion Stack
- **Why it affects FE-01:** FE-01 is the sole coordinator of `frontend/package.json` and lockfile (`DOC-05` §4.3) and builds all shared UI primitives (`components/ui/*`).
- **Owner/team responsible:** `FE-01` + `FE-02` (Project Lead for dependency/tool changes per `DOC-05` §13.1).
- **Exact decision required:** Lock:
  1. Scaffold directory: **`frontend/`** (`DOC-03` §4) vs root (`ANTIGRAVITY_START_HERE.md`).
  2. Package manager: **`npm`** (already installed `11.19.0`) vs installing **`pnpm`**.
  3. UI component library: **`shadcn/ui` + Radix primitives** vs **Radix primitives + Tailwind** vs **custom accessible Tailwind primitives**.
  4. Icon & motion packages: **`lucide-react`**, **`motion`** (for UI transitions), and whether **`gsap`** / **`lenis`** are installed or omitted for MVP speed.
- **Documented options:**
  - `frontend/` with Vite + React + TypeScript + Tailwind CSS + React Router (`DOC-01`/`DOC-02`/`DOC-03`).
  - `npm` (`package-lock.json`) vs `pnpm` (`pnpm-lock.yaml`).
  - `shadcn/ui`/Radix (`Dialog`, `Tabs`, `Select`) vs custom accessible components.
  - `motion` only vs `motion` + `gsap` + `lenis` (`AGENTS.md`).
- **RECOMMENDATION only:** Initialize inside **`frontend/`** using **`npm`** (zero extra install, works immediately with `node v24.21.0`), **Vite + React 19 + TypeScript (strict) + Tailwind CSS + React Router + `lucide-react` + Radix UI (`@radix-ui/react-dialog`, `@radix-ui/react-tabs`, or `shadcn/ui`) + `motion`** (skip `gsap` unless a specific timeline sequence requires it; keep `lenis` optional/deferred to avoid scroll-hijacking risks with focus/modals).
- **Blocked by this decision:** Running `npm create vite` / initializing `frontend/package.json`, lockfile creation, and building `components/ui/*`.
- **Safe to continue without it:** Planning component APIs and architecture only.

---

### Group B — Other G1 / Cross-Domain Decisions Impacting FE-01 & Integration

#### 7. `API-OD-02` (cross-ref: `OD-04`, `TB-OD-02`, `DOC05-OD-02`) — Admin/Curator Roles & Permission Matrix
- **Why it affects FE-01:** Governs `RequireRole` route guard, `UserRole` enum in `src/types/auth.ts`, `P06` login redirect rules, and whether `AdminLayout` / `A01`–`A10` differentiate `Admin` vs `Curator` (e.g. Figma `A04` & `A14` show `Kurator A` and disabled `Publish` for non-approvers).
- **Owner/team responsible:** Project Lead + `BE-01`.
- **Exact decision required:** Lock whether MVP has a single `admin` role or distinct `admin` + `curator` roles, and define endpoint-level permissions for `A01`–`A20`.
- **Documented options:**
  - *Option A:* Single `admin` role for MVP (`DOC-01` §2 table, `MASTER_PROMPT` §11 Gerbang 9 default).
  - *Option B:* Two administrative roles (`admin` + `curator`, where `curator` can draft/submit review and `admin` approves/publishes/manages users).
- **RECOMMENDATION only:** **Option A (Single `admin` role for MVP)** unless `BE-01` already models `curator` permissions, while keeping `RequireRole` accepting an array of allowed roles (`allowedRoles: UserRole[]`) so adding `curator` later is non-breaking.
- **Blocked by this decision:** Final `UserRole` union type, `RequireRole` role check values, and conditional UI controls on `A01`–`A10`.
- **Safe to continue without it:** Guard architecture (`RequireAuth` + parameterized `RequireRole(roles)` defaulting to deny).

---

#### 8. `API-OD-04` (cross-ref: `OD-01`, `TB-OD-03`, `DS-OD-05`, `DOC05-OD-04`) — Skill-Level Framework & Labels
- **Why it affects FE-01:** Used in `P05` (target skill level display), `A05` (occupation skill target level input), and `A06` (master skill level framework display/selection). Must be config-driven (`src/config/skillLevels.ts`), never hardcoded in components.
- **Owner/team responsible:** Project Lead + `BE-01` + `BE-02` (consult `FE-02`).
- **Exact decision required:** Lock numeric scale, label names, and explicit `0` ("Belum Memiliki") vs `null` ("Belum Ada Informasi") mapping.
- **Documented options:**
  - *Option A (Placeholder in `MASTER_PROMPT` & Figma PDF):* Scale `0–4` (`0` = Belum memiliki, `1` = Dasar, `2` = Menengah, `3` = Mahir, `4` = Ahli/Lanjut) + `null` = Belum Ada Informasi.
  - *Option B:* Scale `0–3` or custom framework defined by Data Curator / `BE-02`.
- **RECOMMENDATION only:** **Option A (`0–4` config-driven in `src/config/skillLevels.ts` with `null` strictly separate from `0`)** aligned with Figma PDF (`Belum memiliki`, `Dasar`, `Menengah`, `Mahir`) until backend exposes `/api/skills` framework metadata.
- **Blocked by this decision:** Final `A05` & `A06` dropdown options and `P05` level label rendering.
- **Safe to continue without it:** Building `config/skillLevels.ts` abstraction and `StatusLabel` primitives.

---

#### 9. `API-OD-11` (cross-ref: `DOC-04` §16, `DS-OD-04`) — Dashboard Aggregate, Snapshot Detail & Delete/Archive Semantics
- **Why it affects FE-01:** Governs `GET /api/admin/dashboard` response contract for **`A01` Admin Overview** (counts + pending review items table) and archive/restore endpoints for `A02`, `A03`, `A06`–`A08`, `A10` (note `DOC-04` §11.1–11.3 defines `/archive` for categories, occupations, and reviews, while `A06`/`A07`/`A08`/`A10` also show `Arsipkan`/`Pulihkan` in Figma). Also covers `U02` CTA priority (`DS-OD-04`, owned by FE-02).
- **Owner/team responsible:** `FE-01` + `BE-01` + `BE-02`.
- **Exact decision required:** Lock `GET /api/admin/dashboard` payload fields, archive/restore endpoint paths for `A02`–`A10` master resources, `U16` snapshot detail, `DELETE /api/me/roadmaps/{id}`, `POST /api/me/saved-careers` duplicate status (`409` vs `200`), and `U02` primary CTA hierarchy.
- **Documented options:**
  - `A01`: Counts (`review_count`, `draft_count`, `published_count`) + `pending_items[]` (default per `MASTER_PROMPT` Gerbang 9).
  - Archive/Restore: `POST /api/admin/{resource}/{id}/archive` + `restore` vs `PATCH` status.
- **RECOMMENDATION only:** Define `GET /api/admin/dashboard` with `{ counts: { review, draft, published }, pending_reviews: [...] }` and consistent `archive` / `restore` actions across all master resources; keep `U02` CTA hierarchy with FE-02/Project Lead.
- **Blocked by this decision:** Live API binding on `A01`, `A06`–`A10` archive/restore buttons, and FE-02's `U02`/`U14`/`U15`/`U16`.
- **Safe to continue without it:** `FE01-00`, `P00`–`P07`, and `A02`–`A05` read/create/edit UIs.

---

#### 10. `DS-OD-02` (cross-ref: `OD-07` part 1) — Final Frontend Route Map
- **Why it affects FE-01:** FE-01 owns `src/app/router.tsx` and `src/config/routes.ts` for all 46 frames (`P00`–`A20`).
- **Owner/team responsible:** `FE-01` + `BE-01` (with `FE-02`).
- **Exact decision required:** Confirm all proposed Indonesian route paths from `DOC-02` §8 (`/_design`, `/`, `/jelajahi`, `/jelajahi/:kategori`, `/profesi`, `/profesi/:slug`, `/masuk`, `/daftar`, `/app/*`, `/admin/*`).
- **Documented options:**
  - *Option A:* Indonesian routes exactly as specified in `DOC-02` §8 / `MASTER_PROMPT_UI` §10.
  - *Option B:* English route slugs.
- **RECOMMENDATION only:** **Option A (Indonesian routes from `DOC-02` §8)** to match all documentation, Figma breadcrumbs, and `MASTER_PROMPT` default.
- **Blocked by this decision:** Finalizing `src/config/routes.ts` and `src/app/router.tsx`.
- **Safe to continue without it:** Layout and component design.

---

#### 11. `DS-OD-07` — Authentication UI Details (`P06` / `P07`)
- **Why it affects FE-01:** FE-01 owns `P06` (`/masuk`) and `P07` (`/daftar`).
- **Owner/team responsible:** `BE-01` + Project Lead + `FE-01`.
- **Exact decision required:** Confirm: (a) whether `"Lupa password"` appears on `P06` (hidden vs disabled placeholder vs implemented), (b) whether email verification is required after `P07`, (c) whether login uses email-only for both User & Admin, and (d) whether `P07` includes a terms-agreement checkbox.
- **Documented options:** Hide `"Lupa password"` (`MASTER_PROMPT` Gerbang 3 default, marked `Should`), email-only login (`DOC-04` §4.3), no email verification for 24h MVP.
- **RECOMMENDATION only:** Email-only single login gate (`P06`), hide `"Lupa password"` unless `BE-01` adds reset endpoints, no email verification gate in 24h MVP, and no mandatory terms checkbox unless legal text is provided.
- **Blocked by this decision:** Finalizing `P06` and `P07` form fields/links (`FE01-02`).
- **Safe to continue without it:** `FE01-00` foundation and `P01`–`P05` public pages.

---

#### 12. `DOC05-OD-01` (cross-ref: `DS-OD-11`, `TB-OD-11`) & `DOC05-OD-07` — Ownership, Task Board & Branch Alignment
- **Why it affects FE-01:** Resolves current Git branch divergence (`feature/fe01-foundation` and `origin/feature/be01-career-domain` vs `DOC-05` §8.1 `feature/fe01-shared-public-admin` and `feature/be01-core-admin`), confirms `A01`–`A10` (`FE-01`) vs `A11`–`A20` (`FE-02`), and confirms cross-domain API ownership (`A10` UI by `FE-01` consuming `BE-02` roadmap API).
- **Owner/team responsible:** Project Lead + `FE-01` + `FE-02` + `BE-01` + `BE-02`.
- **Exact decision required:** Ratify `DOC-05` §3 frame split (`FE-01`: `P00`–`P07`, `A01`–`A10`; `FE-02`: `U01`–`U18`, `A11`–`A20`), choose single task board medium, and clarify whether existing branches (`feature/fe01-foundation`, `origin/feature/be01-career-domain`) stay as-is or align to `DOC-05` §8.1.
- **Documented options:** Keep current branches (`feature/fe01-foundation`, etc.) OR standardize to `DOC-05` §8.1 (`feature/fe01-shared-public-admin`).
- **RECOMMENDATION only:** Ratify `DOC-05` §3 ownership table as-is and **keep `feature/fe01-foundation`** (already checked out) or create `feature/fe01-shared-public-admin` explicitly per Project Lead instruction; treat GitHub Projects / `reports/` task board as single source.
- **Blocked by this decision:** Parallel PR/merge workflow and `A10`–`A11` boundary.
- **Safe to continue without it:** Audit and planning.

---

### Group C — Feature / Domain OPEN Decisions (Lower Immediate Impact on `FE01-00`, Must Be Tracked)

These decisions primarily affect `BE-02` and `FE-02` (plus shared DTOs/placeholders maintained by `FE-01`), and do **not** block `FE01-00` shell or `P00`–`P07`:

| ID (Cross-Refs) | Decision Summary | Why It Affects FE-01 | Owner | Options & **RECOMMENDATION Only** | What Is Blocked / Safe |
|---|---|---|---|---|---|
| **`API-OD-05`** (`OD-02`, `TB-OD-04`, `DS-OD-06`) | Matching method, factor weights, `relevance_label` vs `relevance_score`, `algorithm_version` | `FE-01` owns shared `MatchResult` DTO in `src/types/`; frontend never computes scores | Project Lead + `BE-02` | Return `relevance_label` + optional nullable `relevance_score` + `algorithm_version`. **REC:** Keep `relevance_score: number \| null` in shared DTO; render label first until weights are approved | **Blocked:** `U09` live integration (`FE-02`/`BE-02`). **Safe:** `FE01-00`..`FE01-04` |
| **`API-OD-06`** (`OD-03`, `TB-OD-05`) | Minimum profile completeness to start matching | Shared `completeness` DTO flag (`can_run_matching: boolean`) | Project Lead + `BE-02` | Min 1 education + 1 skill vs flexible check. **REC:** Model boolean flag + message from backend in shared DTO | **Blocked:** `U08` submit gating (`FE-02`/`BE-02`). **Safe:** `FE01-00`..`FE01-04` |
| **`API-OD-07`** (`TB-OD-06`, `DOC05-OD-03`) | Final DB table names, FKs, indexes, migration order | Indirect: backend schema stability before `FE01-01`..`FE01-04` live APIs | `BE-01` + `BE-02` | Standard Laravel snake_case plural tables (`DOC-03` §7). **REC:** `BE-01` locks core master migrations first | **Blocked:** `BE01-01`..`BE02-04` endpoints. **Safe:** `FE01-00` + `P00` |
| **`API-OD-08`** (`OD-06`, `TB-OD-08`, `DS-OD-10`) | Excel Template V3 (17 sheets), max file/row limits, import modes, error report format | `FE-01` maintains shared `import` DTO types & config (`A17`–`A20` UI owned by `FE-02`) | `BE-01` (+ `BE-02`, `FE-01`) | `.xlsx` only, reject `.xlsm`, `5 MB` placeholder, CSV vs `.xlsx` error report. **REC:** Config-driven limits + CSV error report; `BE-01` locks 17-sheet V3 spec | **Blocked:** `A17`–`A20` (`FE-02`/`BE-01`). **Safe:** `FE01-00`..`FE01-04` |
| **`API-OD-09`** (`OD-05`, `TB-OD-09`, `DS-OD-08`, `DS-OD-09`) | AI provider/model, timeout/retry/fallback, AI & user data retention/deletion policies | `FE-01` maintains shared AI/profile DTOs; `U17`/`U18` `[PLACEHOLDER]` policy text (`FE-02`) | Project Lead + `BE-02` | Real provider adapter vs deterministic `MockAiAdapter` with truthful demo label; `[PLACEHOLDER]` policy text. **REC:** Adapter + honest fallback label until provider key is verified on backend | **Blocked:** `U18` live AI (`FE-02`/`BE-02`). **Safe:** `FE01-00`..`FE01-04` |
| **`DS-OD-04`** | `U02` Dashboard primary CTA hierarchy (`Kamu Mau Jadi Apa?` vs `Kamu Bisa Jadi Apa?`) | Shared `Button` variants exist in `FE-01`; page itself is `FE-02` | `FE-01` + `FE-02` + Project Lead | One solid + one outline (contextual to profile completeness vs fixed). **REC:** Contextual highlight (`Exploration` primary when profile incomplete; `Matching` primary when complete) | **Blocked:** `U02` (`FE-02`). **Safe:** `FE01-00`..`FE01-04` |

*(Note: `DOC-02` `DS-OD-05` = `API-OD-04`, `DS-OD-06` = `API-OD-05`, `DS-OD-08` = `API-OD-09` retention, `DS-OD-09` = `API-OD-09` AI, `DS-OD-10` = `API-OD-08`, `DS-OD-11` = `DOC05-OD-01`; `DOC-03` `TB-OD-01`–`TB-OD-12` map 1:1 to `API-OD-01`–`12` / `DOC05-OD-01`–`06`; `DOC-01` `OD-01`–`09` map into `API-OD-02`/`04`/`05`/`06`/`08`/`09`/`10`/`12` and `DS-OD-01`–`03`.)*

---

## 5. Summary Action Checklist for Project Lead / `BE-01` / `FE-01`

To unblock **`FE01-00` (`frontend/` initialization)** cleanly without rework, reply with decisions on the **6 critical blockers** below:

1. **G0 Baseline & Structure (`API-OD-12`, `DOC05-OD-07`):** Approve `DOC-00`–`DOC-06` as working baseline, confirm **clean-room build** (`API-OD-12`), confirm **`frontend/` + `backend/`** monorepo structure, and confirm active branch name (`feature/fe01-foundation` vs `feature/fe01-shared-public-admin`).
2. **Auth Mode & Backend Env (`API-OD-01`, `API-OD-10`):** Confirm **Bearer Token** vs **Stateful Cookie**, local ports (`5173` <-> `8000`), and `BE-01` CORS/MySQL/`GET /api/me` alignment.
3. **UI Stack & Package Manager (`DS-OD-03`):** Confirm **`npm`**, **Vite + React + TypeScript + Tailwind CSS + React Router + `lucide-react` + Radix/shadcn + `motion`** inside `frontend/`.
4. **Figma Scope & Copy Variances (`DS-OD-01`):** Confirm **`Analitik Produk` is excluded** from `AdminLayout`/`A01`, confirm **`"bukan informasi rekrutmen"`** neutral copy, and confirm default border radius (`8`/`10`/`12px`).
5. **API Shape & Routes (`API-OD-03`, `DS-OD-02`):** Confirm **`snake_case`**, Indonesian routes from `DOC-02` §8, `P05` `slug` vs `id`, and `P04` `sort` + `per_page`.
6. **Roles & Skill Levels (`API-OD-02`, `API-OD-04`):** Confirm single `admin` role (or `admin` + `curator`) and config-driven `0–4` skill levels (`null` = Unknown).

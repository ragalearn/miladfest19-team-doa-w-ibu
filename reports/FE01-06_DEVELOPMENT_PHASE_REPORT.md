# FE01-06 — P06 Login Development Phase Report

- **Phase / Frame ID:** `FE01-06` / `P06 — Login` (`/masuk`)
- **Branch:** `feature/fe01-06-public` (branched locally from `frontend/integration` @ `7fe6a4b`; **LOCAL ONLY — NOT pushed, NO PR, NOT merged**)
- **Role / Owner:** `FE-01`
- **Date:** `2026-12-05`
- **Final Verdict:** **BLOCKED**

---

## 1. Scope

Implemented **only P06 Login** (`/masuk`) inside the existing FE-01 foundation (`PublicLayout`, `GuestOnly`, `AuthContext`, `authApi`, `apiClient`, `FormField`, `ValidationSummary`, `Input`, `Button`, `Card`, `NoticeBanner`, and design tokens):

- Did **not** implement `P07` (`/daftar`), User pages (`U01`–`U18`), Admin pages (`A01`–`A20`), or modify `backend/`.
- Did **not** touch prior local checkpoints (`fe823d9` P03, `46c3c8e` P04, `40f8c75` P05) or branch `integration` / `frontend/integration`.

---

## 2. Implementation

- **Auth Contract Compatibility Alignment (Foundation):**
  - Audited remote backend `origin/feature/be01-career-domain` `AuthController.php`: live `POST /api/auth/login` returns `data.access_token` (`Bearer`), and `GET /api/me` wraps `data.user`.
  - Updated `LoginResponse`, `AuthUser`, `authApi.getMe()`, and `AuthContext` (`login`, `refreshUser`, initial boot `getMe`) so frontend accepts both `access_token` (remote BE-01) and `token` (test/DOC-04 mocks) cleanly, storing the Bearer token **strictly in `sessionStorage`** (`setAuthToken`), never in `localStorage`, and never logging credentials or tokens.
  - Extracted shared `resolvePostAuthPath(role, location.state)` in `routes.ts` so `GuestOnly` and `LoginPage` consistently enforce safe role-based post-login redirects (`user` → `ROUTES.APP_HOME` `/app` or safe `/app/*` `state.from`; `admin` → `ROUTES.ADMIN_HOME` `/admin` or safe `/admin/*` `state.from`).
- **P06 Login Page (`/masuk`):**
  - Renders editorial centered card (`max-w-md`) inside `PublicLayout` + `<GuestOnly />` with `Breadcrumb` (`Beranda > Masuk`), `"Kembali ke Beranda"` link, `<h1>` `"Masuk ke CareerPath"`, and redirect `NoticeBanner` when redirected from a protected route.
  - Provides visible `FormField` labels (`Email *`, `Password *`), client-side validation (`Email wajib diisi.`, `Format email tidak valid.`, `Password wajib diisi.`), top `ValidationSummary` + field-level `role="alert"` errors, accessible password show/hide toggle (`aria-pressed`), loading/disabled lock during request (`isLoading` + `"Memproses..."`), neutral `401` feedback (`"Email atau password tidak sesuai."`) without account enumeration or stack traces, `422` server validation mapping, `429` rate-limit handling, and link `"Daftar sekarang"` (`ROUTES.REGISTER` `/daftar`).
  - Excluded unratified `"Lupa password?"` interactive links per `DECISION_LOG.md` (`DS-OD-07` marked `OPEN`, no backend endpoint).

---

## 3. Files Changed

| File | Status | Purpose |
|---|---|---|
| [LoginPage.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/features/public/LoginPage.tsx) | Created | P06 Login form, validation, error handling, loading lock, and role-based post-login redirect. |
| [router.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/router.tsx) | Modified | Connected `ROUTES.LOGIN` (`/masuk`) under `<GuestOnly />` to `LoginPage`. |
| [AuthContext.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/AuthContext.tsx) | Modified | Supported both `access_token` and `token` from `/auth/login`, plus unwrapped `{ user }` or direct `AuthUser` from `/me`. |
| [auth.api.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/services/auth.api.ts) | Modified | Typed `getMe()` response union (`AuthUser \| { user: AuthUser }`). |
| [auth.ts](file:///d:/Projects/careerpath-frontend/frontend/src/types/auth.ts) | Modified | Supported `token?: string; access_token?: string` on `LoginResponse` and optional `status` on `AuthUser`. |
| [guards.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/guards.tsx) | Modified | Reused `resolvePostAuthPath` inside `GuestOnly` so safe `state.from` + role redirects work consistently. |
| [routes.ts](file:///d:/Projects/careerpath-frontend/frontend/src/config/routes.ts) | Modified | Added `resolvePostAuthPath(role, state)` helper. |
| [login-page.test.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/test/login-page.test.tsx) | Created | Added 5 Vitest + Testing Library integration tests for P06 Login. |
| [FE01-06_DEVELOPMENT_PHASE_REPORT.md](file:///d:/Projects/careerpath-frontend/reports/FE01-06_DEVELOPMENT_PHASE_REPORT.md) | Created | This phase report. |

---

## 4. API Contract

Per [DOC-04_API_Contract.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-04_API_Contract.docx) §4.3 & §6.3 and frozen [DECISION_LOG.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/DECISION_LOG.md) (`API-OD-01`, `API-OD-10`):

- **`POST /api/auth/login` (`authApi.login`):** Sends `{ email, password, device_name: 'careerpath-web' }` with `skipAuth: true`, `credentials: 'omit'`. Receives Bearer token (`access_token` or `token`, 7-day Sanctum lifetime) + `user` summary (`id`, `display_name`, `email`, `role`).
- **`GET /api/me` (`authApi.getMe`):** Sends `Authorization: Bearer <token>` from `sessionStorage` to rehydrate session on reload.
- **`POST /api/auth/logout` (`authApi.logout`):** Revokes active Sanctum token on server + clears `sessionStorage`.

---

## 5. Backend Readiness (`origin/feature/be01-career-domain` @ `eb164ae`)

Inspected via `git show origin/feature/be01-career-domain:backend/routes/api.php` and `AuthController.php`:

| Endpoint | Status | Notes |
|---|---|---|
| `POST /api/auth/login` | **IMPLEMENTED (Remote BE-01)** | `AuthController@login` with `throttle:6,1`, `LoginRequest` (`email`, `password`, `device_name`), returns `data.access_token`, `token_type: "Bearer"`, `expires_at`, `user`. |
| `POST /api/auth/logout` | **IMPLEMENTED (Remote BE-01)** | Protected by `auth:sanctum`, revokes `currentAccessToken()`. |
| `GET /api/me` | **IMPLEMENTED (Remote BE-01)** | Returns `data.user` (`id`, `display_name`, `email`, `role`). |
| Live Local Backend Runtime (`http://127.0.0.1:8000`) | **NOT RUNNING / UNVERIFIED** | End-to-end HTTP login against live running Laravel instance was not executed in this phase. |

---

## 6. Automated Verification (After Final Edit)

| Check | Command | Outcome | Result |
|---|---|---|---|
| Lint | `npm --prefix frontend run lint` (`oxlint`) | **PASS** | `0 warnings, 0 errors` across 82 files |
| Typecheck | `npm --prefix frontend run typecheck` (`tsc -b --noEmit`) | **PASS** | Exit code `0` |
| Tests | `npm --prefix frontend run test` (`vitest run`) | **PASS** | `6` test files, `22` tests passed (includes 5 P06 tests: initial render + toggle, validation, loading lock + `401`/`422`, `sessionStorage` Bearer token + `user→/app` & `admin→/admin` redirect, and `state.from` resume) |
| Production Build | `npm --prefix frontend run build` (`tsc -b && vite build`) | **PASS** | `dist/` built cleanly (`vite v8.4.1`, exit code `0`) |

---

## 7. Browser / Manual Verification

- **Vite Dev Server:** Running locally at `http://localhost:5173` (verified `http://localhost:5173/masuk` returns `HTTP 200`).
- **Browser Subagent:** Not executed (`RESOURCE_EXHAUSTED 429` quota exhaustion on `flash`, skipped per Opsi 2).
- **Manual Browser Verification Status:** **PENDING USER VERIFICATION** on `http://localhost:5173/masuk`. Live E2E auth flow also requires a running local backend on `http://127.0.0.1:8000`.

---

## 8. Accessibility

Implemented and verified at code / Testing Library level (visual focus verification pending manual browser check):

- Visible `<label>` elements via `FormField`, `aria-invalid`, and `aria-describedby` linking error alerts cleanly (`login-email-error`, `login-password-error`).
- `ValidationSummary` and non-field auth alert banners expose `role="alert"` and `aria-live="assertive"`.
- Password visibility toggle uses explicit `type="button"`, `aria-label`, and `aria-pressed`.
- Reuses shared `Input`, `Button`, `Breadcrumb`, and `PublicLayout` double `#0B7476` focus rings and `<MotionConfig reducedMotion="user">` support.

---

## 9. Responsive Verification

- Designed with `max-w-md` centered container inside `PublicLayout` (`px-4 sm:px-6 lg:px-8`) and responsive padding (`p-6 sm:p-8`).
- Live viewport visual checks (`1440x900`, `768x900`, `390x844`) are **pending manual browser inspection** at `http://localhost:5173/masuk`.

---

## 10. Blockers

1. **Browser Subagent Quota (`429`):** Live automated browser QA & visual/responsive check pending manual inspection by FE-01 / reviewer.
2. **Live Backend Runtime (`127.0.0.1:8000`):** End-to-end Sanctum token exchange against running Laravel backend not yet executed in browser.

---

## 11. Git Checkpoint

- **Branch:** `feature/fe01-06-public` (local only, based on `frontend/integration` @ `7fe6a4b`)
- **Commit:** See local checkpoint commit immediately following this report (`NO push`, `NO PR`, `NO merge`).

---

## 12. Final Verdict

**BLOCKED** — P06 Login frontend implementation, auth token/user payload alignment, `lint` (`0 warnings, 0 errors`), `typecheck`, `vitest` (`22/22` passed), `vite build`, and local Vite serving (`http://localhost:5173/masuk` `HTTP 200`) **PASS**; **live browser visual verification and live running-backend login E2E remain BLOCKED / pending manual browser check.**

# FE01-07 — P07 Public Register Development Phase Report

- **Phase / Frame ID:** `FE01-07` / `P07 — Register` (`/daftar`)
- **Branch:** `feature/fe01-07-public` (branched locally from `frontend/integration` @ `7fe6a4b`; **LOCAL ONLY — NOT pushed, NO PR, NOT merged**)
- **Role / Owner:** `FE-01`
- **Date:** `2026-12-05`
- **Final Verdict:** **BLOCKED**

---

## 1. Scope

Implemented **only P07 Public Register** (`/daftar`) within the existing FE-01 foundation (`PublicLayout`, `GuestOnly`, `AuthContext`, `authApi`, `apiClient`, `FormField`, `ValidationSummary`, `Input`, `Button`, `Card`, `NoticeBanner`, and design tokens):

- Did **not** modify `P06` (`feature/fe01-06-public`, local checkpoint `cf57a6a`), `P03`–`P05` local checkpoints, `Admin` (`A01`–`A20`), `User` (`U01`–`U18`), or `backend/`.
- Did **not** push to GitHub, open a Pull Request, or merge into `integration` / `frontend/integration`.

---

## 2. Implementation

- Created [RegisterPage.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/features/public/RegisterPage.tsx) using the same editorial CareerPath visual language, typography, tokens, and shared form primitives as `P06 Login`.
- Connected `ROUTES.REGISTER` (`/daftar`) under `<GuestOnly />` inside `PublicLayout` in [router.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/router.tsx).
- Aligned `AuthContext.register` and `RegisterResponse` cleanly with both token-returning responses (`token` or `access_token`) and BE-01's account-only registration response (`201 Created` returning `{ user }` without a token).
- Updated `GuestOnly` in [guards.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/guards.tsx) so that if a token-issuing registration flow authenticates a new user with `onboarding_completed !== true` from `/daftar`, they route cleanly to `U01` (`/app/onboarding`).

---

## 3. Changed Files

| File | Status | Purpose |
|---|---|---|
| [RegisterPage.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/features/public/RegisterPage.tsx) | Created | P07 Register form, validation, loading lock, API error handling, success confirmation, and `/masuk` navigation. |
| [router.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/router.tsx) | Modified | Wired `ROUTES.REGISTER` (`/daftar`) to `RegisterPage`. |
| [AuthContext.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/AuthContext.tsx) | Modified | Checked `response.data.access_token ?? response.data.token` inside `register()`. |
| [types/auth.ts](file:///d:/Projects/careerpath-frontend/frontend/src/types/auth.ts) | Modified | Added optional `access_token` on `RegisterResponse` and optional `status` on `AuthUser` to match BE-01 payload. |
| [guards.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/guards.tsx) | Modified | Directed newly authenticated registration flows with `onboarding_completed !== true` to `ROUTES.APP_ONBOARDING` (`U01`). |
| [register-page.test.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/test/register-page.test.tsx) | Created | Added 5 Vitest + Testing Library integration tests for P07. |
| [FE01-07_DEVELOPMENT_PHASE_REPORT.md](file:///d:/Projects/careerpath-frontend/reports/FE01-07_DEVELOPMENT_PHASE_REPORT.md) | Created | This phase report. |

---

## 4. Route

- **Route:** `/daftar` (`ROUTES.REGISTER`, `FRAME_INVENTORY` `P07`)
- **Access Guard:** `<PublicLayout />` → `<GuestOnly />`
- **Cross-links:** `"Masuk"` → `/masuk` (`ROUTES.LOGIN`), `"Kembali ke Beranda"` → `/` (`ROUTES.HOME`), `"Jelajahi Karier"` → `/jelajahi` (`ROUTES.EXPLORE`).

---

## 5. API Contract

Per [DOC-04_API_Contract.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-04_API_Contract.docx) §4.2 & §6.3, [DOC-02_Design_Specification.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-02_Design_Specification.docx) §8.1 `P07`, and [auth.api.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/services/auth.api.ts):

- **Endpoint:** `POST /api/auth/register` (`authApi.register`, `skipAuth: true`, `credentials: 'omit'`)
- **Request Payload:** `{ display_name, email, password, password_confirmation }` (minimum fields only; no NIK, certification inputs, client-chosen `role`, or speculative terms checkbox).
- **Response (`201 Created`):** `user` summary (`id`, `display_name`, `email`, `role`); optional `token` / `access_token` if issued by backend.

---

## 6. Backend Readiness (`origin/feature/be01-career-domain` @ `eb164ae`)

Inspected via `git show origin/feature/be01-career-domain:backend/routes/api.php`, `AuthController.php`, and `RegisterRequest.php`:

| Item | Remote BE-01 Status | Contract Behavior |
|---|---|---|
| `POST /api/auth/register` | **IMPLEMENTED (Remote BE-01)** | `AuthController@register` validates via `RegisterRequest`, forces `role = 'user'` and `status = 'active'` server-side, returns HTTP `201` with `{ user: { id, display_name, email, role } }` (**no token returned**). |
| Live Local Backend Runtime (`http://127.0.0.1:8000`) | **NOT VERIFIED LIVE** | Local Laravel runtime was not executed in browser integration during this phase. |

---

## 7. Authentication Behavior

- **Sanctum / Storage Rules Preserved:** Uses Bearer token (`Authorization: Bearer <token>`) stored solely in `sessionStorage` (`setAuthToken`), `credentials: 'omit'`, never `localStorage`, never persists/logs passwords or tokens.
- **No Fake Login on Account-Only Contract:** When `POST /api/auth/register` succeeds (`201`) **without** a token (BE-01's current implementation), `AuthContext` keeps `sessionStorage` empty (no synthetic session!) and `RegisterPage` displays a clear success banner + CTA `"Masuk ke CareerPath"` (`ROUTES.LOGIN`) after clearing password inputs from state.
- **Token-Issuing Compatibility:** If backend returns `access_token` or `token`, `AuthContext.register` stores it in `sessionStorage` and redirects to `U01` (`/app/onboarding`).

---

## 8. Validation Behavior

Matches remote `RegisterRequest.php` rules and Indonesian messages without inventing unsupported password complexity rules:

- **Client Validation (with `ValidationSummary` + inline `FormField` `role="alert"` errors):**
  - `display_name`: required (`"Nama wajib diisi."`), max 100 chars (`"Nama maksimal 100 karakter."`).
  - `email`: required (`"Email wajib diisi."`), valid email format (`"Format email tidak valid."`), max 255 chars.
  - `password`: required (`"Password wajib diisi."`), minimum 8 chars (`"Password minimal 8 karakter."`).
  - `password_confirmation`: required (`"Konfirmasi password wajib diisi."`), exact match (`"Konfirmasi password tidak cocok."`).
- **Server & Error States:**
  - `422` Laravel validation responses (e.g. duplicate email `'Email sudah terdaftar.'` or password confirmation mismatch) populate `ValidationSummary` and inline field alerts.
  - `409 Conflict`, `429 Rate Limited`, `5xx`, and `network` errors render clear `role="alert"` feedback (with `request_id` when returned) without leaking technical traces.
  - **Loading Lock:** Disables all inputs, password toggles, and submit button (`isLoading` + `"Mendaftarkan akun..."`) while request is in flight.

---

## 9. Automated Verification (After Final Edit)

| Check | Command | Outcome | Result |
|---|---|---|---|
| Lint | `npm --prefix frontend run lint` (`oxlint`) | **PASS** | `0 warnings, 0 errors` across 82 files |
| Typecheck | `npm --prefix frontend run typecheck` (`tsc -b --noEmit`) | **PASS** | Exit code `0` |
| Tests | `npm --prefix frontend run test` (`vitest run`) | **PASS** | `6` test files, `22` tests passed (includes all 5 new P07 tests in `register-page.test.tsx`) |
| Production Build | `npm --prefix frontend run build` (`tsc -b && vite build`) | **PASS** | `dist/` built cleanly (`vite v8.4.1`, exit code `0`) |

---

## 10. Browser / Manual Verification

- **Vite Dev Server:** Active locally at `http://localhost:5173/daftar` (verified `HTTP 200`).
- **Browser Subagent:** Not executed due to quota limit `RESOURCE_EXHAUSTED (429)`.
- **Status:** **PENDING USER MANUAL VERIFICATION** via http://localhost:5173/daftar (and live backend runtime at `http://127.0.0.1:8000` for E2E submission).

---

## 11. Accessibility

Verified via component structure and Vitest + Testing Library DOM assertions (live browser Tab/ring check pending manual review):

- Visible `<label>` bindings (`htmlFor`) on all 4 required inputs plus explicit `helperText` (`Minimal 8 karakter.`), `aria-invalid`, and `aria-describedby` linking errors and helper text.
- `ValidationSummary` and error alerts expose `role="alert"` and `aria-live="assertive"`.
- Both password visibility toggles declare `type="button"`, descriptive `aria-label`, and `aria-pressed`.
- Inherits `#0B7476` double focus rings and `<MotionConfig reducedMotion="user">` from FE-01 foundation.

---

## 12. Responsive Behavior

- Uses centered `max-w-md` container inside `PublicLayout` (`px-4 sm:px-6 lg:px-8`) with adaptive `p-6 sm:p-8` spacing matching `P06 Login`.
- Live desktop/tablet/mobile viewport visual check (`1440x900`, `768x900`, `390x844`) is **pending manual browser inspection** at http://localhost:5173/daftar.

---

## 13. Blockers

1. **Browser Subagent Quota (`429`):** Live automated browser QA & visual/responsive check pending manual browser inspection.
2. **Live Backend Runtime (`127.0.0.1:8000`):** End-to-end `POST /api/auth/register` HTTP verification against running Laravel instance not yet executed in browser.

---

## 14. Local Git Checkpoint

- **Branch:** `feature/fe01-07-public` (local only, based on `frontend/integration` @ `7fe6a4b`)
- **Remote Push / PR / Merge:** None (`LOCAL ONLY`).

---

## 15. Final Verdict

**BLOCKED** — P07 Register frontend implementation, `RegisterRequest` & `AuthController@register` contract alignment, `lint` (`0 warnings, 0 errors`), `typecheck`, `vitest` (`22/22` passed), `vite build`, and Vite `/daftar` serving (`HTTP 200`) **PASS**; **live browser visual/responsive check and live running-backend registration E2E remain BLOCKED / pending manual verification.**

# FE01-07 Manual Smoke Test Report

## 1. Environment

- **Frontend URL:** `http://localhost:5173` (`P07`: `http://localhost:5173/daftar`, `P06`: `http://localhost:5173/masuk`)
- **Backend URL:** `http://127.0.0.1:8000` (`/api/health`, `/api/auth/register`, `/api/auth/login`)
- **Branch:** `feature/fe01-07-public` (verified `P07` on `feature/fe01-07-public`; temporarily checked `feature/fe01-06-public` read-only for live `P06` DOM regression, then immediately restored `feature/fe01-07-public`)
- **Commit:** `cbc3720` (`feat(fe01-07): implement P07 register page (local checkpoint)`)
- **Frontend status:** **RUNNING / PASS** (`HTTP 200` on `/`, `/daftar`, `/masuk`)
- **Backend status:** **OFFLINE / NOT RUNNING** (`http://127.0.0.1:8000/api/health` returned `000` / `net::ERR_CONNECTION_REFUSED`; port `8000` unbound; workspace contains frontend + docs only without local `backend/` runtime)
- **Working tree before report:** Clean (`git status --short` empty on `cbc3720`)

---

## 2. Desktop Verification (`1440x900`)

Executed via headless Chrome (`chrome.exe --headless=new` via temporary DevTools CDP) on `http://localhost:5173/daftar`:

| Check | Result | Evidence |
|---|---|---|
| Layout | **PASS** *(VERIFIED LIVE)* | `scrollWidth = 1425 <= innerWidth = 1440` (`overflow: false`), `PublicLayout` header & footer present, `Breadcrumb` (`Beranda / Daftar`), `<h1>Buat Akun CareerPath</h1>`, inputs & `"Daftar"` button fit cleanly inside viewport (`left: 521.5`, `right: 903.5`). |
| Form fields | **PASS** *(VERIFIED LIVE)* | 4 visible `<label>` fields rendered: `Nama tampilan*` (`#register-display-name`, `text`), `Email*` (`#register-email`, `email`), `Password*` (`#register-password`, `password`), `Konfirmasi password*` (`#register-password-confirmation`, `password`). |
| Validation | **PASS** *(VERIFIED LIVE)* | Empty submit renders `ValidationSummary` (`"Mohon periksa beberapa isian berikut:"`) + 4 inline `role="alert"` errors (`Nama wajib diisi.`, `Email wajib diisi.`, `Password wajib diisi.`, `Konfirmasi password wajib diisi.`) with **0 API requests**. Invalid email, 7-char password, and mismatch confirmation trigger `"Format email tidak valid."`, `"Password minimal 8 karakter."`, and `"Konfirmasi password tidak cocok."` with **0 API requests**. |
| Accessibility | **PASS** *(VERIFIED LIVE)* | `Tab` key steps through every input, password toggle button, `"Daftar"` button, and `"Masuk"` link in DOM order with visible `2px solid` focus ring in `#0B7476` (`rgb(11, 116, 118)`); `aria-pressed` toggles cleanly (`false` ↔ `true`); `prefers-reduced-motion: reduce` resolves `animationDuration: 0.01ms` (`1e-05s`). |
| Password toggle | **PASS** *(VERIFIED LIVE)* | Clicking `"Tampilkan password"` and `"Tampilkan konfirmasi password"` changes input `type` to `text` and `aria-pressed="true"`; clicking hide restores `type="password"` and `aria-pressed="false"`; `overflowAfterShow: false`, `overflowAfterHide: false`. |
| Console | **PASS** *(VERIFIED LIVE)* | `0` `console.error` calls, `0` uncaught JS exceptions. |
| Network | **PASS** *(VERIFIED LIVE)* | `0` API calls during client validation. Submitting valid inputs sends `OPTIONS` + `POST http://127.0.0.1:8000/api/auth/register`. Clicking `"Masuk"` navigates cleanly to `/masuk`. |

---

## 3. Tablet Verification (`768x900`)

Executed via headless Chrome on `http://localhost:5173/daftar`:

| Check | Result | Evidence |
|---|---|---|
| Layout | **PASS** *(VERIFIED LIVE)* | `scrollWidth = 753 <= innerWidth = 768` (`overflow: false`), all inputs (`left: 185.5`, `right: 567.5`) and `"Daftar"` button fit cleanly within viewport. |
| Form fields | **PASS** *(VERIFIED LIVE)* | All 4 required fields (`display_name`, `email`, `password`, `password_confirmation`) rendered with visible labels. |
| Validation | **PASS** *(VERIFIED LIVE)* | Empty submit + invalid input cases display summary and inline errors with **0 API requests**. |
| Accessibility | **PASS** *(VERIFIED LIVE)* | Same semantic labels, `role="alert"` regions, and `#0B7476` focus styling verified. |
| Password toggle | **PASS** *(VERIFIED LIVE)* | Both toggles switch `password ↔ text` and `aria-pressed` (`false ↔ true`) with `overflowAfterShow: false` and `overflowAfterHide: false`. |
| Console | **PASS** *(VERIFIED LIVE)* | `0` console errors, `0` uncaught JS exceptions. |
| Network | **PASS** *(VERIFIED LIVE)* | `0` API requests during client validation. |

---

## 4. Mobile Verification (`390x844`)

Executed via headless Chrome on `http://localhost:5173/daftar`:

| Check | Result | Evidence |
|---|---|---|
| Layout | **PASS** *(VERIFIED LIVE)* | `scrollWidth = 390 <= innerWidth = 390` (`overflow: false`), `PublicLayout` mobile header + footer intact, inputs fit cleanly (`left: 41`, `right: 349`), `"Daftar"` button fits viewport. |
| Form fields | **PASS** *(VERIFIED LIVE)* | All 4 fields (`display_name`, `email`, `password`, `password_confirmation`) with visible labels rendered without truncation. |
| Validation | **PASS** *(VERIFIED LIVE)* | Empty submit + invalid input checks trigger exact client errors with **0 API requests**. |
| Accessibility | **PASS** *(VERIFIED LIVE)* | Semantic labels, `role="alert"` banners, `aria-pressed` states intact. |
| Password toggle | **PASS** *(VERIFIED LIVE)* | Both toggles switch `password ↔ text` and `aria-pressed` (`false ↔ true`) cleanly with `overflowAfterShow: false`, `overflowAfterHide: false`. |
| Console | **PASS** *(VERIFIED LIVE)* | `0` console errors, `0` uncaught JS exceptions. |
| Network | **PASS** *(VERIFIED LIVE)* | `0` API requests during client validation. |

---

## 5. Live Registration (`POST http://127.0.0.1:8000/api/auth/register`)

| Scenario | Result | Evidence |
|---|---|---|
| Valid registration (`201 Created`) | **BLOCKED BY ENVIRONMENT** *(Logic: VERIFIED BY AUTOMATED TEST)* | Live Chrome submit (`qa.smoke.20261205@contoh.id`) sent `POST http://127.0.0.1:8000/api/auth/register`, blocked by `net::ERR_CONNECTION_REFUSED` because backend `127.0.0.1:8000` is offline. `201` success state without token (`"Akun berhasil didaftarkan"` + CTA to `/masuk`) and with token (`→ /app/onboarding`) are **VERIFIED BY AUTOMATED TEST** in `register-page.test.tsx`. |
| `422` validation | **NOT REPRODUCED LIVE** *(VERIFIED BY AUTOMATED TEST)* | Cannot trigger live Laravel `422` while backend `127.0.0.1:8000` is offline; duplicate-email `422` field + `ValidationSummary` mapping verified in `register-page.test.tsx`. |
| `409` conflict | **NOT REPRODUCED LIVE** *(VERIFIED BY AUTOMATED TEST)* | Cannot trigger live `409` while backend `127.0.0.1:8000` is offline; `409` conflict banner + `request_id` verified in `register-page.test.tsx`. |
| `429` rate limit | **NOT REPRODUCED LIVE** *(Code path implemented)* | Rate-limit error mapping (`kind === 'rate_limited'`) implemented in `RegisterPage.tsx` via shared `errorMapper.ts`; cannot trigger live while backend is offline. |
| Network/server error | **PASS** *(VERIFIED LIVE)* | Live submit with offline backend (`ERR_CONNECTION_REFUSED`) rendered `"Koneksi ke server terganggu. Periksa jaringan Anda lalu coba lagi."` cleanly in `role="alert"` without leaking internal stack traces or falsifying registration success. |

---

## 6. Session Storage Verification

- **Before registration submit (`P07 /daftar`):** `window.sessionStorage.getItem('careerpath_auth_token')` = `null` (`sessionStorageKeys: []`, `localStorageKeys: []`).
- **After offline failed registration submit:** `window.sessionStorage.getItem('careerpath_auth_token')` = `null` (`sessionStorageKeys: []`, `localStorageKeys: []`).
- **Automated Test Evidence (`201` without token, matching BE-01 `AuthController@register`):** `register-page.test.tsx` confirmed `getAuthToken() === null` and `window.localStorage.length === 0` after `201` response `{ user }` — **no fake login / no synthetic token**.

---

## 7. P06 Regression

- **Cross-Branch Note:** `feature/fe01-07-public` is branched from `frontend/integration` (`7fe6a4b`), where `/masuk` renders `FoundationRouteShell frameCode="P06"` (`overflow: false` on desktop/mobile) until `feature/fe01-06-public` (`cf57a6a`) is merged. Live `P06` UI regression was additionally executed directly against read-only checkout `feature/fe01-06-public` (`cf57a6a`) via headless Chrome, then restored to `feature/fe01-07-public`:

| Check | Result | Evidence |
|---|---|---|
| Login page (`feature/fe01-06-public`) | **PASS** *(VERIFIED LIVE)* | `1440x900` and `390x844`: `overflow: false`, `<h1>Masuk ke CareerPath</h1>`, `#login-email` & `#login-password` present. |
| Validation | **PASS** *(VERIFIED LIVE)* | Empty submit shows `ValidationSummary`, `"Email wajib diisi."`, `"Password wajib diisi."` with **0 API requests**. |
| Password toggle | **PASS** *(VERIFIED LIVE)* | Toggle flips `password → text` (`aria-pressed="true"`) and `text → password` (`aria-pressed="false"`). |
| Navigation | **PASS** *(VERIFIED LIVE)* | Clicking `"Daftar sekarang"` on `/masuk` navigates to `/daftar`; `LoginPage` + `AuthContext` unit tests pass (`22/22`). |
| Offline submit + `sessionStorage` | **PASS** *(VERIFIED LIVE)* | Valid QA submit sends `POST http://127.0.0.1:8000/api/auth/login`, renders `"Koneksi ke server terganggu..."`, leaves `sessionStorage` empty. |
| Console | **PASS** *(VERIFIED LIVE)* | `0` console errors, `0` uncaught exceptions. |

---

## 8. Console & Network Summary

- **Console errors (`P07` & `P06` runs):** `0`
- **Uncaught exceptions (`P07` & `P06` runs):** `0`
- **Failed network requests:** Only expected `net::ERR_CONNECTION_REFUSED` (`OPTIONS` preflight + `POST` to offline `http://127.0.0.1:8000/api/auth/register` during `P07` live-submit check, and offline `http://127.0.0.1:8000/api/auth/login` during `P06` offline-submit check).
- **Unexpected requests / requests on client validation:** `0` (`0` backend requests when submitting empty or invalid client forms).

---

## 9. Known Limitations

1. **Antigravity Built-in `browser` Subagent Quota (`429 RESOURCE_EXHAUSTED`):** Built-in `browser` subagent (`flash`) was unavailable; live browser DOM/CSS/network verification was instead performed using local headless Google Chrome (`chrome.exe --headless=new` over CDP).
2. **Offline Local Laravel Backend (`http://127.0.0.1:8000`):** No local backend process is running on port `8000` (`BE_HEALTH:000`, and this workspace contains frontend + docs only), so live `201 Created`, `422`, `409`, and `429` backend responses could not be executed live against Laravel.
3. **Separate Unmerged Feature Branches:** `feature/fe01-06-public` (`P06`) and `feature/fe01-07-public` (`P07`) are both branched independently from `frontend/integration` (`7fe6a4b`) per `LOCAL ONLY / NO MERGE` rules; switching cleanly across routes within a single checkout requires merging both branches into `integration` after review.

---

## 10. Final Verdict

**BLOCKED** — All **frontend, layout, responsive (`1440x900` / `768x900` / `390x844`), accessibility (`Tab`, `#0B7476` focus rings, `aria-pressed`, `prefers-reduced-motion`), password toggle, client validation, network failure handling, `sessionStorage` safety, console/network cleanliness, and P06 regression checks PASS** in real headless Chrome and Vitest (`22/22`), **but live E2E `POST /api/auth/register` (`201 Created` / `422` / `409`) against running Laravel `http://127.0.0.1:8000` is BLOCKED BY ENVIRONMENT because the local backend server is offline.**

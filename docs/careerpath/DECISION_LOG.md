# CareerPath — Official Decision Log (G0 & G1 Freeze)

- **Date:** 2026-12-05
- **Authority:** Project Lead / FE-01 / BE-01
- **Gate Status:** `G0 = APPROVED`, `G1 = APPROVED — CONTRACT FROZEN`
- **Source Packet:** [G0_G1_DECISION_PACKET.md](file:///d:/Projects/careerpath-frontend/reports/G0_G1_DECISION_PACKET.md)

---

## 1. Frozen G0 / G1 Decisions

| ID | Area | Frozen Decision | Status |
|---|---|---|---|
| **G0-BASE** | Documentation & Repository | `DOC-00`–`DOC-06` baseline ratified for Hackathon implementation; official branch for FE-01 is `feature/fe01-foundation`; monorepo layout uses `frontend/` (React SPA) and `backend/` (Laravel 13 API). | **APPROVED / FROZEN** |
| **API-OD-12** | Legacy Code Rule | Clean-room implementation only. No legacy source code, migrations, seeders, or prototypes reused. | **APPROVED / FROZEN** |
| **API-OD-01** | Authentication (Sanctum) | Laravel Sanctum Personal Access Token (`Authorization: Bearer <token>`), token lifetime **7 days**, stored in **`sessionStorage`**, `POST /api/auth/logout` revokes active token. **No stateful cookie auth** (`supports_credentials = false`). | **APPROVED / FROZEN** |
| **API-OD-10** | Environment & CORS | Frontend: `http://localhost:5173`; Backend: `http://127.0.0.1:8000`; API base: `http://127.0.0.1:8000/api` via `VITE_API_BASE_URL`; CORS origin: `http://localhost:5173` with `credentials = false`. | **APPROVED / FROZEN** |
| **API-OD-03** | API Conventions & P05 | JSON payloads use `snake_case`; identifiers treated as opaque by frontend; default `per_page = 20`; default profession ordering `A–Z` (no explicit sort query param for MVP); `P05` uses `GET /api/public/occupations/{slug}` (unique `slug`, response still includes `id` for relational needs). | **APPROVED / FROZEN** |
| **DS-OD-01** | Scope, Design & Copy | Target remains strictly **46 frames** (`P00`, `P01`–`P07`, `U01`–`U18`, `A01`–`A20`). **`Analitik Produk` is OUT OF SCOPE** and excluded from `AdminLayout`/`A01`. Figma PDF is visual reference only; CareerPath custom tokens (`#18324B`, `#0F8B8D`, `#0B7476`, `#3D78A8`, `#F7F9FA`, `#FFFFFF`, `#22313F`, `#D8E1E7`, `#7B8A97`, semantic status colors, `Inter`) are authoritative. Neutral workplace wording (`"bukan informasi rekrutmen"`) applies. | **APPROVED / FROZEN** |
| **DS-OD-02** | Frontend Route Map | Indonesian routes per `DOC-02` §8: `/_design` (dev-only), `/`, `/jelajahi`, `/jelajahi/:kategori`, `/profesi`, `/profesi/:slug`, `/masuk`, `/daftar`, `/app/*`, `/admin/*`. | **APPROVED / FROZEN** |
| **DS-OD-03** | Frontend Stack & Tooling | React + TypeScript + Vite + **npm** + Tailwind CSS + **shadcn/ui + Radix UI** + `lucide-react`. **Motion** for normal UI micro-interactions; **GSAP** only for complex sequences; **Lenis** selectively (not mandatory globally). | **APPROVED / FROZEN** |
| **DOC05-OD-01** | Frontend Ownership | `FE-01` owns foundation, `P00`, `P01`–`P07`, `A01`–`A10`; `FE-02` owns `U01`–`U18`, `A11`–`A20` and consumes `FE-01` shared foundation without duplication. | **APPROVED / FROZEN** |

---

## 2. Decisions Still Marked OPEN (Not Frozen — Do Not Invent)

Decisions that remain `OPEN` until their respective domain gates/tasks (`API-OD-02` granular curator permissions if any beyond `admin`/`user`, `API-OD-04` final skill level labels/range — keep config-driven in `config/skillLevels.ts`, `API-OD-05` matching weights, `API-OD-06` minimum completeness, `API-OD-07` full DB schema, `API-OD-08` Excel limits, `API-OD-09` AI provider/retention, `API-OD-11` dashboard/snapshot/archive semantics, `DS-OD-04` U02 CTA hierarchy, `DS-OD-07` auth extras, `DS-OD-08` retention copy) must NOT be hardcoded or decided silently by frontend code.

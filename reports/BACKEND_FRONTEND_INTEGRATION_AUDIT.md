# CareerPath — Backend / Frontend Integration Audit Report

- **Frontend Baseline Audited:** `frontend/integration` @ `c3a3ae8` (`P00–P07`, `U01–U18`, `A01–A20`, Router wired)
- **Backend Implementations Inspected (Read-Only):**
  1. `frontend/integration` workspace: **No `backend/` directory present locally.**
  2. Latest integrated team backend on remote: `origin/careerpath-final-20261206` @ `88b478e` (`backend/` integrated at `c5dbd44`)
  3. Unmerged earlier domain branches on remote (for drift tracking): `origin/feature/be01-career-domain` @ `eb164ae`, `origin/feature/be02-career-domain` @ `6537928`
- **Audit Scope:** strict read-only audit against `DOC-04` / [endpoints.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/endpoints.ts) and frontend services/DTOs (`0` frontend modifications, `0` backend modifications).
- **Date:** 2026-12-06
- **Final Verdict:** **`BLOCKED — CONTRACT MISMATCH`**

---

## 1. Executive Summary

While `origin/careerpath-final-20261206` (`backend/`) expanded backend coverage significantly beyond the earlier `be01-career-domain` and `be02-career-domain` branches (adding `A01`, `A07–A09` canonical aliases, `A13–A20`, `P03–P05` routes, and `BE-02` career intelligence routes), direct comparison with `frontend/integration` (`c3a3ae8`) reveals **critical missing routes, path/prefix mismatches, HTTP method mismatches, strict `#[FailOnUnknownFields]` 422 rejections, status casing drift, and request/response DTO incompatibilities** across Public (`P04–P05`), Admin (`A01–A16`), Supporting (`GET /api/skills`), and User (`U01–U18`) endpoints.

Additionally, `frontend/integration` itself does not yet contain `backend/`, and `origin/careerpath-final-20261206` still protects `A10–A12` routes behind `Be02AdminOnly` (`CP_ADMIN_API_ENABLED=false` by default → `404`). Live E2E execution is therefore **blocked** until backend/frontend contracts are reconciled and mounted together.

---

## 2. Full Endpoint Compatibility Matrix (`frontend/integration` vs `origin/careerpath-final-20261206`)

### 2.1 Public Endpoints (`P02–P05` & Supporting Public Reads)

| Screen | Expected Frontend Endpoint | Backend Route Exists? | Method | Request Params / Fields | Response Fields & Drift | Auth / Role | Mismatch / Drift | Severity |
|---|---|---|---|---|---|---|---|---|
| **P02** | `/api/public/categories` | **YES** (`PublicCategoryController@index`) | `GET` | `search`, `page`, `per_page` (`1..100`) | Returns `id, code, name, description, child_count` (`slug` omitted; frontend falls back `slug ?? id`). | None / Guest | Low: `slug` absent; `publication_status` filter is lowercase `'published'`. | **Low** |
| **P03** | `/api/public/categories/{categoryId}/children` | **YES** (`PublicCategoryController@children`) | `GET` | Path `{category}` (int) | Returns `id, code, name, category_id`; `meta` is full collection count (`slug` omitted). | None / Guest | Low: `slug` absent. | **Low** |
| **P03** | `/api/public/subcategories/{subcategoryId}/groups` | **YES** (`PublicCategoryController@groups`) | `GET` | Path `{subcategory}` (int) | Returns `id, code, name, subcategory_id` (`slug` omitted). | None / Guest | Low: `slug` absent. | **Low** |
| **P04** | `/api/public/occupations` | **YES** (`PublicOccupationController@index`) | `GET` | `search`, `category_id`, `subcategory_id`, `group_id`, `page`, `per_page` | Returns flat `{ id, code, slug, name, summary, group_id, group_name, subcategory_id, subcategory_name, category_id, category_name, skills }`. Frontend `OccupationSummaryDto` expects `{ category: { id, name }, subcategory?, group?, short_description, activity_summary, workplace_summary }`. | None / Guest | **Response DTO mismatch** (`summary` vs `short_description`, flat names vs nested `category`/`subcategory`/`group`, missing `activity_summary`/`workplace_summary`). | **High** |
| **P05** | `/api/public/occupations/{slug}` | **YES** (`PublicOccupationController@showBySlug`) | `GET` | Path `{slug}` | Returns same shallow fields as list + `meta: null`; **omits** `description`, nested taxonomy refs, `activities[]`, `responsibilities[]`, `workplace_summary`, `education_requirements[]`, `skill_requirements[]`, `experience_notes`, `development_summary`, `regulation_note`, `related_occupations[]`, `sources[]`. | None / Guest | **Major Response DTO incomplete** — most P05 detail sections render empty. | **Critical** |
| **U10** | `/api/occupations/{occupationId}/workplaces` | **YES** (`PublicOccupationController@workplaces`) | `GET` | Path `{occupationId}` (int) | Returns `id, industry_id, industry, workplace_type_id, workplace_type, relevance_reason, typical_activities[], source_name, verified_at`. | **Auth drift:** Backend is public; frontend sends optional Bearer token if logged in. | Matches `WorkplaceRecommendationDto` cleanly. | **None / Low** |
| **U12** | `/api/occupations/{occupationId}/education-paths` | **YES** (`PublicOccupationController@educationPaths`) | `GET` | Path `{occupationId}` (int) | Backend returns `level` + `field`; frontend `EducationPathDto` expects `education_level` (`level` omitted from DTO). | Public on BE | **Field name mismatch** (`level` vs `education_level`). | **Medium** |
| **U13** | `/api/occupations/{occupationId}/skill-development-guides` | **NO** | `GET` | Path `{occupationId}` | Backend only has `GET /api/skill-guides` (`GuideController@index`), not scoped under `/occupations/{id}/skill-development-guides`. | `auth:sanctum` | **Missing route / path mismatch (`404`).** | **Critical** |
| **U07, U17** | `/api/skills` & `/api/skills/{skillId}` | **NO** | `GET` | Optional query | **Does not exist** on backend (only `/api/admin/master-data/skills` exists for admin role). | Auth / User | **Missing public/user supporting route (`404`).** | **Critical** |

---

### 2.2 Authentication Endpoints (`P06`, `P07`)

| Screen | Expected Frontend Endpoint | Backend Route Exists? | Method | Request Fields | Response Fields | Auth / Role | Mismatch / Drift | Severity |
|---|---|---|---|---|---|---|---|---|
| **P06** | `/api/auth/login` | **YES** (`AuthController@login`) | `POST` | `email`, `password`, `device_name` (nullable on BE, always sent by FE) | Returns `{ access_token, token_type: "Bearer", expires_at, user: { id, display_name, email, role } }`. | Guest (`throttle:6,1`) | **Token key drift (`access_token` vs `token` in `DOC-04`):** Frontend `AuthContext.tsx` handles `access_token ?? token`. `user` omits `status` and `onboarding_completed`. | **Low** |
| **P07** | `/api/auth/register` | **YES** (`AuthController@register`) | `POST` | `display_name`, `email`, `password`, `password_confirmation` (`confirmed`) | `201` returns `{ user: { id, display_name, email, role } }` **without token**. | Guest | Matches `RegisterPage.tsx` tokenless `201` flow (shows Login CTA). | **None** |
| **All** | `/api/auth/logout` | **YES** (`AuthController@logout`) | `POST` | None | `data: null` (`200`), revokes `currentAccessToken()`. | `auth:sanctum` (`user,admin`) | None. | **None** |
| **All** | `/api/me` | **YES** (`AuthController@me`) | `GET` | None | Returns `{ user: { id, display_name, email, role } }` (`status` & `onboarding_completed` omitted). | `auth:sanctum` (`user,admin`) | Frontend `unwrapMeUser` unwraps `{ user }`; `onboarding_completed` undefined assumes `false` on `Register` redirect if token issued. | **Low** |

---

### 2.3 Admin Endpoints (`A01–A10`)

| Screen | Expected Frontend Endpoint | Backend Route Exists? | Method | Request Fields | Response Fields & Drift | Auth / Role | Mismatch / Drift | Severity |
|---|---|---|---|---|---|---|---|---|
| **A01** | `/api/admin/dashboard` | **YES** (`AdminDashboardController`) | `GET` | None | `{ counts: { published_occupations, pending_reviews, draft_items, active_skills }, pending_reviews[] }`. | `auth:sanctum`, `role:admin` | `pending_reviews[].status` is lowercase (`'draft'\|'review'\|'approved'`), whereas frontend `StatusLabel` expects TitleCase (`'Draft'\|'Review'\|'Published'\|'Archived'`). | **Medium** |
| **A02** | `/api/admin/categories`, `/{id}`, `/{id}/archive` | **NO** (mounted at `/api/admin/master-data/categories*`) | `GET`/`POST`/`PUT`/`POST` | `AdminCategoryRequest` (`#[FailOnUnknownFields]`): `code`, `name`, `description`, `publication_status` (lowercase) | Standard paginated items | `auth:sanctum`, `role:admin` | **Wrong prefix (`/admin/master-data/` → `404` on `/admin/categories`) + lowercase status casing.** | **Critical** |
| **A02** | `/api/admin/subcategories`, `/{id}` (+ archive) | **NO** (mounted at `/api/admin/master-data/subcategories*`) | `GET`/`POST`/`PUT` | `category_id`, `code`, `name`, `description`, `publication_status` | Standard paginated items | `auth:sanctum`, `role:admin` | **Wrong prefix (`404`) + lowercase status casing + missing `/archive`.** | **Critical** |
| **A02** | `/api/admin/occupation-groups`, `/{id}` | **NO** (mounted at `/api/admin/master-data/groups*`) | `GET`/`POST`/`PUT` | `subcategory_id`, `code`, `name`, `description`, `publication_status` | Standard paginated items | `auth:sanctum`, `role:admin` | **Wrong prefix & segment (`/admin/master-data/groups` vs `/admin/occupation-groups` → `404`).** | **Critical** |
| **A03, A04** | `/api/admin/occupations`, `/{id}`, `/{id}/archive` | **NO** (mounted at `/api/admin/master-data/occupations*`) | `GET`/`POST`/`PUT`/`POST` | FE sends `status` query & `{ code, slug, name, summary, description, category_id, subcategory_id, group_id, activities[], responsibilities[], workplace_summary, sources[], publication_status }`. BE `#[FailOnUnknownFields]` allows **only** `group_id, code, slug, name, summary, publication_status`! | BE returns raw Eloquent model without `category`/`subcategory`/`group` or `sources`/`activities`/`responsibilities`. | `auth:sanctum`, `role:admin` | **Wrong prefix (`404`) + `#[FailOnUnknownFields]` 422 on `A04` fields + `status` vs `publication_status` filter + TitleCase vs lowercase status.** | **Critical** |
| **A05** *(Occ Req)* | `/api/admin/occupations/{id}/requirements` | **NO** | `GET`/`PUT` | Unified `{ education_requirements[], skill_requirements[], experience_requirements[], experience_notes }` | **Route does not exist.** BE only has separate `/admin/master-data/occupation-skills` & `/occupation-educations`, zero experience requirements. | `auth:sanctum`, `role:admin` | **Missing endpoint (`404`).** | **Critical** |
| **A06** *(Figma A05)* | `/api/admin/skills`, `/{id}` | **NO** (mounted at `/api/admin/master-data/skills*`) | `GET`/`POST`/`PUT` | FE sends `category`, `level_framework_ref`, `publication_status` + filters `category`, `status`. BE `AdminSkillRequest` (`#[FailOnUnknownFields]`) allows **only** `code, name, description`! | Raw `Skill` rows | `auth:sanctum`, `role:admin` | **Wrong prefix (`404`) + `#[FailOnUnknownFields]` rejects `category`/`level_framework_ref`/`publication_status` + missing filters.** | **Critical** |
| **A07** | `/api/admin/education-programs`, `/{id}` | **YES** (canonical `/admin/education-programs*`) | `GET`/`POST`/`PUT` | FE sends `status` filter & `{ code, level, field, program_name, institution?, description?, occupation_ids?, source_name?, source_url?, verified_at?, publication_status? }`. BE `#[FailOnUnknownFields]` allows **only** `code, level, field, program_name, description`. | Raw `EducationProgram` rows (missing `related_occupations`, `source_*`, `institution`) | `auth:sanctum`, `role:admin` | **`#[FailOnUnknownFields]` 422 on `institution`/`occupation_ids`/`source_*`/`publication_status`; query `status` vs `publication_status`.** | **Critical** |
| **A08** | `/api/admin/industries`, `/{id}` & `/api/admin/workplace-types`, `/{id}` | **YES** (canonical `/admin/industries*`, `/admin/workplace-types*`) | `GET`/`POST`/`PUT` | BE `#[FailOnUnknownFields]` omits `publication_status` on `AdminIndustryRequest` / `AdminWorkplaceTypeRequest`; list filters use `publication_status` not `status`. | Raw models (no `industry_name` / nested `industry` unless loaded) | `auth:sanctum`, `role:admin` | **`#[FailOnUnknownFields]` 422 when `publication_status` sent + `status` query mismatch.** | **High** |
| **A09** | `/api/admin/occupation-workplace-mappings`, `/{id}` | **YES** (canonical `/admin/occupation-workplace-mappings*`) | `GET`/`POST`/`PUT`/`DELETE` | FE filters by `search` & sends optional `source_name`; BE ignores `search` & rejects `source_name` (`#[FailOnUnknownFields]` accepts `source_id` only). | Includes `occupation`, `workplaceType`, `source` relations (`camelCase` `workplace_type` relation key serialized as `workplace_type` in JSON? Check model relation naming). | `auth:sanctum`, `role:admin` | **`#[FailOnUnknownFields]` rejects `source_name` + missing `search` filter.** | **High** |
| **A10** | `/api/admin/roadmaps`, `/{id}` | **YES** *(GATED)* (`AdminRoadmapController`) | `GET`/`POST`/`PUT` | FE queries `search`, `status`; sends `version`, `source_name`, TitleCase `publication_status`. | BE `index()` returns raw `CareerRoadmap` (omits `occupation_name`, `stages_count`, `version`). | `auth:sanctum`, **`Be02AdminOnly` (`CP_ADMIN_API_ENABLED=false` → `404`!)** | **`404` when `CP_ADMIN_API_ENABLED=false` + status casing + missing `occupation_name`/`stages_count`/`search`.** | **Critical** |

---

### 2.4 User Endpoints (`U01–U18`)

| Screen | Expected Frontend Endpoint | Backend Route Exists? | Method | Request / Response Drift | Auth / Role | Severity |
|---|---|---|---|---|---|---|
| **U01, U07, U17** | `/api/me/profile` | **YES** (`Modules\UserProfile\ProfileController`) | `GET`/`PUT` | BE-01 controller returns `{ display_name, education_status, field_of_study, age_range, location, experiences, educations }` and **omits** `skills`, `interests`, `work_preferences` (FE `UserProfileDto` expects them; `Be02ProfileController` wasn't mounted at `/me/profile`). Education keys: BE returns `education_level`/`program_name` vs FE `UserEducationInput` `level`/`field`. | `auth:sanctum` (`user,admin`) | **High** |
| **U07, U17** | `/api/me/skills`, `/{userSkillId}` | **PARTIAL** | `GET`/`POST`/`PUT`/`DELETE` | BE has `GET/POST/PUT /me/skills`, `PUT /me/skills/{id}`, `DELETE /me/skills/{skillId}`. **DTO drift:** FE `addSkill`/`updateSkill` sends `{ skill_id, level, source }` whereas BE `StoreUserSkillRequest`/`UpdateUserSkillRequest` expects **`{ skill_id, current_level, source_type }`**; FE `deleteSkill` passes `userSkillId` while BE queries `where('skill_id', $skillId)`. | `auth:sanctum` | **High** |
| **U07, U17** | `/api/me/experiences`, `/{experienceId}` | **YES** | `GET`/`POST`/`PUT`/`DELETE` | BE `ExperienceRequest` has `#[FailOnUnknownFields]` and **rejects `organization`** (present in `UserExperienceDto`). | `auth:sanctum` (`user,admin`) | **High** |
| **U03–U05** | `/api/career-exploration/sessions`, `/results/{id}` | **NO** (BE uses `/api/exploration-sessions`, `/{id}`) | `POST`/`GET` | **Path mismatch (`404`).** Request also differs: FE sends `activity_preferences, category_id, subcategory_id, group_id, search, explore_all, undecided`; BE accepts only `q, group_id`. Response differs (`session_id`, `filter_summary`, `results: OccupationSummaryDto[]`). | `auth:sanctum` | **Critical** |
| **U06** | `/api/readiness/analyses` | **YES** (`Be02ProfileController@storeReadinessAnalysis`) | `POST` | **Response DTO mismatch:** BE returns `{ id, ready_for_matching, known_skill_count, required_known_skills, missing }`; FE `ReadinessAnalysisResponse` expects `{ readiness_id, occupation, summary, supporting_education, supporting_skills, supporting_experience, gaps, requirement_status, unknown_confirmations }`. | `auth:sanctum` | **Critical** |
| **U07–U09** | `/api/career-matching/runs`, `/{runId}` | **NO** (BE uses `/api/matching/runs`, `/{id}`) | `POST`/`GET` | **Path mismatch (`404`).** Request/Response mismatch: BE `MatchingController@store` takes no `input_snapshot` body (reads DB only) and returns `CareerMatchingRun` model (`id`, `results`) rather than `{ run_id, algorithm_version, completeness, results: [{ occupation, relevance_label, reasons, supporting_skills, gaps, requirement_status }] }`. | `auth:sanctum` | **Critical** |
| **U11** | `/api/skill-gap/analyses` | **NO** (BE uses `/api/skill-gap`) | `POST` | **Path mismatch (`404`)** + request field `source_run_id` (FE) vs `matching_result_id` (BE) + response `analysis_id`/`items` vs raw `SkillGapAnalysis`. | `auth:sanctum` | **Critical** |
| **U12–U14** | `/api/me/roadmaps`, `/{id}`, `/{id}/stages/{stageId}` | **YES** (`RoadmapController`) | `GET`/`POST`/`PATCH` | **Request/Response mismatch:** FE `createRoadmap` sends `{ occupation_id, source_analysis_id }`, BE `StartRoadmapRequest` **requires `{ roadmap_id, matching_run_id? }`** (`422`!). Stage status enum mismatch (`'Belum Dimulai' \| 'Sedang Berjalan' \| 'Selesai'` vs `'not_started'` etc.). | `auth:sanctum` | **Critical** |
| **U15** | `/api/me/saved-careers`, `/{occupationId}` | **NO** (BE uses `/api/saved-careers`, `/{occupationId}`) | `GET`/`POST`/`DELETE` | **Path mismatch (`404` — missing `/me/` prefix).** | `auth:sanctum` | **Critical** |
| **U16** | `/api/me/analysis-history`, `/{snapshotId}` | **YES** (`Be02ProfileController`) | `GET` | **DTO & query drift:** BE ignores `type`/`date_from`/`date_to` filter params and returns `{ id: 'run_1'\|'gap_1', type, title, status, created_at }` without `input_summary` or `algorithm_version`. | `auth:sanctum` | **Medium** |
| **U18** | `/api/ai/conversations`, `/{id}`, `/{id}/messages` | **YES** (`AiController`) | `GET`/`POST` | **Request/Response mismatch:** BE `StoreAiMessageRequest` requires **`{ content }`** while FE sends **`{ message }`** (`422`!). Conversation returns `id` instead of `conversation_id`, messages return `role`/`provider_mode` instead of `sender`/`provider_status`, and POST message returns `{ mode, ai_active, reply }` instead of `{ user_message, assistant_answer }`. | `auth:sanctum` | **Critical** |

---

### 2.5 Admin Governance & Import Endpoints (`A11–A20`, Currently UI `HOLD` in Frontend)

*(Note: `A11–A20` pages currently execute zero network calls due to `ApiIntegrationHoldBanner`, but their target endpoints are contracted in [endpoints.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/endpoints.ts), [admin.api.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/services/admin.api.ts), and [import.api.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/services/import.api.ts).)*

| Screen | Expected Frontend Endpoint | Backend Route Exists? | Method | Mismatch / Drift | Auth / Role | Severity |
|---|---|---|---|---|---|---|
| **A11** | `/api/admin/roadmaps/{id}/stages`, `/admin/roadmap-stages/{stageId}` | **PARTIAL** (`AdminRoadmapController`) | `POST`/`PUT`/`DELETE` | Backend mounts stage update/delete at `/admin/roadmaps/{id}/stages/{stageId}` (not `/admin/roadmap-stages/{stageId}`), and protects with **`Be02AdminOnly` (`404` by default)**. | `auth:sanctum`, `Be02AdminOnly` | **Critical** |
| **A12** | `/api/admin/skill-development-guides`, `/admin/learning-resources` | **PARTIAL** | `GET`/`POST`/`PUT`/`DELETE` | Backend uses **`/admin/skill-guides`** (path mismatch vs `/admin/skill-development-guides`) and protects both with **`Be02AdminOnly` (`404` by default)**. | `auth:sanctum`, `Be02AdminOnly` | **Critical** |
| **A13** | `/api/admin/data-sources` | **YES** (`AdminDataSourceController`) | `GET`/`POST`/`PUT` | `#[FailOnUnknownFields]` uses `{ code, name, type, url, description, verification_status }` whereas `DataSourceDto` expects `{ source_name, source_type, url, verified_at, notes, usage_count }`. Backend adds `/verify` & `/reject`; missing referencing-records endpoint (`Lihat record`). | `auth:sanctum`, `role:admin` | **High** |
| **A14** | `/api/admin/reviews`, `/reviews/{id}/approve\|return\|archive`, `/publication-history` | **PARTIAL** (`AdminReviewController`) | `GET`/`POST` | **Path/Verb Drift:** Backend uses singular **`/api/admin/review`**, `/reject` instead of `/return`, `/{entityType}/{id}/...` for non-category types, and **misses `GET /api/admin/publication-history`**. | `auth:sanctum`, `role:admin` | **Critical** |
| **A15** | `/api/admin/users`, `/admin/users/{userId}/status` | **YES** | `GET` / **`PUT` vs `PATCH`** | **HTTP Method Mismatch (`405`):** Frontend `adminApi.updateUserStatus` sends `PATCH`; backend route requires `PUT`. Response returns `name` instead of `display_name`. | `auth:sanctum`, `role:admin` | **Critical** |
| **A16** | `/api/admin/audit-logs` | **YES** (`AdminAuditLogController`) | `GET` | Backend supports `actor_id, action, entity_type, entity_id, request_id, date_from, date_to` (missing actor/target `search`), and raw `AuditLog` uses `created_at` instead of `occurred_at`. | `auth:sanctum`, `role:admin` | **Medium** |
| **A17–A20** | `/api/admin/imports/*` (`template`, `POST /`, `GET /`, `/{id}`, `/validate`, `/preview`, `/commit`, `/error-report`) | **YES** (`AdminImportController`) | `GET`/`POST` | Routes match! Minor drifts: `upload` returns `original_filename` instead of `file_name`; `GET /template` and `GET /{id}/error-report` require Bearer auth while `importApi` returns raw URL strings (cannot attach `Authorization: Bearer`); `history` uses `status` vs `search` still open; `preview` omits `file_name`/old-vs-new diff rows; `commit` omits `skipped_count`. | `auth:sanctum`, `role:admin` | **Medium** |

---

## 3. Cross-Cutting Findings Summary

### 3.1 Missing Routes (Expected by Frontend, Absent on Backend)
1. `GET /api/skills` & `GET /api/skills/{skillId}` (`U07`, `U17` skill catalog)
2. `GET /api/occupations/{occupationId}/skill-development-guides` (`U13`)
3. `GET/PUT /api/admin/occupations/{id}/requirements` (`A05` Occupation Requirements)
4. `GET /api/admin/publication-history` (`A14` publication history)
5. `POST /api/admin/subcategories/{id}/archive`, `/occupation-groups/{id}/archive`, `/skills/{id}/archive` (only categories/occupations/education/industries/workplaces have `/archive`)
6. *(Conditional Missing — `404` by default)* `A10–A12` routes when `CP_ADMIN_API_ENABLED=false` or Gate `manage-be02-content` is undefined.

### 3.2 Path / Prefix / Method / Casing Mismatches
- **Route Prefix & Names:**
  - `A02–A06`: `/api/admin/master-data/...` (BE) vs `/api/admin/...` (FE/DOC-04), and `/groups` (BE) vs `/occupation-groups` (FE).
  - `U03–U05`: `/api/exploration-sessions` (BE) vs `/api/career-exploration/sessions` (FE).
  - `U07–U09`: `/api/matching/runs` (BE) vs `/api/career-matching/runs` (FE).
  - `U11`: `/api/skill-gap` (BE) vs `/api/skill-gap/analyses` (FE).
  - `U15`: `/api/saved-careers` (BE) vs `/api/me/saved-careers` (FE).
  - `A11`: `/api/admin/roadmaps/{id}/stages/{stageId}` (BE) vs `/api/admin/roadmap-stages/{stageId}` (FE).
  - `A12`: `/api/admin/skill-guides` (BE) vs `/api/admin/skill-development-guides` (FE).
  - `A14`: `/api/admin/review` & `/reject` (BE) vs `/api/admin/reviews` & `/return` (FE).
- **HTTP Method Mismatch:** `A15` `PATCH /admin/users/{id}/status` (FE) vs `PUT /admin/users/{id}/status` (BE).
- **Enum / Status Value Casing:**
  - Frontend uses TitleCase `'Draft' | 'Review' | 'Published' | 'Archived'`; backend stores & validates lowercase `'draft' | 'review' | 'approved' | 'published' | 'archived'`.
  - Backend list endpoints filter on `?publication_status=`; FE `A03`, `A06`, `A07`, `A08`, `A10` send `?status=`.
  - Frontend `RoadmapStageStatus` uses `'Belum Dimulai' | 'Sedang Berjalan' | 'Selesai'`; BE `RoadmapController` initializes `'not_started'`.

### 3.3 Auth, Token, Pagination & `snake_case` Audit
- **Auth & Token (`P06–P07`):** Consistent Sanctum Bearer token mode (`credentials: 'omit'`, `sessionStorage`). `AuthController@login` returns `access_token` (FE handles `access_token ?? token`), `register` returns tokenless `201` (FE supports it), and `/me` returns `{ user }` (FE unwraps it), though `/me` omits `status` and `onboarding_completed`. `import.api.ts` download URLs (`/imports/template`, `/error-report`) cannot authenticate when opened directly as plain links because Bearer headers are not sent by `<a href>` navigation.
- **Pagination:** Both FE and BE use `current_page, per_page, total, last_page` with default `per_page = 20` and max `100`. Minor drift: BE `PublicCategoryController@children/@groups` returns full-length `per_page`, BE `PublicOccupationController@showBySlug` returns `meta: null` (FE normalizes to `{}`), and `BE02ApiResponse::paginated` returns `meta` inside `{ data, message, meta, request_id }`.
- **`snake_case` Compliance:** All active JSON keys across BE-01 & BE-02 controllers use `snake_case` cleanly (`API-OD-03`). No camelCase leaks were observed in inspected response payloads.

### 3.4 Backend Endpoints Implemented but Unused by Frontend
- `GET /api/health` (`api.health`)
- `GET/POST/PUT/DELETE /api/me/educations` (BE-01; FE uses `/me/profile` / matching snapshot)
- `PUT /api/me/skills`, `GET/POST/PUT/DELETE /api/me/interests`, `PUT /api/me/work-preferences` (BE-02)
- `GET /api/me/readiness` (`GET`, FE calls `POST /readiness/analyses`)
- `GET /api/matching/runs`, `GET /api/exploration-sessions/{id}`, `GET /api/skill-gap/{id}`, `GET /api/roadmaps`, `GET /api/roadmaps/{id}`, `GET /api/me/roadmaps`
- `GET /api/skill-guides` (public/user without `/occupations/{id}/skill-development-guides`)
- `/api/admin/master-data/occupation-skills*` & `/occupation-educations*`
- `POST /api/admin/data-sources/{id}/verify` & `/reject`
- `POST /api/admin/review/{entityType}/{id}/submit` & `/publish`
- `PUT /api/admin/users/{id}/role` (`AdminUsersPage` intentionally forbids role mutation per spec)
- `DELETE /api/admin/skill-guides/{id}`, `DELETE /api/admin/learning-resources/{id}`, `DELETE /api/admin/roadmaps/{id}`, `POST/PUT/DELETE /api/admin/roadmaps/{id}/stages*` (backend active only when `Be02AdminOnly` enabled)

---

## 4. Final Verdict

**`BLOCKED — CONTRACT MISMATCH`**

*(Both missing `DOC-04` endpoints and widespread route-prefix, path, HTTP-method, `#[FailOnUnknownFields]`, status-casing, and DTO mismatches between `frontend/integration` @ `c3a3ae8` and `origin/careerpath-final-20261206` @ `88b478e` block end-to-end integration—alongside `frontend/integration` not yet mounting a local `backend/` runtime.)*

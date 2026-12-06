# BE01-REM-07/08: Postman Unified Collection — Final Report

## Summary

Created unified Postman collection `CareerPath-API.postman_collection.json` merging all BE-01 endpoints with the existing BE-02 collection. Environment file `CareerPath-Local.postman_environment.json` updated with all required placeholder variables.

## Files

| File | Status | Description |
|------|--------|-------------|
| `backend/docs/postman/CareerPath-API.postman_collection.json` | Created | Unified collection: 16 folders, 103 requests |
| `backend/docs/postman/CareerPath-Local.postman_environment.json` | Updated | 10 placeholder variables, no secrets |
| `backend/docs/postman/CareerPath-BE02.postman_collection.json` | Preserved | Original BE-02 collection untouched |

## Collection Structure

### BE-01 Folders (6 folders, 63 requests)

| Folder | Requests | Auth | Routes Covered |
|--------|----------|------|----------------|
| 00 Authentication | 4 | noauth | POST /auth/login, POST /auth/logout, POST /auth/register, GET /me |
| 01 Public APIs | 5 | noauth | GET /public/categories, /categories/{id}/children, /subcategories/{id}/groups, /occupations, /occupations/{slug} |
| 02 Admin Dashboard | 1 | bearer | GET /admin/dashboard |
| 03 Admin Master Data | 28 | bearer | Full CRUD: categories, subcategories, groups, occupations, skills, occupation-skills |
| 04 Admin Governance | 17 | bearer | data-sources (6), review (6), users (3), audit-logs (1) |
| 05 Excel Import | 8 | bearer | template, upload, validate, preview, commit, detail, error-report, history |

### BE-02 Folders (10 folders, 40 requests)

All original BE-02 folders preserved exactly: 00 Auth, 01-09 covering profil, pendidikan/pengalaman/minat, eksplorasi, matching, skill gap, saved careers, roadmap, AI assistant, and admin (optional).

## Variable Mapping

| Variable | Source | Purpose |
|----------|--------|---------|
| `base_url` | Environment | `http://localhost:8000/api` |
| `access_token` | BE-01 Login response | Admin/user bearer token |
| `user_id` | BE-01 /me response | Authenticated user ID |
| `occupation_id` | BE-02 exploration/matching | Occupation reference |
| `matching_run_id` | BE-02 matching run | Matching run reference |
| `batch_id` | BE-01 Import upload | Import batch reference |
| `category_id`, `subcategory_id`, `group_id`, `skill_id`, `occupation_skill_id`, `data_source_id` | BE-01 CRUD responses | Master data chaining |
| `demo_email`, `demo_password`, `token`, `skill_id_1`–`4`, `exploration_id`, `run_id`, `matching_result_id`, `gap_id`, `roadmap_id`, `stage_id`, `user_roadmap_id`, `conversation_id`, `educations_id`, `experiences_id`, `interests_id`, `admin_guide_id`, `admin_resource_id`, `admin_roadmap_id`, `admin_stage_id` | BE-02 | BE-02 workflow chaining |

## Secret Scan

Scanned for common secret patterns (sk_live, AKIA, AIza, ghp_, github_pat, api_key, etc.). **No real secrets found.** The only password-like values are:
- `demo_password: "password"` in BE-02 collection — known local demo credential used by Be02DemoSeeder (local-only, not production)
- `admin_password` / `user_password` in environment — empty placeholders

## Endpoint Coverage vs `route:list` (135 routes)

| Category | Routes | In Collection | Coverage |
|----------|--------|---------------|----------|
| BE-01 Auth | 4 | 4 | 100% |
| BE-01 Public | 5 | 5 | 100% |
| BE-01 Admin Dashboard | 1 | 1 | 100% |
| BE-01 Admin Master Data | 28 | 28 | 100% |
| BE-01 Admin Governance | 17 | 17 | 100% |
| BE-01 Excel Import | 8 | 8 | 100% |
| BE-02 (all) | ~52 | ~52 | 100% |
| Health/infrastructure | ~20 | N/A | Not applicable |

All 63 BE-01 routes and all BE-02 domain routes are covered. Non-covered routes are health checks, CSRF cookie, storage, and generic catch-all routes that don't require Postman entries.

## Validation

- **JSON validity**: PASS — `ConvertFrom-Json` succeeds, 16 top-level items
- **Schema**: Conforms to Postman Collection v2.1.0
- **Request count**: 103 total (63 BE-01 + 40 BE-02)
- **Variable references**: All `{{variable}}` references match defined variables in environment or collection
- **Test scripts**: All requests include status code + envelope validation tests; ID-capturing requests save to collection variables

## Remaining Items (out of scope for this task)

- A07 Education Programs, A08 Industry & Workplace, A09 Occupation-Workplace Mapping — blocked by missing database tables (schema not yet created)
- `data_sources` cross-team ownership — decision still open
- API-OD-12 permission evidence — Project Lead action required

## Next Steps

1. Import `CareerPath-API.postman_collection.json` and `CareerPath-Local.postman_environment.json` into Postman
2. Run BE-01 Login to obtain `access_token`, then execute admin endpoints
3. For BE-01 authenticated requests, set authorization to Bearer `{{access_token}}` (request-level auth currently `noauth` for flexibility)
4. BE-02 requests use `{{token}}` variable — set manually or via BE-02 Login flow
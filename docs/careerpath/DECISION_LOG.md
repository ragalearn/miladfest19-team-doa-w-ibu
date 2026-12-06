# CareerPath Decision Log

## AD-001 — A17 Official Template Format (V3)

**Decision date:** 2026-12-06  
**Decider:** Project Lead  
**Status:** Approved  
**Scope:** MVP / Demo implementation

### Approved Configuration

| Setting | Value |
|---------|-------|
| Template version | V3 |
| File extension | `.xlsx` |
| Maximum file size | 10 MB |
| Maximum sheets | 12 |
| Maximum rows per sheet | 5,000 |
| Maximum total rows | 20,000 |
| Import mode | `create_only` |
| Download endpoint | `GET /api/admin/imports/template` |
| Template filename | `CareerPath_Master_Data_Template_V3.xlsx` |
| MIME type | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` |

### Template Structure (11 sheets)

Exact sheet names and headers are defined in `App\Services\Admin\Import\ImportService::SHEET_HEADERS` as the single source of truth:

1. Categories — `code, name, description`
2. Subcategories — `code, category_code, name, description`
3. Groups — `code, subcategory_code, name, description`
4. Occupations — `code, group_code, name, slug, summary`
5. Skills — `code, name, description`
6. Occupation Skills — `occupation_code, skill_code, requirement_type, target_level, priority`
7. Education Programs — `code, level, field, program_name, description`
8. Industries — `code, name, description`
9. Workplace Types — `code, industry_code, name, description`
10. Occupation Educations — `occupation_code, education_program_code, relationship_type, is_mandatory, rationale, source_code`
11. Occupation Workplaces — `occupation_code, workplace_type_code, relevance_reason, activity_example, source_code`

### Constraints

- Do NOT create a new 17-sheet template. The existing backend V3 format is the official MVP format.
- Do NOT add roadmap, skill guide, learning resource, or source reference sheets to the V3 template — they are not part of the existing backend import contract.
- Do NOT add, rename, translate, or reorder headers without explicit approval.
- Upload and validation remain on HOLD; only template download is activated.
- All imported content remains Draft (never auto-published).

### Related

- Backend: `App\Services\Admin\Import\ImportService` (constants + `SHEET_HEADERS` + `downloadTemplate()`)
- Backend route: `GET /api/admin/imports/template` (middleware: `auth:sanctum`, `role:admin`)
- Frontend: `BulkImportPage.tsx`, `import.api.ts`
- Dependency: `phpoffice/phpspreadsheet` (installed)

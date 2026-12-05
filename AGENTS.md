# CareerPath — FE-01 Antigravity Workspace Rules

## Mission

You are the implementation agent for CareerPath Frontend FE-01.

Your job is to implement the FE-01 frontend scope using the project documentation and visual references in this workspace.

## Source-of-truth priority

Use sources in this order:

1. `docs/careerpath/00_MULAI_DI_SINI/`
2. `docs/careerpath/01_DOKUMEN_UTAMA/`
3. `docs/careerpath/02_PROMPT_ANGGOTA/FE-01_ANGGOTA_1/FE-01_ROLE_PROMPT.md`
4. `docs/careerpath/03_REFERENSI_DESAIN/MASTER_PROMPT_UI_CareerPath.md`
5. `docs/careerpath/03_REFERENSI_DESAIN/CareerPath_UI_Figma_Export.pdf`
6. `docs/careerpath/04_REFERENSI_TAMBAHAN/` only when relevant

Project requirements, API contracts, ownership rules, and open decisions are authoritative. The Figma PDF is a visual reference, not permission to invent requirements.

## Current workspace fact

The supplied project package contains documentation and prompts, not the actual frontend source code. Do not pretend application source exists. Before implementation, inspect the repository where the actual frontend source code is mounted/provided.

## FE-01 ownership

- Frontend foundation
- Router
- Providers
- Route guards
- PublicLayout
- UserLayout
- AdminLayout
- Global styles/design tokens
- Shared UI primitives
- API client
- Frontend DTO/TypeScript types
- Shared error handling
- P00 Design System Board implementation
- P01–P07 Public/Auth pages
- A01–A10 Admin pages
- FE-01 integration/regression

FE-02 owns U01–U18. FE-02 must reuse FE-01 foundations instead of duplicating them.

## Architecture rules

- Backend is authoritative for business logic.
- Never calculate matching business results in the frontend.
- Never calculate skill-gap business results in the frontend.
- Never implement authorization as frontend-only security.
- Never hardcode live master data in page components.
- Use one shared API client.
- Do not create duplicate layouts or UI primitives.
- Do not change API contracts silently.
- Do not invent final decisions for items marked OPEN.
- Preserve unrelated functionality.
- Avoid unrelated refactors.

## Visual direction

Follow the CareerPath visual system from the design specification and the Figma export:

- Minimal editorial SaaS
- Calm, light, professional
- One primary action per screen
- No decorative gradients
- No unnecessary decorative graphics
- Clear information hierarchy
- Natural Indonesian UI copy
- Inter typography
- Accessible focus states
- Responsive layouts

Core design tokens from the provided design reference include:

- Navy: `#18324B`
- Teal: `#0F8B8D`
- Teal Strong / primary button: `#0B7476`
- Blue: `#3D78A8`
- Background: `#F7F9FA`
- Surface: `#FFFFFF`
- Text: `#22313F`
- Border: `#D8E1E7`
- Success: `#1E7A4F`
- Warning: `#9A6200`
- Danger: `#B42318`

The PDF's page 124 contains the full design system board. Use it as the visual reference.

## Micro-interactions and motion

The frontend must not feel static, but motion must remain purposeful and restrained.

Use:
- subtle button hover/press animations
- card hover feedback where appropriate
- active/selected state transitions
- input/focus transitions
- modal/dialog entrance and exit transitions
- list/filter transitions when useful
- section reveal animations where appropriate

Preferred tooling when justified:
- Motion for UI transitions and small interactions
- GSAP for complex sequences/timelines where Motion is not appropriate
- Lenis for smooth scrolling on suitable public/marketing pages

Rules:
- respect `prefers-reduced-motion`
- avoid animation on every element
- do not compromise accessibility
- do not make admin/data-entry screens feel slow or theatrical
- avoid layout shift
- keep animation performant

## UI states

Every relevant screen should account for:
- loading
- empty
- error
- success
- confirmation
- validation
- forbidden/not allowed
- not found

These are variants of the relevant screen, not unrelated decorative pages.

## Unknown vs level 0

Never treat missing information as level 0.

`Unknown / Belum Ada Informasi` and `Belum Memiliki / level 0` have different meanings in CareerPath.

## Workflow

Before coding:
1. Inspect the current repository.
2. Read the relevant project documents.
3. Read the relevant API contract.
4. Inspect existing implementation before creating new abstractions.
5. Check OPEN decisions.
6. Produce a plan.

During coding:
1. Make the smallest coherent change.
2. Reuse shared components.
3. Keep types explicit.
4. Avoid duplication.
5. Avoid unrelated refactors.

After coding:
1. Run typecheck/lint/tests/build when available.
2. Verify affected routes in the browser when practical.
3. Check responsive behavior.
4. Check console errors and API/network failures.
5. Review the diff.
6. Report files changed, checks run, and remaining issues.

## Do not do this

- Do not read a `[CONTOH]` datum in the Figma PDF as production data.
- Do not copy the entire PDF's static sample data into the application as live data.
- Do not invent API endpoints because a UI example shows a button.
- Do not replace the documented CareerPath design language with a generic UI kit look.
- Do not use animation to hide incorrect business logic or broken loading states.

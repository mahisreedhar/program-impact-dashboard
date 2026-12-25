# Implementation Plan

## Phase Status

| Phase   | Name                              | Issue                                                                     | Status      |
| ------- | --------------------------------- | ------------------------------------------------------------------------- | ----------- |
| Phase 0 | Repo bootstrap and docs           | [#1](https://github.com/mahisreedhar/program-impact-dashboard/issues/1)   | Done        |
| Phase 1 | Tooling, CI and hooks             | [#2](https://github.com/mahisreedhar/program-impact-dashboard/issues/2)   | Done        |
| Phase 2 | Data layer and synthetic data     | [#3](https://github.com/mahisreedhar/program-impact-dashboard/issues/3)   | Done        |
| Phase 3 | Role switcher and permissions     | [#4](https://github.com/mahisreedhar/program-impact-dashboard/issues/4)   | Not started |
| Phase 4 | Project selector and overview     | [#5](https://github.com/mahisreedhar/program-impact-dashboard/issues/5)   | Not started |
| Phase 5 | Growth-score engine and analytics | [#6](https://github.com/mahisreedhar/program-impact-dashboard/issues/6)   | Not started |
| Phase 6 | Participants list and detail      | [#7](https://github.com/mahisreedhar/program-impact-dashboard/issues/7)   | Not started |
| Phase 7 | Survey builder and group sessions | [#8](https://github.com/mahisreedhar/program-impact-dashboard/issues/8)   | Not started |
| Phase 8 | Polish, docs and deploy           | [#9](https://github.com/mahisreedhar/program-impact-dashboard/issues/9)   | Not started |
| Phase 9 | Final audit and v1.0.0 release    | [#10](https://github.com/mahisreedhar/program-impact-dashboard/issues/10) | Not started |

---

## Phase 0 — Repo bootstrap and docs

**Status:** Done  
**Goal:** Establish repository structure, agent rules, governance docs, ADRs, and git workflow before writing application code.

**Tasks:**

- [x] Create `AGENTS.md` with architecture, data, git, and quality rules
- [x] Create `docs/IMPLEMENTATION_PLAN.md` and `docs/CHANGELOG.md`
- [x] Create ADR template and initial ADRs (`0000`–`0004`)
- [x] Create `docs/ARCHITECTURE.md` stub, `docs/GIT_WORKFLOW.md`, `docs/CONTRIBUTING.md`, `docs/SECURITY.md`, `docs/SANITIZATION.md`, and `docs/pull_request_template.md`
- [x] Create `README.md`, `LICENSE`, `.gitignore`, `.editorconfig`, `.gitattributes`, `.nvmrc`

**Acceptance Criteria:**

- All governance and planning documents exist on `main` in the initial commit.
- No application features or runtime dependencies are introduced in this phase.

---

## Phase 1 — Tooling, CI and hooks

**Status:** Done  
**Goal:** Scaffold Vite + React + TypeScript (strict) + Tailwind v4 + Vitest + ESLint/Prettier + CI workflows and git hooks.

**Tasks:**

- [x] Initialize Vite React TypeScript project with strict `tsconfig`
- [x] Configure Tailwind CSS v4, React Router, Recharts, `lucide-react`, `react-hot-toast`
- [x] Configure Vitest + React Testing Library + coverage thresholds
- [x] Configure ESLint, Prettier, and pre-commit / commit-msg hooks (Conventional Commits)
- [x] Add GitHub Actions CI workflow (lint, typecheck, test, build)

**Acceptance Criteria:**

- `lint`, `typecheck`, `test`, and `build` scripts pass cleanly on a minimal app shell.
- CI runs all checks on pull requests.

---

## Phase 2 — Data layer and synthetic data

**Status:** Done  
**Goal:** Define domain models, the `Repository` interface, deterministic synthetic seed data for Lakeside Community Program, and the `localStorage`-backed mock repository.

**Tasks:**

- [x] Define TypeScript types for projects, participants, assessments, surveys, sessions, and principals
- [x] Define `Repository` interface and error types
- [x] Implement deterministic synthetic data generator (using aliases like `Participant 101`)
- [x] Implement `localStorage`-backed `MockRepository` with reset/seed support
- [x] Write unit tests covering repository CRUD, seeding, and determinism

**Acceptance Criteria:**

- UI has zero direct `localStorage` access; all data flows through `Repository`.
- Seed data is 100% fictional and deterministic.

---

## Phase 3 — Role switcher and permissions

**Status:** Not started  
**Goal:** Implement principals/roles, repository-level permission enforcement, and a UI role switcher for demoing access control.

**Tasks:**

- [ ] Define roles (e.g. Admin, Program Coordinator, Viewer) and permission matrix
- [ ] Enforce permissions inside every `Repository` method
- [ ] Build role switcher UI component and auth/principal context
- [ ] Write unit and integration tests for authorized and unauthorized repository calls

**Acceptance Criteria:**

- Unauthorized operations throw/reject at the repository layer regardless of UI state.
- Role switcher updates active principal and reflects permission boundaries in the UI.

---

## Phase 4 — Project selector and overview

**Status:** Not started  
**Goal:** Build the main dashboard shell, navigation, project selector, and overview KPIs with loading, empty, and error states.

**Tasks:**

- [ ] Build responsive layout shell (sidebar/header, navigation, toast container)
- [ ] Implement project selector persisted via repository/context
- [ ] Build Overview page with summary cards and recent activity
- [ ] Implement loading, empty, and error states with accessible labels
- [ ] Write component tests for overview and project switching

**Acceptance Criteria:**

- Switching projects updates overview metrics cleanly.
- All states (loading, empty, error) are rendered and tested.

---

## Phase 5 — Growth-score engine and analytics

**Status:** Not started  
**Goal:** Implement pure growth-score and analytics functions with unit tests and interactive Recharts visualizations, including a visible illustrative-data disclaimer.

**Tasks:**

- [ ] Implement pure functions for growth-score calculation, cohort aggregation, and trend series
- [ ] Write thorough unit tests for edge cases (empty sets, single points, bounds)
- [ ] Build Analytics page with Recharts visualizations and illustrative-reference disclaimer
- [ ] Ensure accessible chart descriptions and loading/empty/error states

**Acceptance Criteria:**

- Growth-score and analytics logic are pure functions with unit tests.
- Visible disclaimer clearly states reference data is illustrative.

---

## Phase 6 — Participants list and detail

**Status:** Not started  
**Goal:** Build searchable/filterable participants list and individual participant detail view with growth history.

**Tasks:**

- [ ] Build Participants list page with search, filter, and pagination/sorting
- [ ] Build Participant detail page showing alias, cohort, assessment history, and notes
- [ ] Support adding/editing participant records (subject to principal permissions)
- [ ] Write tests for list filtering, detail rendering, and permission-gated actions

**Acceptance Criteria:**

- Only fictional aliases (`Participant 101`, etc.) and synthetic fields are displayed.
- Loading, empty, error, and permission-denied states work as expected.

---

## Phase 7 — Survey builder and group sessions

**Status:** Not started  
**Goal:** Add survey template builder/responses and group session tracking.

**Tasks:**

- [ ] Build Survey Builder and survey list/response views
- [ ] Build Group Sessions list, detail, and attendance logging
- [ ] Enforce repository permissions on survey and session mutations
- [ ] Write unit and component tests for survey and session workflows

**Acceptance Criteria:**

- Users with appropriate roles can create surveys and log group sessions.
- All changes persist via the `Repository` interface.

---

## Phase 8 — Polish, docs and deploy

**Status:** Not started  
**Goal:** Finalize UI polish, accessibility, `README.md`, `docs/ARCHITECTURE.md`, and deployment configuration.

**Tasks:**

- [ ] Complete `README.md` with overview, architecture summary, local setup, and demo guide
- [ ] Complete `docs/ARCHITECTURE.md` with accurate diagrams and module descriptions
- [ ] Audit accessibility (keyboard nav, ARIA labels, contrast) and responsive layout
- [ ] Add static deployment config (e.g. GitHub Pages / Vercel / Netlify SPA fallback)

**Acceptance Criteria:**

- Documentation accurately reflects the implemented application.
- Production build succeeds and serves cleanly.

---

## Phase 9 — Final audit and v1.0.0 release

**Status:** Not started  
**Goal:** Run full sanitization, quality, and security audit, finalize `docs/CHANGELOG.md`, and tag `v1.0.0`.

**Tasks:**

- [ ] Audit codebase against `.denylist.local` and `docs/SANITIZATION.md`
- [ ] Verify zero unused dependencies, dead code, or unreferenced `TODO`s
- [ ] Run full `lint`, `typecheck`, `test`, and `build` suite
- [ ] Update `docs/CHANGELOG.md` for `1.0.0` and prepare release notes

**Acceptance Criteria:**

- All checks pass with zero warnings or denylist hits.
- Repository is ready for `v1.0.0` tag and public portfolio presentation.

# Architecture

## Overview

**Lakeside Community Program** Impact Dashboard is a client-side React 19 + TypeScript (strict) portfolio application. It runs as a static single-page application with zero backend runtime dependencies (see [ADR-0002](adr/0002-client-side-mock-repository.md) and [ADR-0007](adr/0007-route-code-splitting-and-spa-hosting.md)) while modeling multi-project role-based access control (RBAC), anthropometric growth-score analytics, survey rule workflows, and group session tracking.

Static hosting deep-link support (`/participants/part-101`, `/surveys/builder`, `/analytics`) is configured out of the box via `vercel.json` (Vercel) and `public/_redirects` (Netlify / Cloudflare Pages).

```mermaid
flowchart TD
  Router["src/App.tsx (BrowserRouter + React.lazy + Suspense)"] --> Shell["AppShell (Skip Link, Desktop Sidebar, Mobile Drawer, RoleSwitcher)"]
  Shell --> Pages["Feature Pages (/, /projects, /overview, /analytics, /participants, /surveys/*, /sessions, /roles)"]
  Pages --> Hooks["Feature Hooks & Contexts (AuthContext, ProjectContext)"]
  Pages --> Engines["Pure Calculation Engines (LMS Z-Scores, Cohort Analytics, Survey Rules, Safe CSV)"]
  Hooks --> Repo["Repository Interface (Async Contract)"]
  Repo --> LocalRepo["LocalStorageRepository (RBAC Assertions + structuredClone Isolation)"]
  LocalRepo --> Storage["Browser localStorage (lcp_impact_dashboard_v1, schemaVersion = 1)"]
  LocalRepo --> Seed["Deterministic Seed Generator (Mulberry32 PRNG)"]
```

## Layers

- **Domain Layer (`src/domain/`):**
  - `entities.ts`: Domain models (`Project`, `Participant`, `Visit`, `Measurement`, `SurveyQuestion`, `SurveyVisibilityRule`, `SurveyAnswer`, `GroupSession`, `StaffMember`, `PermissionRecord`, `DatasetSnapshot`).
  - `permissions.ts`: Global (`manage_users`, `manage_question_bank`, `view_all_projects`) and project-scoped (`view`, `configure`, `manage_questions`, `manage_staff`, `view_data`, `edit_data`, `view_analytics`) permission keys, `Principal` model, and assertion helpers.
  - `errors.ts`: Typed `RepositoryError` hierarchy (`ForbiddenError`, `NotFoundError`, `ValidationError`).
- **Synthetic Data Layer (`src/data/`):**
  - `prng.ts`: Deterministic zero-dependency Mulberry32 seeded PRNG (`createPrng`).
  - `seed.ts`: Deterministic generator (`generateSeedData`, `getSeedPrincipals`) producing 3 fictional Lakeside projects, 120 alias-only participants (`Participant 101`–`Participant 220`), baseline/endline visits and synthetic measurements, 8 staff principals across 5 roles, survey questions/answers, and 12 group sessions.
- **Repository Layer (`src/repositories/`):**
  - `repository.ts`: Async `Repository` interface covering CRUD, filtered queries, analytics snapshots, and `resetToSeed`.
  - `localStorageRepository.ts`: `LocalStorageRepository` backed by versioned `localStorage` (`lcp_impact_dashboard_v1`, `schemaVersion = 1`) with automatic seed recovery and `structuredClone` isolation ([ADR-0006](adr/0006-versioned-localstorage-and-deterministic-prng.md)).
- **Auth & UI Guard Layer (`src/auth/`):**
  - `authStorage.ts`: Isolates `sessionStorage` persistence (`lcp_demo_active_principal_v1`) for the active demo principal so UI components never touch browser storage directly.
  - `AuthContext.tsx` / `authContextDef.ts` / `useAuth.ts`: Exposes the active `Principal`, all 8 seeded principals, the 5 canonical demo principals, `selectPrincipal`, and `signOut`.
  - `usePermissions.ts`: Exposes `hasGlobalPermission`, `hasProjectPermission`, `canAccessAnyProject`, and `isSuperuser`, delegating directly to `src/domain/permissions.ts`.
  - `ProtectedRoute.tsx` & `PermissionGuard.tsx`: Route-level and element-level UI guards sharing the domain permission helpers.
- **Project & Overview Layer (`src/projects/`, `src/overview/`):**
  - `ProjectProvider` / `useProjects`: Owns the shared `Repository` instance and exposes `projects`, `activeProjectId`, `activeProject`, `loading`, `error`, `setActiveProject`, and `refreshProjects`. Selections are scoped to the principal that made them, resetting automatically on role switches when the new principal cannot view the previous project (auto-selecting when exactly one project is accessible).
  - `useProjectActions`, `ProjectCard`, `ProjectFormDialog`, `ConfirmDeleteDialog`, and `ProjectSwitcher`: Manage project selection and `PermissionGuard`-gated Create/Delete (superuser) and Edit (`configure`) flows.
  - `src/overview/`: `computeOverviewMetrics`, `useProjectMetrics`, `KpiCards`, `CompletionChart`, and `RecentVisitsTable`.
- **Pure Utilities (`src/utils/`):**
  - `growthReferenceTables.ts`: Illustrative simplified LMS anchor tables (0–60 months, 45–120 cm) calibrated for the synthetic dataset and `ILLUSTRATIVE_DATA_DISCLAIMER` ([ADR-0004](adr/0004-illustrative-growth-reference-data.md)).
  - `growthScore.ts`: Pure Box-Cox LMS calculation, linear table interpolation, MUAC cutoffs, and overall status derivation.
  - `csvExport.ts`: RFC 4180 CSV serializer and browser download helper with spreadsheet formula-injection protection.
- **Analytics Layer (`src/analytics/`, `AnalyticsPage`):**
  - `analyticsMetrics.ts`, `analyticsBreakdowns.ts`, `useProjectAnalytics`, `AnalyticsKpiCards`, `PhaseComparisonChart`, `StatusDonutCard`, `PairedOutcomeShiftCard`, `ZScoreHistogramCard`, `DemographicBreakdownCard`, `SessionAttendanceOutcomesCard`, and `AnalyticsDrilldownTable` powering `/analytics` (`view_analytics`).
- **Participants Layer (`src/participants/`, `ParticipantsPage`, `ParticipantDetailPage`):**
  - `participantUtils.ts`, `useParticipantsData`, `useParticipantDetail`, `ParticipantFiltersBar`, `ParticipantsTable`, `GrowthStatusBadge`, `PhaseComparisonPanel`, and `SurveyResponsesPanel` powering `/participants` and `/participants/:participantId` (`view_data`, inline survey edits gated on `edit_data`).
- **Surveys Layer (`src/surveys/`, `SurveysPage`):**
  - `surveyRules.ts`, `surveyUtils.ts`, `useQuestionBank`, `QuestionBankTab`, `useProjectSurveyBuilder`, `SurveyBuilderTab`, `QuestionFormDialog`, and `SurveyPreviewPanel` powering `/surveys/question-bank` (`manage_question_bank`) and `/surveys/builder` (`manage_questions`).
- **Group Sessions Layer (`src/sessions/`, `GroupSessionsPage`):**
  - `useGroupSessions`, `SessionCard`, and `SessionFormDialog` powering `/sessions` (`view_data`, mutations gated on `edit_data`).
- **UI Shell & Routing (`src/App.tsx`, `src/components/`, `src/pages/`):**
  - `src/App.tsx`: Lazy-loads heavy route views via `React.lazy` and per-route `<Suspense>` fallbacks inside `AppShell` ([ADR-0007](adr/0007-route-code-splitting-and-spa-hosting.md)).
  - `AppShell.tsx`: Provides a keyboard `Skip to main content` link, a two-mode context-aware desktop sidebar and collapsible mobile navigation drawer (`Escape` and backdrop dismissal) switching between Global view (`Projects`, `Question Bank`, `Roles & Permissions`) and Project view (`← All Projects`, active project header, project-scoped links, and `Roles & Permissions`), active project topbar pill on project routes, and topbar `RoleSwitcher`.
  - `RolesPermissionsPage.tsx` (`/roles`): Renders the 5-role capability matrix, seeded user switcher cards, and the Superuser-gated **Reset Demo Data** workflow backed by `ConfirmDialog` and `repository.resetToSeed`.
  - Shared accessible controls (`CustomSelect`, `StatusMultiSelect`, `ConfirmDialog`, `ErrorBoundary`), `RolePickerPage`, `NotAuthorizedPage`, and `NotFoundPage`.

## Data Flow

1. UI hooks obtain the shared `Repository` from `useProjects()` and pass the active `Principal` from `useAuth()` into every repository call.
2. `LocalStorageRepository` asserts the principal's permission first, reads or mutates the `DatasetSnapshot` in `Storage` (self-healing from `generateSeedData` if empty, corrupted, or version-mismatched), and returns `structuredClone`d copies so UI state mutations never leak into storage.

### Feature Data Flows

- **Projects & Overview (`/`, `/projects`, `/overview`):** `/` and `/projects` render `ProjectsPage` (reusing `useProjectMetrics` for card progress bars); opening a project sets `activeProjectId` and navigates to `/overview`, where `useProjectMetrics` fetches `listParticipants`, `listVisits`, and `listGroupSessions` for `activeProject` (`view_data`) and `computeOverviewMetrics` produces KPI totals, completion rates, and alias-only recent visits.
- **Analytics (`/analytics`):** `ProtectedRoute` requires `view_analytics`. `useProjectAnalytics` calls `getProjectAnalyticsSnapshot`, and `buildProjectAnalytics` derives 5 clickable cohort KPIs, baseline vs. endline prevalence series, status composition donut, paired baseline-to-endline outcome shifts, z-score histograms, demographic/site breakdowns, aggregate session-attendance-vs-outcome comparisons, drilldown rows, and safe CSV exports (`buildAnalyticsCsv`).
- **Participants (`/participants`, `/participants/:participantId`):** `ProtectedRoute` requires `view_data` (blocking `view_analytics`-only roles such as Multi-Site Viewer). `useParticipantsData` aggregates participants, visits, and measurements across `view_data`-permitted projects for client-side filtering, sorting, pagination, and CSV export (`buildParticipantsCsv`). `useParticipantDetail` resolves individual records (mapping `NotFoundError` and `ForbiddenError` to dedicated views) and persists inline `saveSurveyAnswer` edits (`edit_data`).
- **Surveys (`/surveys/*`) & Group Sessions (`/sessions`):** Global Question Bank CRUD calls `list/create/update/deleteGlobalSurveyQuestion` (`manage_question_bank`); Project Survey Builder calls `list/create/update/deleteProjectSurveyQuestion` (`manage_questions`) while evaluating live visibility and prefill previews purely in memory. Group Sessions fetches `listGroupSessions` + `listParticipants` (`view_data`) and gates session CRUD on `edit_data`.
- **Demo Seed Reset (`/roles`):** Confirming **Reset Demo Data** invokes `repository.resetToSeed(principal)` (enforcing `assertSuperuser`), calls `refreshProjects()` on `ProjectContext` to reload visible project state, and surfaces toast feedback.

## Permissions Model

Per [ADR-0003](adr/0003-repository-permission-enforcement.md), authorization uses `src/domain/permissions.ts` as the single source of truth across repository and UI layers:

- **Repository Enforcement:** Every `Repository` method validates the caller `Principal` before reading or writing data, throwing `ForbiddenError` on unauthorized calls regardless of UI state.
- **UI & Route Gating:** `usePermissions`, `ProtectedRoute`, and `PermissionGuard` hide unauthorized navigation links/controls and render `NotAuthorizedPage` before lazy route chunks are mounted.
- **Superuser (`isSuperuser: true`):** Bypasses all global and project-scoped checks; required for `createProject`, `deleteProject`, and `resetToSeed`.
- **Global Admin:** Holds global permissions (`manage_users`, `manage_question_bank`, `view_all_projects`) plus explicit read-only project grants.
- **Project-Scoped Roles (`project_manager`, `data_editor`, `viewer`):** Strictly isolated to assigned `projectId`s; cross-project reads or mutations throw `ForbiddenError`.

## Pure Calculation Engines

All domain analytics, rule evaluations, and exports are implemented as deterministic, side-effect-free TypeScript modules with dedicated unit test suites:

- **LMS Growth-Score Engine (`src/utils/growthScore.ts`, `src/utils/growthReferenceTables.ts`):**
  - Linearly interpolates `L`, `M`, `S` parameters across age (`0–60` months) and height (`45–120` cm) reference anchors by sex.
  - Computes Box-Cox z-scores `((X / M)^L - 1) / (L * S)` with logarithmic fallback `ln(X / M) / S` when `|L| <= 1e-6`, clamped to `[-6, +6]`.
  - Classifies `HAZ` (stunting), `WAZ` (underweight), `WHZ` (wasting), `MUAC` (`< 11.5 cm` SAM, `11.5–12.4 cm` MAM, `12.5–13.4 cm` At Risk), and composite `GrowthStatus` (`Severe`, `Moderate`, `At Risk`, `Normal`, `Pending`).
- **Cohort & Overview Aggregators (`src/analytics/analyticsMetrics.ts`, `src/analytics/analyticsBreakdowns.ts`, `src/overview/overviewMetrics.ts`):**
  - Reduce project snapshots into cohort prevalence counts/percentages, baseline vs. endline comparison series, paired outcome shifts, z-score distribution histograms, demographic/site breakdowns, status composition, session attendance outcome comparisons, KPI completion rates, and alias-only recent visit lists.
- **Participant Directory Engine (`src/participants/participantUtils.ts`):**
  - Derives visit phase coverage (`both`, `baseline`, `endline`, `pending`), latest measurements, multi-facet filtering, deterministic sorting, and pagination slices.
- **Survey Rules Engine (`src/surveys/surveyRules.ts`):**
  - Evaluates `isQuestionVisible` / `getVisibleQuestions` for parent-answer dependencies, `prefillEndlineAnswers` (copying baseline answers into empty endline fields without overwriting existing endline responses), section grouping, and section-scoped question reordering.
- **Formula-Safe CSV Serializer (`src/utils/csvExport.ts`):**
  - Implements RFC 4180 quoting/escaping and neutralizes all leading spreadsheet formula characters (`=`, `+`, `-`, `@`, `\t`, `\r`)—including negative numeric values such as `-2.15`—by prefixing them with a single quote (`'`).

## Testing Strategy

The Vitest + React Testing Library suite runs in `jsdom` across 19 test files (130+ tests):

- **Seed & Determinism (`src/data/seed.test.ts`):** Verifies reproducible Mulberry32 output across runs, entity counts, synthetic anthropometric bounds, and alias-only fields.
- **Repository & RBAC (`src/repositories/localStorageRepository.test.ts`):** Verifies auto-seeding, corrupted/stale JSON recovery, CRUD persistence, cascading deletes, superuser `resetToSeed`, global vs. project permission enforcement, and cross-project isolation.
- **Auth & Guards (`src/auth/permissions.test.tsx`):** Verifies `usePermissions`, `PermissionGuard`, and `ProtectedRoute` across all 5 roles, superuser bypass, and signed-out state.
- **Pure Engines (`src/utils/growthScore.test.ts`, `src/utils/csvExport.test.ts`, `src/overview/overviewMetrics.test.ts`, `src/analytics/analyticsMetrics.test.ts`, `src/analytics/analyticsBreakdowns.test.ts`, `src/participants/participantUtils.test.ts`, `src/surveys/surveyRules.test.ts`):** Hand-checked Box-Cox/log z-scores, clamping, MUAC boundaries, CSV escaping/formula neutralization, cohort aggregation, paired outcome shifts, z-score histograms, demographic/session breakdowns, filtering/sorting/pagination, conditional survey visibility, and baseline prefill preservation.
- **Feature Views & Shared Controls (`src/projects/ProjectContext.test.tsx`, `src/components/CustomSelect.test.tsx`, `src/pages/*.test.tsx`):** Verifies loading/empty/error/forbidden states, project switching, analytics KPI filtering & CSV export, participant detail inline survey editing, Question Bank & Survey Builder live preview, and Group Sessions CRUD.
- **App Shell, Lazy Routes & Accessibility (`src/App.test.tsx`):** Verifies `Suspense` fallback and lazy-loaded route transitions, keyboard `Skip to main content` focus management, collapsible mobile navigation drawer, topbar role switching, **Reset Demo Data** confirmation flow, 404 routing, and `ErrorBoundary` recovery.

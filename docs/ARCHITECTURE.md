# Architecture

## Overview

**Lakeside Community Program** Impact Dashboard is a client-side React + TypeScript portfolio application. It runs as a static frontend with zero backend dependencies (see [ADR-0002](adr/0002-client-side-mock-repository.md)) while modeling multi-project RBAC, participant growth monitoring, survey workflows, and group sessions.

## Layers

- **Domain Layer (`src/domain/`):**
  - `entities.ts`: Domain models (`Project`, `Participant`, `Visit`, `Measurement`, `SurveyQuestion`, `SurveyAnswer`, `GroupSession`, `StaffMember`, `PermissionRecord`, `DatasetSnapshot`).
  - `permissions.ts`: Global (`manage_users`, `manage_question_bank`, `view_all_projects`) and project-scoped (`view`, `configure`, `manage_questions`, `manage_staff`, `view_data`, `edit_data`, `view_analytics`) permission keys, `Principal` model, and assertion helpers.
  - `errors.ts`: Typed `RepositoryError` hierarchy (`ForbiddenError`, `NotFoundError`, `ValidationError`).
- **Synthetic Data Layer (`src/data/`):**
  - `prng.ts`: Deterministic Mulberry32 seeded PRNG (`createPrng`).
  - `seed.ts`: Deterministic generator (`generateSeedData`, `getSeedPrincipals`) producing 3 fictional projects, 120 alias-only participants (`Participant 101`–`Participant 220`), baseline/endline visits and synthetic measurements, 8 staff principals across 5 roles, survey questions/answers, and 12 group sessions.
- **Repository Layer (`src/repositories/`):**
  - `repository.ts`: Async `Repository` interface covering CRUD, filtered queries, analytics snapshots, and `resetToSeed`.
  - `localStorageRepository.ts`: `LocalStorageRepository` backed by versioned `localStorage` (`lcp_impact_dashboard_v1`, `schemaVersion = 1`) with automatic seed recovery and `structuredClone` isolation.
- **Auth & UI Guard Layer (`src/auth/`):**
  - `authStorage.ts`: Isolates `sessionStorage` persistence (`lcp_demo_active_principal_v1`) for the active demo principal so UI components never touch storage directly.
  - `AuthContext.tsx` / `authContextDef.ts` / `useAuth.ts`: Provides the active `Principal`, all 8 seeded principals, the 5 canonical role principals, `selectPrincipal`, and `signOut`.
  - `usePermissions.ts`: Exposes `hasGlobalPermission`, `hasProjectPermission`, `canAccessAnyProject`, and `isSuperuser`, delegating directly to `src/domain/permissions.ts`.
  - `ProtectedRoute.tsx` & `PermissionGuard.tsx`: Route-level and element-level UI guards sharing the same domain permission rules.
- **Project & Overview Layer (`src/projects/`, `src/overview/`):**
  - `ProjectProvider` / `useProjects` own the shared `LocalStorageRepository` instance and expose `projects`, `activeProjectId`, `activeProject`, `loading`, `error`, `setActiveProject`, and `refreshProjects`. Projects come from `repository.listProjects(principal)`; selections are stored with the principal that made them, so switching roles reloads the list and resets a selection the new principal cannot access (a lone accessible project is auto-selected).
  - `useProjectActions` wraps create/edit/delete through the repository, shows toasts, and maps `ForbiddenError` to a permission-denied message. `ProjectCard`, `ProjectFormDialog`, `ConfirmDeleteDialog`, and `ProjectSwitcher` are presentational, with `PermissionGuard` gating Create/Delete (superuser) and Edit (`configure`).
  - `src/overview/`: pure `computeOverviewMetrics` (participant total, distinct baseline/endline completion, group sessions, recent visits) plus `useProjectMetrics`, `KpiCards`, `CompletionChart`, and `RecentVisitsTable`.
- **Growth-Score & Export Utilities (`src/utils/`):**
  - `growthReferenceTables.ts`: Illustrative simplified LMS anchor tables (0–60 months, 45–120 cm) calibrated for the demo dataset and `ILLUSTRATIVE_DATA_DISCLAIMER`.
  - `growthScore.ts`: Pure Box-Cox LMS calculation (`calculateLmsZScore` with `|L| <= 1e-6` log fallback and `[-6, +6]` clamping), linear interpolation (`interpolateLms`), MUAC thresholds, and `computeGrowthScores`.
  - `csvExport.ts`: RFC 4180 CSV serializer (`escapeCsvCell`, `buildCsv`, `downloadCsv`) with spreadsheet formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r`).
- **Analytics Layer (`src/analytics/`, `AnalyticsPage`):**
  - `analyticsMetrics.ts`: Pure cohort aggregation (`buildProjectAnalytics`, `filterAnalyticsRows`, `buildAnalyticsCsv`) producing 5 KPI summaries, baseline vs. endline prevalence comparison, and alias-only participant drilldown rows.
  - `useProjectAnalytics`: Fetches `getProjectAnalyticsSnapshot` through `Repository` as the active principal and computes `ProjectAnalyticsSummary`.
  - `AnalyticsKpiCards`, `PhaseComparisonChart`, `AnalyticsDrilldownTable`, and `AnalyticsPage` (`/analytics`, gated by `ProtectedRoute` on `view_analytics`).
- **Participants Layer (`src/participants/`, `ParticipantsPage`, `ParticipantDetailPage`):**
  - `participantUtils.ts`: Pure enrichment (`buildParticipantRows`, `buildParticipantPhaseDetail`, `derivePhaseStatus`), multi-facet filtering (`filterParticipants`), deterministic sorting (`sortParticipants`), pagination (`paginateItems`), and alias-only CSV export (`buildParticipantsCsv`) reusing `computeGrowthScores` and `buildCsv`.
  - `useParticipantsData` / `useParticipantDetail`: Fetch participant, visit, measurement, and survey records exclusively via `Repository` as the active principal, handling `NotFoundError` and `ForbiddenError` states cleanly.
  - `ParticipantFiltersBar`, `ParticipantsTable`, `GrowthStatusBadge`, `PhaseComparisonPanel`, and `SurveyResponsesPanel`: Presentational components with `PermissionGuard` (`edit_data`) gating inline survey answer persistence.
- **Surveys Layer (`src/surveys/`, `SurveysPage`):**
  - `surveyRules.ts` & `surveyUtils.ts`: Pure conditional-visibility evaluation (`isQuestionVisible`, `getVisibleQuestions`), baseline-to-endline prefill (`prefillEndlineAnswers`), section grouping (`groupQuestionsBySection`), and section-scoped reordering (`computeReorderedOrders`).
  - `useQuestionBank` & `QuestionBankTab` (`/surveys/question-bank`): Global Question Bank CRUD gated on `manage_question_bank` via `PermissionGuard` and `Repository`.
  - `useProjectSurveyBuilder`, `SurveyBuilderTab`, `QuestionFormDialog`, & `SurveyPreviewPanel` (`/surveys/builder`): Project-scoped survey builder with section organization, up/down reordering, conditional-visibility and baseline-prefill configuration gated on `manage_questions`, plus an interactive live rule preview.
- **Group Sessions Layer (`src/sessions/`, `GroupSessionsPage`):**
  - `useGroupSessions`, `SessionCard`, `SessionFormDialog`, & `GroupSessionsPage` (`/sessions`): Project-scoped workshop tracking with site filtering, alias-only participant attendee selection, `edit_data`-gated CRUD via `Repository`, and loading/empty/error/no-active-project states.
- **UI / App Shell (`src/components/`, `src/pages/`):**
  - React Router v7 layout (`AppShell`), topbar `RoleSwitcher`, shared `CustomSelect` and `ConfirmDialog` controls, `RolePickerPage` (demo sign-in), `RolesPermissionsPage` (`/roles`), `NotAuthorizedPage` ("No Access"), `ErrorBoundary`, and page views. UI components never access storage directly.

## Data Flow

1. UI components and hooks obtain a `Repository` instance and pass the active `Principal` to every repository call.
2. `LocalStorageRepository` validates the principal's permissions first, then reads or updates the `DatasetSnapshot` in `Storage` (auto-seeding if empty, corrupted, or mismatched `schemaVersion`).
3. Cloned domain objects are returned to callers so in-memory UI mutations cannot corrupt stored state.

### Overview data flow

1. `OverviewPage` reads `activeProject` from `useProjects()`.
2. `useProjectMetrics` calls `listParticipants`, `listVisits`, and `listGroupSessions` for that project as the active principal (requires `view_data`; a `ForbiddenError` becomes the page's error state).
3. `computeOverviewMetrics` reduces the results to KPIs, chart data, and alias-only recent visits, which the presentational components render. The `/projects` cards reuse the same hook for their progress bars.

### Analytics data flow

1. `/analytics` is gated by `ProtectedRoute` requiring `view_analytics` on at least one project.
2. `AnalyticsPage` reads `activeProject` from `useProjects()` and invokes `useProjectAnalytics`, which calls `repository.getProjectAnalyticsSnapshot(principal, projectId)`.
3. `buildProjectAnalytics` computes HAZ/WAZ/WHZ and MUAC classifications via `computeGrowthScores`, summarizes the 5 clickable KPI cohorts and baseline vs. endline prevalence chart, and feeds `AnalyticsDrilldownTable` plus safe `buildAnalyticsCsv` downloads.

### Participants data flow

1. `/participants` and `/participants/:participantId` are gated by `ProtectedRoute` requiring `view_data` on at least one project (roles with `view_analytics` only, such as Multi-Site Viewer, render `NotAuthorizedPage`).
2. `useParticipantsData` queries `listParticipants`, `listVisits`, and `listMeasurements` across `view_data`-permitted projects, derives z-scores and status pills via `computeGrowthScores`, and supports client-side filtering, sorting, pagination, and full filtered CSV export (`buildParticipantsCsv`).
3. `useParticipantDetail` resolves the participant via `getParticipant` across permitted projects (mapping `NotFoundError` and `ForbiddenError` to dedicated UI states), loads visit measurements and survey Q&A, renders side-by-side Baseline vs. Endline comparisons, and gates inline `saveSurveyAnswer` mutations behind `PermissionGuard` (`edit_data`).

### Surveys & Group Sessions data flow

1. `/surveys`, `/surveys/question-bank`, and `/surveys/builder` are gated by `ProtectedRoute` (`manage_question_bank` OR `manage_questions`). Global bank CRUD routes through `listGlobalSurveyQuestions` / `createGlobalSurveyQuestion` / `updateGlobalSurveyQuestion` / `deleteGlobalSurveyQuestion`; project survey questions route through `listProjectSurveyQuestions` / `createProjectSurveyQuestion` / `updateProjectSurveyQuestion` / `deleteProjectSurveyQuestion` (leaving global questions read-only in the project builder).
2. `SurveyPreviewPanel` evaluates conditional visibility (`isQuestionVisible`) and baseline-to-endline prefill (`prefillEndlineAnswers`) purely in memory without mutating stored participant records.
3. `/sessions` is gated by `ProtectedRoute` (`view_data`). `useGroupSessions` fetches `listGroupSessions` and `listParticipants` for the active project, renders alias-only attendees, and gates `createGroupSession` / `updateGroupSession` / `deleteGroupSession` behind `PermissionGuard` (`edit_data`) with `ForbiddenError` toast feedback.

## Permissions Model

Per [ADR-0003](adr/0003-repository-permission-enforcement.md), authorization uses `src/domain/permissions.ts` as a single source of truth across both the repository and UI layers:

- **Repository Enforcement:** Every `Repository` method validates the passed `Principal` before reading or mutating state.
- **UI & Route Gating:** `usePermissions`, `ProtectedRoute`, and `PermissionGuard` delegate to the same domain helpers to hide inaccessible navigation items, gate UI controls, and render `NotAuthorizedPage` on unauthorized routes.
- **Superuser (`isSuperuser: true`):** Bypasses all global and project-scoped checks, and is required for `createProject`, `deleteProject`, and `resetToSeed`.
- **Global Admin:** Holds global permissions (`manage_users`, `manage_question_bank`, `view_all_projects`) plus explicit project grants.
- **Project-Scoped Roles (`project_manager`, `data_editor`, `viewer`):** Access is strictly isolated to assigned `projectId`s; cross-project reads or mutations throw `ForbiddenError`.

## Testing Strategy

- **Seed & Determinism Tests (`src/data/seed.test.ts`):** Verify deterministic output across runs, expected entity counts, valid synthetic measurement bounds and MUAC tiers, and alias-only fields.
- **Repository & RBAC Tests (`src/repositories/localStorageRepository.test.ts`):** Verify auto-seeding, corrupted/stale JSON recovery, CRUD persistence, cascading deletes, superuser bypass, global vs. project permission boundaries, and cross-project isolation.
- **Auth & Permission Guard Tests (`src/auth/permissions.test.tsx`):** Verify `usePermissions`, `PermissionGuard`, and `ProtectedRoute` across all 5 roles, superuser bypass, project-scoped denial, and signed-out state.
- **Project & Overview Tests (`src/projects/ProjectContext.test.tsx`, `src/overview/overviewMetrics.test.ts`, `src/pages/ProjectsPage.test.tsx`, `src/pages/OverviewPage.test.tsx`):** Verify permission-filtered project lists per role, role-switch selection reset, gated create/edit/delete with persistence, `ForbiddenError` toasts, KPI/recent-visit rendering, and loading/empty/error states.
- **Growth-Score, Export & Analytics Tests (`src/utils/growthScore.test.ts`, `src/utils/csvExport.test.ts`, `src/analytics/analyticsMetrics.test.ts`, `src/pages/AnalyticsPage.test.tsx`):** Verify hand-checked Box-Cox and log-fallback LMS calculations, `[-6, +6]` clamping, exact MUAC boundaries, RFC 4180 CSV escaping and formula-injection neutralization, cohort filtering, permission gating, illustrative disclaimer visibility, and CSV download triggers.
- **Participants Tests (`src/participants/participantUtils.test.ts`, `src/pages/ParticipantsPage.test.tsx`, `src/pages/ParticipantDetailPage.test.tsx`):** Verify pure filtering/sorting/pagination/status derivation (including `Pending` without measurements), CSV export, `view_data` route gating, Baseline vs. Endline rendering, `NotFoundError`/`ForbiddenError` handling, and `edit_data` gating for inline survey response persistence.
- **Surveys & Group Sessions Tests (`src/surveys/surveyRules.test.ts`, `src/pages/SurveysPage.test.tsx`, `src/pages/GroupSessionsPage.test.tsx`):** Verify pure conditional-visibility evaluation, baseline-to-endline prefill preservation, section grouping/reordering, Question Bank CRUD + `manage_question_bank` gating, Survey Builder reordering + `manage_questions` gating + interactive live preview, and Group Sessions CRUD + alias-only attendee selection + `edit_data`/`view_data` gating.
- **UI & Shell Tests (`src/App.test.tsx`):** Component and routing tests covering role switching, navigation gating, sign-out/role picker flow, `/roles` matrix, and error/404 boundaries using Vitest + React Testing Library.

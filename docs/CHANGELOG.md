# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-12-27

### Added

- Expanded `/analytics` with 5 new pure-computed Recharts visualizations and unit/component tests:
  - `PairedOutcomeShiftCard` (`computePairedOutcomeShift`): baseline-to-endline Improved / Unchanged / Worsened horizontal stacked bar and mean `ΔHAZ`, `ΔWAZ`, `ΔWHZ`, and `ΔMUAC` summary strip.
  - `ZScoreHistogramCard` (`computeZScoreHistograms`): segmented `HAZ` / `WAZ` / `WHZ` distribution histogram with a `-2 SD` reference line and below-threshold highlighting.
  - `DemographicBreakdownCard` (`computeDemographicBreakdowns`): segmented `By Site` / `By Age` / `By Sex` stacked status bar chart.
  - `StatusDonutCard` (`computeStatusComposition`): cohort nutrition status donut chart with centered total assessed count.
  - `SessionAttendanceOutcomesCard` (`computeSessionAttendanceOutcomes`): grouped comparison of Normal-status and endline improvement rates for participants with `≥ 1 Session` vs. `0 Sessions`, preserving `view_analytics`-only access for Multi-Site Viewer.

- Structured GitHub issue templates (`.github/ISSUE_TEMPLATE/bug_report.yml`, `feature_request.yml`, `config.yml`).
- Issue-first branching, PR closing-keyword rules, and milestone-to-release mapping in `docs/CONTRIBUTING.md`, `docs/GIT_WORKFLOW.md`, and `docs/pull_request_template.md`.
- Public roadmap links in `README.md` and phase issue links in `docs/IMPLEMENTATION_PLAN.md`.
- Vite + React + strict TypeScript + Tailwind CSS v4 project scaffolding and `package.json` scripts (`lint`, `typecheck`, `test`, `build`, `check`).
- Minimal app shell with responsive sidebar, topbar, `ErrorBoundary`, `OverviewPage` placeholder, `NotFoundPage` (404), and Vitest + Testing Library tests.
- ESLint flat config (`.ts`/`.tsx`), Prettier, Husky (`lint-staged`, `gitleaks` staged scan, `commitlint` Conventional Commits).
- GitHub Actions CI workflow (`.github/workflows/ci.yml`) and weekly grouped Dependabot configuration (`.github/dependabot.yml`).
- ADR-0005 documenting tooling, CI, and git hook choices.
- Domain layer (`src/domain/`): entity types, global and project-scoped permission keys, `Principal` helpers, and typed `RepositoryError` classes (`ForbiddenError`, `NotFoundError`, `ValidationError`).
- Deterministic Mulberry32 PRNG (`src/data/prng.ts`) and synthetic seed generator (`src/data/seed.ts`) producing 3 Lakeside Community Program projects, 120 alias-only participants, baseline/endline visits and synthetic measurements, 8 staff principals across 5 roles, survey questions/answers, and 12 group sessions.
- `Repository` interface and `LocalStorageRepository` (`src/repositories/`) with versioned storage (`lcp_impact_dashboard_v1`), auto-seed recovery, cascading deletes, and repository-level RBAC enforcement.
- Unit tests (`src/data/seed.test.ts`, `src/repositories/localStorageRepository.test.ts`) and ADR-0006 documenting versioned `localStorage` snapshots, Mulberry32 PRNG, and typed repository errors.
- Auth & permission layer (`src/auth/`): `AuthContext` backed by seeded demo principals with isolated `sessionStorage` persistence (`authStorage.ts`), `usePermissions` hook delegating to `src/domain/permissions.ts`, `ProtectedRoute`, and `PermissionGuard`.
- Role switcher UI (`RoleSwitcher` topbar dropdown), demo sign-in / role picker screen (`RolePickerPage`), `NotAuthorizedPage` ("No Access") fallback, permission-gated sidebar navigation in `AppShell`, and `/roles` (`RolesPermissionsPage`) capability matrix.
- Unit and component tests (`src/auth/permissions.test.tsx`, `src/App.test.tsx`) covering all 5 roles, superuser bypass, project-scoped denial, route/UI guards, and role switching.
- Project context (`src/projects/`): `ProjectProvider` / `useProjects` share the repository, load only projects the active principal can view, and reset inaccessible selections on role switch.
- Projects page (`/projects`): permission-gated project cards with baseline/endline progress, Create/Edit/Delete dialogs (`PermissionGuard` plus `ForbiddenError` toasts), and loading, empty, and error states.
- Overview dashboard (`/`): active project header and switcher, KPI cards, Baseline vs. Endline Recharts summary, alias-only recent visits table, and pure `computeOverviewMetrics` with unit tests.
- Sidebar "Projects" link and topbar active-project link.
- Growth-score engine (`src/utils/growthScore.ts`) and illustrative linear-interpolated LMS reference tables (`src/utils/growthReferenceTables.ts`) computing clamped HAZ, WAZ, WHZ (`|L| <= 1e-6` log fallback), MUAC cutoffs, and overall status, with hand-checked unit tests (`src/utils/growthScore.test.ts`).
- Safe RFC 4180 CSV export utility (`src/utils/csvExport.ts`) with spreadsheet formula-injection protection and unit tests (`src/utils/csvExport.test.ts`).
- Pure cohort analytics aggregator (`src/analytics/analyticsMetrics.ts`) and `/analytics` page (`AnalyticsPage`, `AnalyticsKpiCards`, `PhaseComparisonChart`, `AnalyticsDrilldownTable`) gated by `view_analytics`, with visible illustrative-data disclaimer banner, clickable KPI cohort filters, Recharts baseline vs. endline chart, alias-only drilldown table, CSV download, and unit/component tests.
- Pure participant directory utilities (`src/participants/participantUtils.ts`) reusing `computeGrowthScores` and `buildCsv` for status derivation, multi-facet filtering (search, project, sex, status, phase), sorting, client-side pagination, and formula-safe CSV export.
- Participants list page (`/participants`, `ParticipantsPage`, `ParticipantFiltersBar`, `ParticipantsTable`, `useParticipantsData`) gated on `view_data`, with row navigation to detail views and loading, empty, and error states.
- Participant detail page (`/participants/:participantId`, `ParticipantDetailPage`, `PhaseComparisonPanel`, `SurveyResponsesPanel`, `useParticipantDetail`) gated on `view_data`, displaying an alias-only header, side-by-side Baseline vs. Endline measurements and z-scores with `Pending` handling and illustrative-data note, `NotFoundError`/`ForbiddenError` states, and `PermissionGuard`-gated (`edit_data`) inline survey response editing persisted through `Repository` with toast feedback.
- Unit and component tests (`src/participants/participantUtils.test.ts`, `src/pages/ParticipantsPage.test.tsx`, `src/pages/ParticipantDetailPage.test.tsx`, and `src/App.test.tsx`).
- Pure survey rule utilities (`src/surveys/surveyRules.ts`) for conditional visibility evaluation (`isQuestionVisible`, `getVisibleQuestions`), baseline-to-endline prefill (`prefillEndlineAnswers`), section grouping (`groupQuestionsBySection`), and section-scoped reordering (`computeReorderedOrders`), plus extended optional `SurveyQuestion` metadata (`section`, `prefillFromBaseline`, `visibilityRule`) persisted through `Repository`.
- Global Question Bank (`/surveys/question-bank`, `QuestionBankTab`, `useQuestionBank`, `QuestionFormDialog`) gated on `manage_question_bank` and Project Survey Builder (`/surveys/builder`, `SurveyBuilderTab`, `useProjectSurveyBuilder`, `SurveyPreviewPanel`) gated on `manage_questions` with section organization, up/down reordering, and interactive conditional-visibility and baseline-to-endline prefill previews.
- Group Sessions page (`/sessions`, `GroupSessionsPage`, `SessionCard`, `SessionFormDialog`, `useGroupSessions`) added to sidebar navigation under `view_data` with site filtering, alias-only participant attendee selection, `edit_data`-gated CRUD via `Repository`, and loading/empty/error/no-active-project states.
- Unit and component tests (`src/surveys/surveyRules.test.ts`, `src/pages/SurveysPage.test.tsx`, `src/pages/GroupSessionsPage.test.tsx`, and updated `src/repositories/localStorageRepository.test.ts` and `src/App.test.tsx`).
- Route-level code splitting (`React.lazy` + `Suspense`) for all 8 dashboard pages in `src/App.tsx`, eliminating Vite's 500 kB chunk-size warning while keeping `AppShell` and `ProtectedRoute` responsive.
- Accessibility and responsive shell polish: keyboard `Skip to main content` link, collapsible mobile navigation drawer (`Escape` and backdrop close), global `:focus-visible` outline rings in `src/index.css`, and Superuser-gated **Reset Demo Data** workflow (`ConfirmDialog` + `repository.resetToSeed` + toast feedback) on `/roles`.
- Static SPA deep-link rewrite configs (`vercel.json` for Vercel and `public/_redirects` for Netlify/Cloudflare Pages) and ADR-0007 documenting route code-splitting and static hosting.
- Complete portfolio `README.md` (highlights, disclaimer, Mermaid architecture diagram, 3-command local setup, 5-role switcher guide, and production tradeoffs) and finalized `docs/ARCHITECTURE.md`.
- Tests in `src/App.test.tsx` covering lazy-loaded route `Suspense` rendering, skip-to-content keyboard focus, mobile navigation drawer, and **Reset Demo Data** confirmation flow.

### Changed

- Made **Projects** (`/`, `/projects`) the default landing route and moved **Program Overview** to `/overview`; clicking **Open Project** sets `activeProjectId` and navigates to `/overview`.
- Refactored `AppShell` (desktop sidebar and mobile drawer) into a two-mode context-aware navigation shell: Global view (`Projects`, `Question Bank`, `Roles & Permissions`) when no project is active, and Project view (`← All Projects`, active project header pill, project-scoped `Overview`, `Analytics`, `Participants`, `Group Sessions`, `Surveys`, plus `Roles & Permissions`) when inside an active project.
- Replaced all `indigo-*`, `purple-*`, `violet-*`, and `slate-*` palette classes/hex values with a **Deep Forest & Sage** (`emerald-800`/`emerald-900`, `emerald-50`/`emerald-200`) and **Warm Stone** (`stone-50`/`stone-200`/`stone-600`/`stone-900`) visual theme across UI components, `:focus-visible` rings, and Recharts visualizations while preserving semantic status colors.
- Standardized participants filter and project switcher select controls with shared `CustomSelect` styling, height, labels, custom chevrons, and aligned action buttons.
- Unified page loading and error alert card styling across Overview, Projects, Analytics, Participants, Participant Detail, Surveys, and Group Sessions, fixed `/sessions` heading hierarchy (`h1` → `h2`), and formatted pre-existing Phase 0 docs/templates to pass `npm run format:check`.

## [0.0.0] - 2026-12-24

### Added

- Repository initialized with governance, agent rules (`AGENTS.md`), implementation plan, ADRs (`0000`–`0004`), git workflow, security/sanitization policies, and root configuration files.

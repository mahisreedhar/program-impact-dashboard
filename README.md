# Program Impact Dashboard — Lakeside Community Program

Multi-project program monitoring and growth-analytics admin dashboard built with React 19, TypeScript (strict), Tailwind CSS v4, and Recharts—featuring repository-enforced RBAC, deterministic synthetic data, and pure calculation engines with zero backend dependencies.

**Live Demo:** _[Live Demo — coming at v1.0.0]_

> **Disclaimer:** Illustrative demo, simplified reference data, not for clinical use. All projects, staff accounts, and alias-only records (`Participant 101`–`Participant 220`) represent the fictional **Lakeside Community Program**.

---

## Key Highlights

- **Defense-in-Depth RBAC:** Every method on the `Repository` interface requires an explicit `Principal` and enforces global and project-scoped permissions independent of UI route/button guards.
- **Zero-Backend Deterministic Sandbox:** Seeded via a zero-dependency Mulberry32 PRNG (`120` alias-only participants across `3` Lakeside centers) in versioned `localStorage`, with a 1-click **Reset Demo Data** control on `/roles`.
- **Pure Calculation Engines:** Box-Cox LMS z-score interpolation (`HAZ`, `WAZ`, `WHZ`) and `MUAC` classification, survey conditional-visibility and baseline-to-endline prefill rules, and formula-injection-safe RFC 4180 CSV serialization.
- **Production-Grade Frontend Hygiene:** Route-level code splitting (`React.lazy` + `Suspense`), accessible keyboard navigation (skip link, focus rings, ARIA dialogs/menus, collapsible mobile drawer), strict TypeScript, ESLint, Prettier, Husky + Commitlint, and 130+ Vitest + React Testing Library tests.

---

## Screenshots

| View                                                    | Preview Placeholder                                                                                                                                 |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Projects & Overview (`/`, `/projects`, `/overview`)** | _Screenshot placeholder — Project-first landing cards, Program Overview KPIs, Baseline vs. Endline completion chart, and alias-only recent visits._ |
| **Growth & Impact Analytics (`/analytics`)**            | _Screenshot placeholder — Illustrative-data disclaimer, clickable cohort KPI filters, prevalence chart, and CSV drilldown export._                  |
| **Participants Directory & Detail (`/participants`)**   | _Screenshot placeholder — Multi-facet search/filter directory and side-by-side Baseline vs. Endline z-score comparison._                            |
| **Survey Builder (`/surveys/builder`)**                 | _Screenshot placeholder — Global Question Bank, section ordering, conditional visibility rules, and live baseline-prefill preview._                 |

---

## Features

- **Multi-Project Workspace (`/`, `/projects`, `/overview`):** Land on the Projects directory, open a center (`Lakeside North`, `Lakeside Central`, `Lakeside South`) into `/overview` with context-aware project navigation, inspect completion KPIs, and create/edit/delete projects according to role permissions.
- **LMS Growth-Score Analytics (`/analytics`):** Computes clamped (`[-6, +6]`) `HAZ`, `WAZ`, and `WHZ` z-scores (`|L| <= 1e-6` logarithmic fallback) plus `MUAC` acute-malnutrition tiers, interactive cohort filtering, and baseline vs. endline prevalence charts.
- **Alias-Only Participant Directory (`/participants`, `/participants/:participantId`):** Search by alias or site code, filter by project/sex/status/visit phase, sort, paginate, inspect side-by-side visit measurements, and edit inline survey responses (`edit_data`).
- **Formula-Safe CSV Exports:** Download filtered analytics cohorts and participant directories through an RFC 4180 serializer that neutralizes spreadsheet formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
- **Survey Question Bank & Rule Builder (`/surveys/*`):** Manage global reusable questions (`manage_question_bank`) and project-specific sections (`manage_questions`) with conditional visibility (`dependsOnQuestionId` / `equalsValue`), baseline-to-endline prefill, and an interactive in-memory rule preview.
- **Group Sessions (`/sessions`):** Log community workshops by site code, topics, facilitator, and alias-only participant attendance (`edit_data`).
- **Interactive Role Switcher & Capability Matrix (`/roles`):** Switch among 5 canonical roles in 1 click from the topbar, inspect the full permission matrix, or restore the initial synthetic dataset via **Reset Demo Data**.

---

## Architecture

UI components never read `localStorage` or `sessionStorage` directly. All reads and writes pass through the async `Repository` contract with the active `Principal`, while analytics, growth scores, survey rules, and CSV exports run in pure, unit-tested functions. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/adr/](docs/adr/) for full details.

```mermaid
flowchart LR
  UI["React Pages & Lazy Routes"] --> Ctx["AuthContext & ProjectContext"]
  UI --> Pure["Pure Engines (LMS Z-Scores, Survey Rules, CSV)"]
  Ctx --> Repo["Repository Interface (RBAC Assertions)"]
  Repo --> Mock["LocalStorageRepository (Versioned Snapshot)"]
  Mock --> Seed["Mulberry32 Deterministic Seed Generator"]
```

---

## Run Locally in 3 Commands

Requires **Node.js 22+** (see `.nvmrc`).

```bash
git clone https://github.com/mahisreedhar/program-impact-dashboard.git
cd program-impact-dashboard && npm ci
npm run dev
```

Run the full quality gate (ESLint, TypeScript `--noEmit`, Vitest suite, Vite production build, and Prettier check):

```bash
npm run check
npm run format:check
```

---

## Role Switcher Demo Guide

Use the topbar **Switch demo role** menu (or `/roles`) to test permission boundaries live:

| Demo Principal                         | Role              | Scope                           | What to Test                                                                                                                                    |
| -------------------------------------- | ----------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Demo Superuser** (`staff-01`)        | `Superuser`       | All 3 projects + bypass         | Create/delete projects on `/projects`, edit global & project surveys, and run **Reset Demo Data** on `/roles`.                                  |
| **Demo Global Admin** (`staff-02`)     | `Global Admin`    | Global + read on all 3 projects | CRUD the Global Question Bank (`/surveys/question-bank`), view all projects/analytics, and observe read-only mode in `/surveys/builder`.        |
| **North Project Manager** (`staff-03`) | `Project Manager` | `Lakeside North` only           | Full project configuration, Survey Builder rules/reordering, participant edits, and group sessions—isolated to `Lakeside North`.                |
| **North Data Editor** (`staff-06`)     | `Data Editor`     | `Lakeside North` (`edit_data`)  | Edit inline survey responses on `/participants/part-101` and create/edit `/sessions`; verify `/surveys` renders **No Access**.                  |
| **Central Viewer** (`staff-07`)        | `Viewer`          | `Lakeside Central` (read-only)  | Browse `Lakeside Central` overview, analytics, participants, and sessions with all mutation buttons hidden; verify repository blocks mutations. |

> **Tip:** On `/roles`, you can also switch to **Multi-Site Viewer** (`staff-08`), which holds `view_analytics` on North & South without `view_data`—demonstrating aggregate `/analytics` access while `/participants` and `/sessions` remain blocked.

---

## What I Would Do Differently in Production

1. **Server-Side Authentication & Authorization:** Replace the client-side demo `AuthContext` with OIDC / OAuth 2.0 sessions backed by `HttpOnly`, `Secure`, `SameSite` cookies and enforce tenant/project RBAC inside backend middleware and database row-level policies.
2. **PostgreSQL & Typed API Backend:** Swap `LocalStorageRepository` for an HTTP/GraphQL implementation of the existing async `Repository` interface backed by PostgreSQL migrations, transactions, cursor pagination, and optimistic concurrency control.
3. **Runtime Schema Validation at Trust Boundaries:** Validate all API payloads, query parameters, and CSV/import inputs at runtime with Zod or OpenAPI schemas rather than relying solely on TypeScript compile-time types and manual repository checks.
4. **Structured Audit Logging:** Emit immutable, append-only audit events (`actorId`, `projectId`, `action`, `entityId`, `timestamp`, request correlation ID) for every data export, permission grant, and participant record mutation.
5. **Official Clinical Anthropometric Tables:** Replace the simplified illustrative LMS anchor points (`src/utils/growthReferenceTables.ts`) with full WHO Child Growth Standards day/month LMS lookup tables validated against reference clinical test vectors.
6. **End-to-End & Automated Accessibility CI:** Supplement Vitest + React Testing Library unit/integration suites with Playwright multi-browser E2E flows and automated `@axe-core/playwright` WCAG AA audits on every pull request.

---

## Roadmap & Governance

- **Project Board:** [Program Impact Dashboard Roadmap](https://github.com/users/mahisreedhar/projects/4)
- **Milestones:** [Release Milestones](https://github.com/mahisreedhar/program-impact-dashboard/milestones) (`v0.1.0`, `v0.2.0`, `v0.3.0`, `v1.0.0`)
- **Implementation Plan:** [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md)
- **Architecture & ADRs:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/adr/](docs/adr/)
- **Contributing & Security:** [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) · [docs/SECURITY.md](docs/SECURITY.md)

## License

Released under the [MIT License](LICENSE).

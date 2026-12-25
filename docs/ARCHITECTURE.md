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
- **UI / App Shell (`src/components/`, `src/pages/`):**
  - React Router v7 layout (`AppShell`), `ErrorBoundary`, and page views. UI components never access `localStorage` directly.

## Data Flow

1. UI components and hooks obtain a `Repository` instance and pass the active `Principal` to every repository call.
2. `LocalStorageRepository` validates the principal's permissions first, then reads or updates the `DatasetSnapshot` in `Storage` (auto-seeding if empty, corrupted, or mismatched `schemaVersion`).
3. Cloned domain objects are returned to callers so in-memory UI mutations cannot corrupt stored state.

## Permissions Model

Per [ADR-0003](adr/0003-repository-permission-enforcement.md), authorization is enforced inside every `Repository` method:

- **Superuser (`isSuperuser: true`):** Bypasses all global and project-scoped checks, and is required for `createProject`, `deleteProject`, and `resetToSeed`.
- **Global Admin:** Holds global permissions (`manage_users`, `manage_question_bank`, `view_all_projects`) plus explicit project grants.
- **Project-Scoped Roles (`project_manager`, `data_editor`, `viewer`):** Access is strictly isolated to assigned `projectId`s; cross-project reads or mutations throw `ForbiddenError`.

## Testing Strategy

- **Seed & Determinism Tests (`src/data/seed.test.ts`):** Verify deterministic output across runs, expected entity counts, valid synthetic measurement bounds and MUAC tiers, and alias-only fields.
- **Repository & RBAC Tests (`src/repositories/localStorageRepository.test.ts`):** Verify auto-seeding, corrupted/stale JSON recovery, CRUD persistence, cascading deletes, superuser bypass, global vs. project permission boundaries, and cross-project isolation.
- **UI & Shell Tests (`src/App.test.tsx`):** Component and routing tests using Vitest + React Testing Library.

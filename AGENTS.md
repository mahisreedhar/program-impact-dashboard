# AGENTS.md — Coding Agent Rules

Project: **program-impact-dashboard** — public portfolio admin dashboard demo for a fictional organization, **Lakeside Community Program**.

## Tech Stack

- Vite, React, TypeScript (strict mode), Tailwind CSS v4, React Router
- Recharts, `lucide-react`, `react-hot-toast`
- Vitest + React Testing Library
- **No other runtime dependencies without an ADR.**

## Architecture Rules

- UI components must NEVER access `localStorage`, `sessionStorage`, or raw storage directly.
- All data access goes through a `Repository` interface.
- The only implementation is a `localStorage`-backed mock repository seeded with deterministic synthetic data.
- Every repository method takes a `principal` and enforces permissions itself (do not rely on UI-only checks).
- Analytics and growth-score calculations must be pure functions with unit tests.

## Data & Privacy Rules

- Everything is 100% fictional: no real names, places, photos, GPS coordinates, or health data.
- Participants use aliases such as `Participant 101`.
- An untracked local file `.denylist.local` lists terms that must never appear anywhere in the repo. Never print, echo, or commit its contents; only read it when the user explicitly asks for an audit.

## Phase Protocol

For every implementation phase:

1. Read `AGENTS.md` and `docs/IMPLEMENTATION_PLAN.md` first.
2. State which phase this is and restate its acceptance criteria before editing any code.
3. Create a branch including the issue number—e.g., `feat/<issue>-<short-slug>`, `fix/<issue>-<short-slug>`, `chore/<issue>-<short-slug>`, or `docs/<issue>-<short-slug>`—from an up-to-date `main`.
4. Work in small commits (one logical change each); commit tests alongside the code they cover.
5. Before finishing, run lint, typecheck, test, and build.
6. Update `docs/CHANGELOG.md` under `Unreleased`, tick the phase checkboxes and status in `docs/IMPLEMENTATION_PLAN.md`, add an ADR in `docs/adr/` for any significant decision, and update `docs/ARCHITECTURE.md` if structure changed.
7. Finish with a PR description following `docs/pull_request_template.md` (referencing the issue with `Closes #<N>` or `Part of #<N>`), the output of `git log --oneline main..HEAD`, and a "How to verify" list.
8. Whenever a phase includes UI or interactive behavior, always include a step-by-step manual browser verification checklist (exact routes to open, roles to switch to, and expected UI results) in the final output.

## Git Rules

- Use Conventional Commits (`feat`, `fix`, `docs`, `test`, `refactor`, `chore`, `ci`, `build`, `perf`) with an imperative subject under 72 characters and a body explaining _why_ when non-trivial.
- Stage files explicitly (`git add <file>`). NEVER use `git add -A` or `git add .`.
- You MAY `git push -u origin <branch>` to your active `feat/`, `fix/`, `docs/`, or `chore/` branch, but NEVER push directly to `main`, force-push, merge, rebase published branches, amend published commits, run `git config`, or use `--no-verify`.
- NEVER commit `.env` files, secrets, `.denylist.local`, or build output (`dist/`, `coverage/`).
- NEVER commit directly to `main` after the initial commit.
- `gh` CLI: may be used for issues, labels, milestones, and read-only queries, but NEVER run `gh pr merge`, `gh release`, `gh repo` edits, `gh secret`, or any `gh api` call that modifies repo settings or visibility.

## Quality Bar

- No unused dependencies, no empty folders, no dead code, no `TODO` without an issue reference.
- Every page must handle loading, empty, and error states.
- All interactive elements must have accessible labels.
- **If anything is ambiguous, ask before acting.**

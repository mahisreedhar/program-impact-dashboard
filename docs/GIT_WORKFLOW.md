# Git Workflow

This repository follows a **trunk-based development** workflow with short-lived feature branches and one pull request per implementation phase.

## Branching

- `main` is the single long-lived trunk branch and must always remain releasable.
- Never commit directly to `main` after the initial bootstrap commit.
- **Issue first:** Every branch must correspond to a tracked GitHub issue.
- Create a short-lived branch from an up-to-date `main` including the issue number:
  - `feat/<issue>-<short-slug>` (e.g., `feat/12-participants-list`)
  - `fix/<issue>-<short-slug>`
  - `docs/<issue>-<short-slug>`
  - `chore/<issue>-<short-slug>`

## Conventional Commits

All commits must follow [Conventional Commits](https://www.conventionalcommits.org/):

```text
<type>: <imperative subject under 72 chars>

[optional body explaining why the change was made]
```

Allowed types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`, `ci`, `build`, `perf`.

Examples:

- `feat: add repository interface and mock storage`
- `test: add permission enforcement tests for viewer role`
- `docs: update changelog for phase 2`
- `fix: handle empty assessment list in growth score calculation`

## Pull Requests & Merging

- **One PR per phase** (matching `docs/IMPLEMENTATION_PLAN.md`), or per tracked issue.
- Use `docs/pull_request_template.md` for every PR description and include `Closes #<issue>` (or `Part of #<issue>`) in the Summary so PRs automatically link and close their issues.
- **Squash-merge only** into `main` so trunk history stays linear and clean.
- Delete short-lived branches after merging.

## Releases, Milestones & Tagging

- Follow [Semantic Versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`).
- **Milestones map directly to releases:**
  - `v0.1.0` — Phases 1–3 (Tooling/CI, Data layer, Role switcher & permissions)
  - `v0.2.0` — Phases 4–5 (Project selector & overview, Growth-score engine & analytics)
  - `v0.3.0` — Phases 6–7 (Participants list/detail, Survey builder & group sessions)
  - `v1.0.0` — Phases 8–9 (Polish/docs/deploy, Final audit & public release)
- Maintain `docs/CHANGELOG.md` under `[Unreleased]` during phase work.
- When all issues in a milestone are closed, move `[Unreleased]` entries into a versioned heading, tag `vX.Y.Z` on `main`, and generate GitHub Releases from the changelog section.

## Review Checklist

Before merging a PR, verify:

- [ ] Only files relevant to the phase/fix are changed (explicit `git add`, no `git add -A`)
- [ ] `lint`, `typecheck`, `test`, and `build` all pass
- [ ] Tests are committed alongside the code they cover
- [ ] `docs/CHANGELOG.md` (`[Unreleased]`) and `docs/IMPLEMENTATION_PLAN.md` are updated
- [ ] New dependencies or architectural changes have an ADR in `docs/adr/`
- [ ] No real data, secrets, `.env` files, or build artifacts are included

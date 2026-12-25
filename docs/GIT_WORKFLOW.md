# Git Workflow

This repository follows a **trunk-based development** workflow with short-lived feature branches and one pull request per implementation phase.

## Branching

- `main` is the single long-lived trunk branch and must always remain releasable.
- Never commit directly to `main` after the initial bootstrap commit.
- Create a short-lived branch from an up-to-date `main` for each phase or fix:
  - `feat/<phase-slug>` (e.g., `feat/tooling-ci-hooks`, `feat/data-layer`)
  - `fix/<short-description>`
  - `docs/<short-description>`
  - `chore/<short-description>`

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

- **One PR per phase** (matching `docs/IMPLEMENTATION_PLAN.md`).
- Use `docs/pull_request_template.md` for every PR description.
- **Squash-merge only** into `main` so trunk history stays linear and clean.
- Delete short-lived branches after merging.

## Releases & Tagging

- Follow [Semantic Versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`).
- Maintain `docs/CHANGELOG.md` under `[Unreleased]` during phase work.
- When cutting a release, move `[Unreleased]` entries into a versioned heading, tag `vX.Y.Z` on `main`, and generate GitHub Releases from the changelog section.

## Review Checklist

Before merging a PR, verify:
- [ ] Only files relevant to the phase/fix are changed (explicit `git add`, no `git add -A`)
- [ ] `lint`, `typecheck`, `test`, and `build` all pass
- [ ] Tests are committed alongside the code they cover
- [ ] `docs/CHANGELOG.md` (`[Unreleased]`) and `docs/IMPLEMENTATION_PLAN.md` are updated
- [ ] New dependencies or architectural changes have an ADR in `docs/adr/`
- [ ] No real data, secrets, `.env` files, or build artifacts are included

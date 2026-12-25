# Contributing

Thank you for your interest in **program-impact-dashboard**.

## Getting Started

1. Read [AGENTS.md](../AGENTS.md) and [docs/IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).
2. Review [docs/GIT_WORKFLOW.md](GIT_WORKFLOW.md) for branching, commit, and PR conventions.
3. Review [docs/SANITIZATION.md](SANITIZATION.md) to ensure all contributions remain 100% fictional and free of real data.

## Development Rules

- **Issue first:** Every change starts with an open GitHub issue. Pick an existing phase/task issue or open one using the structured issue templates.
- **Branch naming:** Include the issue number in your branch name (e.g., `feat/12-participants-list`, `fix/18-empty-state`, `docs/20-readme`).
- **PRs close issues:** Reference the issue in the PR Summary with `Closes #<issue>` (or `Part of #<issue>` for incremental PRs).
- **Milestones & releases:** Work is organized into milestones tied to SemVer releases (`v0.1.0` for Phases 1–3, `v0.2.0` for Phases 4–5, `v0.3.0` for Phases 6–7, `v1.0.0` for Phases 8–9).
- Keep changes scoped to the active phase or issue.
- Write unit or component tests for all new logic and UI states (loading, empty, error).
- Do not add runtime dependencies without first recording an ADR in `docs/adr/`.
- Ensure `lint`, `typecheck`, `test`, and `build` pass before opening a pull request.

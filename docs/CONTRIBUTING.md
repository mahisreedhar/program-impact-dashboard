# Contributing

Thank you for your interest in **program-impact-dashboard**.

## Getting Started

1. Read [AGENTS.md](../AGENTS.md) and [docs/IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).
2. Review [docs/GIT_WORKFLOW.md](GIT_WORKFLOW.md) for branching, commit, and PR conventions.
3. Review [docs/SANITIZATION.md](SANITIZATION.md) to ensure all contributions remain 100% fictional and free of real data.

## Development Rules

- Keep changes scoped to the active phase or issue.
- Write unit or component tests for all new logic and UI states (loading, empty, error).
- Do not add runtime dependencies without first recording an ADR in `docs/adr/`.
- Ensure `lint`, `typecheck`, `test`, and `build` pass before opening a pull request.

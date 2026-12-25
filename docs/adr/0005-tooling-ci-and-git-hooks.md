# ADR-0005: Tooling, CI, and Git Hooks

## Status

Accepted

## Context

To keep code quality, formatting, type safety, commit hygiene, and security consistent across all implementation phases, the repository needs automated local and CI guardrails before feature work begins.

## Decision

- **Build & Styling:** Vite with React, TypeScript (`strict: true` plus `noUnusedLocals`, `noUnusedParameters`, `noUncheckedIndexedAccess`), and Tailwind CSS v4 (`@tailwindcss/vite`).
- **Routing, Charts, Icons & Notifications:** `react-router` v7, `recharts`, `lucide-react`, and `react-hot-toast`, matching the approved stack in `AGENTS.md`.
- **Testing:** Vitest with `jsdom` and `@testing-library/react` / `@testing-library/jest-dom`.
- **Linting & Formatting:** ESLint flat config (`typescript-eslint`, `react-hooks`, `react-refresh`, `eslint-config-prettier`) covering `.ts` and `.tsx`, paired with Prettier.
- **Git Hooks:** Husky running `lint-staged` and `gitleaks` (when available) on `pre-commit`, and `commitlint` (`@commitlint/config-conventional`) on `commit-msg`.
- **CI & Dependency Updates:** GitHub Actions running `npm ci`, `npm run check` (`lint`, `typecheck`, `test`, `build`), and `npm audit --audit-level=high`, plus weekly grouped Dependabot updates.

## Consequences

- **Positive:** Every commit and pull request is automatically checked for formatting, lint rules, strict types, tests, production build, commit message format, and high-severity vulnerabilities.
- **Negative:** Slightly longer local commit times due to `lint-staged` and `commitlint`; contributors without `gitleaks` installed locally see a warning and rely on CI/manual audits.

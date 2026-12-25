# ADR-0003: Permission Enforcement in the Repository Layer as Well as the UI

## Status
Accepted

## Context
The dashboard demonstrates role-based access control (RBAC) via a client-side role switcher. If permissions were only checked in UI components (e.g., hiding buttons), unauthorized operations could still be invoked programmatically or overlooked during refactoring.

## Decision
Every `Repository` method will accept a `principal` parameter and enforce authorization rules directly inside the repository layer, throwing a typed permission error on unauthorized access. The UI will also adapt controls based on the active principal for good UX.

## Consequences
- **Positive:** Defense-in-depth; authorization rules are centralized, unit-testable at the data layer, and mirror real-world backend security boundaries.
- **Negative:** Slightly more verbose repository method signatures because `principal` must be passed to every call.

# ADR-0003: Permission Enforcement in the Repository Layer as Well as the UI

## Status

Accepted

## Context

The dashboard demonstrates role-based access control (RBAC) via a client-side role switcher. If permissions were only checked in UI components (e.g., hiding buttons), unauthorized operations could still be invoked programmatically or overlooked during refactoring.

## Decision

Every `Repository` method will accept a `principal` parameter and enforce authorization rules directly inside the repository layer, throwing a typed permission error on unauthorized access.

To keep UI controls and data-layer enforcement aligned without duplicating rules, the UI auth layer (`AuthContext`, `usePermissions`, `ProtectedRoute`, and `PermissionGuard` in `src/auth/`) delegates to the same pure domain helpers in `src/domain/permissions.ts` (`hasGlobalPermission`, `hasProjectPermission`) used by `LocalStorageRepository`.

## Consequences

- **Positive:** Defense-in-depth with a single source of truth; authorization rules are centralized, unit-testable at both the data and UI layers, and mirror real-world backend security boundaries.
- **Negative:** Slightly more verbose repository method signatures because `principal` must be passed to every call.

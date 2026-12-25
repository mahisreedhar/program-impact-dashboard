# ADR-0006: Versioned localStorage Snapshot, Mulberry32 PRNG, and Typed Repository Errors

## Status

Accepted

## Context

Phase 2 introduces the client-side data layer (`src/domain/`, `src/data/`, `src/repositories/`) for the **Lakeside Community Program** demo. Three design choices affect reliability, testability, and future schema evolution:

1. Browser `localStorage` may be empty, contain stale data from an earlier schema, or be manually corrupted.
2. Synthetic seed data must be 100% reproducible across test runs and browser resets without adding external PRNG libraries.
3. Callers (UI components and tests) need predictable, typed error handling and async method signatures so `LocalStorageRepository` remains swappable with a remote API implementation (per [ADR-0002](0002-client-side-mock-repository.md)).

## Decision

1. **Versioned `localStorage` key and snapshot schema:** `LocalStorageRepository` stores a single `DatasetSnapshot` JSON payload under `lcp_impact_dashboard_v1` with `schemaVersion = 1`. When storage is empty, unparseable, or has a mismatched `schemaVersion`, the repository automatically regenerates and persists a fresh seed snapshot. Returned objects are deep-cloned via `structuredClone` to prevent caller mutations from bypassing repository writes.
2. **Mulberry32 deterministic PRNG:** `src/data/prng.ts` implements a zero-dependency Mulberry32 seeded PRNG (`createPrng(seed)`). `Math.random()` is never used in seed generation.
3. **Async `Repository` interface with typed `RepositoryError` hierarchy:** All `Repository` methods return `Promise<...>` and throw `ForbiddenError`, `NotFoundError`, or `ValidationError` (extending `RepositoryError` with a machine-readable `code`) rather than returning `null` or raw strings.

## Consequences

- **Positive:** Corrupted or outdated browser state self-heals cleanly; seed generation is 100% deterministic in unit tests and demo resets; UI code can handle permission/not-found errors uniformly and swap to an HTTP repository later without changing call sites.
- **Negative:** Changing `schemaVersion` in future releases will reset local demo edits in browser `localStorage` unless a migration step is added.

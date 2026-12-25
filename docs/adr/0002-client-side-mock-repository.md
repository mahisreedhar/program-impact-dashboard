# ADR-0002: Client-Side Mock Repository Instead of a Backend

## Status

Accepted

## Context

This repository is a public portfolio demo for a fictional organization (**Lakeside Community Program**). It must run reliably as a static frontend without requiring database hosting, API servers, authentication infrastructure, or user accounts.

## Decision

All data persistence will be handled client-side through a `Repository` interface backed by a `localStorage` mock implementation seeded with deterministic synthetic data. UI components will interact exclusively with the `Repository` interface and never access `localStorage` directly.

## Consequences

- **Positive:** Zero-cost static deployment, instant offline-capable demo, deterministic initial state, and clean separation so a real HTTP/REST or GraphQL repository could be swapped in later without rewriting UI components.
- **Negative:** Data is scoped to the user's browser `localStorage` and cannot be shared across devices; multi-user concurrency is simulated rather than real.

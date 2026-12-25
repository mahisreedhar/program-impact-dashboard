# ADR-0001: Record Architecture Decisions

## Status

Accepted

## Context

As the **program-impact-dashboard** evolves across multiple implementation phases, significant technical and architectural choices will be made. Without a lightweight, versioned record, future contributors and coding agents lack context on _why_ constraints exist.

## Decision

We will record significant architectural decisions as Architecture Decision Records (ADRs) in `docs/adr/` using the template in `0000-template.md` (`Status`, `Context`, `Decision`, `Consequences`). Adding any new runtime dependency or changing core architectural boundaries requires a new ADR.

## Consequences

- **Positive:** Decisions are traceable, reviewable in pull requests, and discoverable by both humans and coding agents.
- **Negative:** Small overhead when introducing new dependencies or structural changes.

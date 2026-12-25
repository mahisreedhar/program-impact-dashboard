# ADR-0004: Illustrative Growth-Reference Data with a Visible Disclaimer

## Status

Accepted

## Context

The analytics and growth-score views compare participant progress against reference benchmarks. Using real clinical, educational, or proprietary norms could create legal, privacy, or misrepresentation risks in a public portfolio demo.

## Decision

Growth-reference curves and benchmark ranges will be purely illustrative synthetic data created for **Lakeside Community Program**. Every view displaying growth-reference metrics or charts must render a clear, visible disclaimer stating that the reference data is illustrative and fictional.

## Consequences

- **Positive:** Eliminates any risk of misinterpreting synthetic demo charts as validated clinical or program norms, and keeps the repository 100% free of third-party proprietary datasets.
- **Negative:** Requires reserving screen space for a concise disclaimer banner or caption on analytics views.

## Implementation Notes (Phase 5)

- `src/utils/growthReferenceTables.ts` defines linear-interpolated synthetic LMS anchor tables for 0–60 months (HAZ/WAZ) and 45–120 cm (WHZ), calibrated to the fictional seeded dataset and clearly marked as non-clinical demo data.
- `src/utils/growthScore.ts` applies the Box-Cox formula `((X / M)^L - 1) / (L * S)` with a `ln(X / M) / S` fallback when `|L| <= 1e-6`, clamps z-scores to `[-6, +6]`, and applies MUAC cutoffs (`< 11.5` cm SAM, `11.5–12.4` cm MAM).
- `/analytics` renders the visible disclaimer banner: `"Illustrative demo, simplified reference data, not for clinical use."`

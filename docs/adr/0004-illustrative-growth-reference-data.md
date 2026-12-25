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

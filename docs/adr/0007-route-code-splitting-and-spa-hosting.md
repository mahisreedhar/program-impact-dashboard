# ADR-0007: Route-Level Code Splitting and Static SPA Fallback Hosting

## Status

Accepted

## Context

Phase 8 prepares the **Lakeside Community Program** Impact Dashboard for public portfolio deployment as a static single-page application (SPA):

1. Combining React 19, React Router v7, Recharts, `lucide-react`, and all 8 feature views into a single initial JavaScript bundle produced an ~860 kB minified bundle, triggering Vite's 500 kB chunk-size warning and forcing initial visitors (or unauthorized roles) to download chart and survey-builder code up front.
2. React Router uses client-side HTML5 history (`BrowserRouter`) with deep links such as `/participants/part-101`, `/surveys/builder`, and `/analytics`. Static hosts return HTTP `404` on direct navigation or browser reload unless configured to rewrite non-asset paths to `/index.html`.

## Decision

1. **Route-level code splitting via `React.lazy` and `Suspense`:** Heavy route views (`OverviewPage`, `ProjectsPage`, `AnalyticsPage`, `ParticipantsPage`, `ParticipantDetailPage`, `GroupSessionsPage`, `SurveysPage`, and `RolesPermissionsPage`) are dynamically imported in `src/App.tsx` behind per-route `<Suspense>` boundaries inside `AppShell`. `ProtectedRoute` wraps `<Suspense>` so unauthorized roles render `NotAuthorizedPage` immediately without fetching restricted route chunks, and Rollup naturally isolates shared Recharts modules (~395 kB) from the core app shell (~331 kB) without raising `chunkSizeWarningLimit`.
2. **Host-agnostic static SPA rewrite configs:** Ship both `vercel.json` (`rewrites` from `/(.*)` to `/index.html`) and `public/_redirects` (`/* /index.html 200`, copied into `dist/_redirects` by Vite) so deployments on Vercel, Netlify, or Cloudflare Pages serve deep links and browser reloads cleanly with zero runtime server code.

## Consequences

- **Positive:** Production builds pass with zero chunk-size warnings; initial shell load stays lightweight; `AppShell` navigation remains mounted across lazy transitions; deep links reload reliably across major static hosting providers.
- **Negative:** First navigation to an unvisited route incurs a brief network fetch rendered via the accessible `Loading page…` `Suspense` status fallback.

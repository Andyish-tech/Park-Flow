# Testing evidence

The frontend workflow runs these local checks before the production build:

- `npm run test` checks parking bay integrity, vehicle plate validation, and supported login identifiers.
- `npm run build` creates the Vite production bundle.
- `git diff --check` checks patch whitespace.

The page flow was also reviewed in the local browser after the component extraction: login, dashboard, vehicle entry, parking slots, active sessions, reports, and settings loaded. The Reports page continued to show 50 matching records for the default date range.

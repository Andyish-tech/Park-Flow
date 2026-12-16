# ParkFlow

ParkFlow is a React and Vite parking operations prototype. It includes demo login, dashboard and slot map, vehicle entry, active sessions, reports, settings, and help screens.

## Run locally

```sh
npm ci
npm run dev
```

Use any valid email address and the demo password `ParkFlow24`. The demo role can be changed from the login form or the profile menu.

## Project structure

- `src/components/` contains shared controls, layout, dashboard, vehicle, session, and reporting components.
- `src/pages/` contains one module for each application screen.
- `src/context/` and `src/hooks/` provide authentication and parking state.
- `src/data/` holds the prototype's sample users, vehicles, bays, and sessions.
- `src/routes/` selects the current screen.
- `src/styles/` contains the ordered design system stylesheets.
- `public/assets/` contains the SVG interface icons and parking illustrations.
- `docs/` contains the Figma compliance and validation notes.

## Commands

```sh
npm run dev
npm run test
npm run build
npm run preview
```

All demo state is kept in memory and resets when the page reloads.

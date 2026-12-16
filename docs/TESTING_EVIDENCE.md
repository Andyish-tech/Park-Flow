# Verification evidence

Verification performed on 2026-12-16:

- `frontend`: `npm ci`, `npm test` (4 passing), and `npm run build` completed successfully after the move into the workspace.
- `backend`: `npm ci`, `npm run db:validate`, `npm run db:generate`, `npm run lint`, and `npm test` completed successfully. The API tests cover connected/degraded health payloads, secret-safe output, Helmet's removal of `X-Powered-By`, and JSON 404 behavior (3 passing).
- Live API process: `npm start` listened on port 5000. `GET /api/v1/health` returned HTTP 503 with a safe `database: disconnected` status, and an unknown API route returned JSON HTTP 404. This environment used placeholder database credentials, so this is not evidence of a successful MySQL connection.
- Prisma generated the initial MySQL SQL migration from the schema without requiring a live database. The schema validation and generated client checks do not apply that migration.

## Remaining local setup

Install or start MySQL 8, create the `parkflow` database and a local account with access to it, then copy `backend/.env.example` to `backend/.env` and replace the sample `DATABASE_URL` user/password with that local account's URL. Set a private random `JWT_SECRET` of at least 32 characters. Then run `npm run db:migrate` from `backend/` and repeat the health check; it should return HTTP 200 only after the real database probe succeeds. Database connection and migration application cannot be represented as completed before those credentials and the server are available.

The backend dependency audit reports two moderate advisories through `swagger-jsdoc`'s transitive `glob` dependency. `npm audit --omit=dev` found no high or critical production advisories; the affected package is retained because Swagger generation is a required Task A1 dependency.

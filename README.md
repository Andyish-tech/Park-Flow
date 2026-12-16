# ParkFlow Monorepo

ParkFlow is a parking management platform with an existing React/Vite attendant frontend and a new Express + Prisma backend foundation. The frontend’s approved screens, mock interactions, and supplied SVG assets are preserved in `frontend/` while backend capabilities are prepared for later assessment tasks.

## Technology

- Frontend: React, Vite, JavaScript, CSS
- Backend: Node.js, Express 5, JavaScript ES modules
- Persistence: MySQL 8 with Prisma ORM
- API: REST under `/api/v1`, with OpenAPI UI at `/api/docs`

## Repository layout

- `frontend/` contains the existing application, static assets, and its independent dependencies.
- `backend/` contains the API foundation, Prisma schema, tests, and private vehicle upload directory.
- `docs/` contains database, API, and verification notes.
- `postman/` contains a starter health-check collection.

## Prerequisites

- Node.js 20 LTS or newer and npm
- MySQL 8 for database-backed health checks and migrations
- Git

## Install

From the repository root:

```sh
npm install --prefix frontend
npm install --prefix backend
```

If your npm installation blocks package lifecycle scripts, approve Prisma's supported install scripts and generate the client:

```sh
cd backend
npm install-scripts approve @prisma/client prisma @prisma/engines
npm run db:generate
```

The Prisma client is generated locally and is not committed.

## Configure MySQL and environment

Create a database named `parkflow` in MySQL 8, then copy `backend/.env.example` to `backend/.env` and set a real local database account and a private random JWT secret (at least 32 characters). Never commit `.env` files. The default database URL shape is `mysql://USER:PASSWORD@localhost:3306/parkflow`.

Copy `frontend/.env.example` to `frontend/.env.local` if you need to override the API base URL. Only public `VITE_` values belong in the frontend; keep database credentials and JWT secrets in the backend.

Initialize the current schema when MySQL is running:

```sh
cd backend
npm run db:migrate
npm run db:seed
```

Task A1 intentionally defines no sample records, so the seed command reports that no seed data is defined. Use `npm run db:studio` to inspect a configured database.

## Development

Run commands from the repository root:

```sh
npm run dev:frontend
npm run dev:backend
npm run build:frontend
npm run test:frontend
npm run test:backend
npm run lint:backend
```

Equivalent `npm --prefix frontend ...` and `npm --prefix backend ...` commands keep dependencies separate. Database helpers are `npm run db:generate`, `npm run db:migrate`, `npm run db:seed`, and `npm run db:studio`.

The backend validates its environment at startup and listens on port 5000 by default. Health check: `GET http://localhost:5000/api/v1/health`. It returns HTTP 200 only when both the API and MySQL are reachable; a running API with an unavailable database returns HTTP 503 with a safe degraded status. OpenAPI docs: `http://localhost:5000/api/docs`.

## Scope

This foundation does not implement authentication, authorization, vehicle registration, parking operations, checkout, payments, reports, or audit logging. Existing frontend demo behavior remains independent until each corresponding API is implemented and verified.

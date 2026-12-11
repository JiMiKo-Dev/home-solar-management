# Home Solar Management

Research monorepo for a mobile-first survey workflow, mock electricity-bill extraction, and reviewed/confirmed survey data.

## Repository layout

```text
apps/
  web/          Next.js PWA frontend
  api/          NestJS REST API
  ocr-worker/   FastAPI extraction worker
packages/
  contracts/    Shared API contract placeholders
  validation/   Shared Zod schemas
  config/       Shared configuration
infra/
  compose.yaml  PostgreSQL and private MinIO storage
```

MinIO Community Edition is built from its pinned source release because the project no longer publishes maintained community container images.

## Requirements

- Node.js 22+
- npm 10+
- Docker Desktop with Docker Compose

Python 3.12+ is optional when running the OCR worker through Docker.

## First run

1. Copy `.env.example` to `.env` and change the local secrets.
2. Run `npm ci`.
3. Start PostgreSQL, MinIO, and the OCR worker with `npm run infra:up`.
4. Start the web and API applications with `npm run dev`.

If Python 3.12+ is installed on the host, the worker can alternatively be started with `npm run dev:ocr`.

PostgreSQL is exposed on host port `15432` by default to avoid colliding with an existing local PostgreSQL installation.

Phase 2 adds PostgreSQL migrations, seeded mock accounts, JWT authentication with rotating refresh sessions, role-based access control, user management, audit logs, structured errors, Swagger, and generated OpenAPI contracts.

## Database and mock users

```powershell
npm run db:migrate
npm run db:seed
```

The mock credentials are configured in `.env`. The template contains one account for each role: `survey`, `admin`, and `superadmin`.

## API

- Health: `http://localhost:3001/api/health`
- Swagger: `http://localhost:3001/api/docs`
- Authentication: `/api/auth/login`, `/refresh`, `/logout`, `/me`, `/change-password`
- User management: `/api/users`
- Audit log: `/api/audit-logs`

Regenerate TypeScript API contracts with `npm run contracts:generate`.

## Quality checks

```powershell
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
npm run test:integration
npm run test:ocr
```

Only mock or anonymized data may be used in this repository.

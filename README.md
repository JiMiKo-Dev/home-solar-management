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

The Phase 1 scaffold exposes health endpoints only. Authentication, users, surveys, uploads, and extraction jobs are implemented in later phases.

## Quality checks

```powershell
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
npm run test:ocr
```

Only mock or anonymized data may be used in this repository.

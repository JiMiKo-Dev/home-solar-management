# Phase 2 backend foundation

## Delivered capabilities

- Prisma 7 with PostgreSQL driver adapter and an initial migration
- Mock seed accounts for `survey`, `admin`, and `superadmin`
- Argon2id password hashing
- Short-lived access tokens and rotating refresh-token sessions
- API-enforced RBAC
- User list, create, update, status, role, and password-reset endpoints
- Protection against self-deactivation and removing the final active superadmin
- Session revocation after password, role, or inactive-status changes
- Structured error codes with request IDs
- Audit logs for authentication and user administration
- Generated OpenAPI TypeScript contracts

## Permission summary

- `survey` can use authenticated survey features but cannot access User Management.
- `admin` can list and manage `survey` accounts only.
- `superadmin` can manage every role and is the only role allowed to change roles.
- Public registration and hard deletion are intentionally unavailable.

## Local verification

1. Start PostgreSQL with `docker compose --env-file .env -f infra/compose.yaml up -d --wait postgres`.
2. Run `npm run db:migrate` and `npm run db:seed`.
3. Run `npm run test:integration`.
4. Run `npm run contracts:generate` after changing API DTOs or routes.

The integration test uses mock users, verifies role boundaries and inactive-account enforcement, then removes its temporary user.

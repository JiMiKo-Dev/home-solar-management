# Phase 0 scope

## Product scope

- Project: `home-solar-management`
- Local runtime: Docker Desktop
- Research data: mock data only
- No public registration
- Roles: `survey`, `admin`, `superadmin`
- First vertical slice: create survey, save draft, upload a mock bill, mock extraction, review fields, and save confirmed values

## Role summary

- `survey`: manages assigned/owned surveys and reviews extraction results.
- `admin`: can view surveys across the team and manage `survey` users.
- `superadmin`: can manage every user and assign roles.

At least one active `superadmin` must remain. Authorization must be enforced by the API, not only by the UI.

## MVP user capabilities

- Sign in and sign out
- View/update own profile and change password
- User management page with search and role/status filters
- Create/update/deactivate users according to the role matrix
- Audit user creation, role changes, status changes, and confirmed extraction edits

## Vertical-slice acceptance summary

- Authenticated users can complete the survey flow according to role permissions.
- Supported mock attachments are JPEG, PNG, HEIC, and PDF, maximum 10 MB each and 3 files per survey.
- Files are stored in a private MinIO bucket.
- Mock extraction returns field-level values and confidence.
- Confirmed values are never overwritten by later extraction runs.
- Role and status changes are audited.
- Typecheck, lint, tests, and production builds pass.

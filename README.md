# IQA Hybrid CBT — implementation starter

INTELLIGENCE QUOTIENT ACADEMY (IQA) Hybrid Offline/Online Computer-Based Testing platform.

## What this starter implements
- Monorepo structure for a Next.js web client and NestJS API.
- PostgreSQL/Prisma data model for students, guardians, classes, subjects, questions, exams, attempts, answers, results and a transactional sync outbox.
- Local-first examination design: an on-premises API/database is authoritative for on-campus attempts.
- API starter endpoints for health, exams, attempts and result retrieval.
- Docker Compose for local PostgreSQL, Redis and API/web development dependencies.
- Architecture and deployment guidance for a 500-candidate target.

This is a **development foundation**, not a production-certified examination system. Authentication, question authoring, marking rules, email provider integration, cloud sync worker, monitoring, backups, load testing and security review must be completed and tested before live examinations.

## Architecture decisions
1. On-campus candidates always use the local server, even when internet is available.
2. Cloud is the central administration/reporting plane and supports authorised remote access.
3. Exam definitions are authored centrally and replicated down to the local server before an exam is opened.
4. Local attempts are written only to the local database during a campus exam. The local server commits each answer/submission and an outbox event in one database transaction.
5. Cloud stores a synchronised copy of local attempts/results. It does not overwrite an existing submitted attempt.
6. Email is sent by the cloud worker after a result has synchronised. The local server records the email request and retries sync; the cloud email queue retries provider failures.
7. IDs are UUIDs generated at the originating server. Events carry `origin_server_id`, `event_id`, entity ID and version. Sync handlers must be idempotent.
8. The system must not use browser storage as the authoritative answer store. Browser-side drafts may improve resilience, but server acknowledgement is required.

## Repository layout
- `apps/api`: NestJS API starter.
- `apps/web`: Next.js student/admin UI starter.
- `packages/database`: Prisma schema and database client.
- `infra`: local Docker Compose and Nginx example.
- `docs`: architecture, sync protocol, security and capacity planning.

## Requirements
- Node.js 20+
- pnpm 9+
- Docker Engine + Docker Compose

## Start infrastructure
```bash
cp .env.example .env
docker compose -f infra/docker-compose.local.yml up -d postgres redis
```

## Install and generate Prisma client
```bash
pnpm install
pnpm db:generate
pnpm db:migrate
```

## Run apps
```bash
pnpm dev
```
- API: http://localhost:4000/api/v1
- Web: http://localhost:3000

The API starter currently exposes:
- `GET /api/v1/health`
- `GET /api/v1/exams`
- `POST /api/v1/exams/:examId/attempts`
- `PUT /api/v1/attempts/:attemptId/answers/:questionId`
- `POST /api/v1/attempts/:attemptId/submit`
- `GET /api/v1/results/:attemptId`

These routes are scaffolding and must be protected by real authentication/authorisation before deployment.

## Local and cloud deployment
Deploy the same API image and schema to separate local and cloud environments, with different environment files and server IDs. Do not expose the local database to the public internet. Only the local sync agent should establish an outbound TLS connection to the cloud sync API.

Recommended campus URL: `http://cbt.iqa.lan` (or an internal DNS name chosen by IQA).
Recommended cloud URL: a school-owned HTTPS domain.

## Database migrations
The Prisma schema is the source of truth. Create migrations with:
```bash
pnpm --filter @iqa/database prisma migrate dev --name init
```
For production:
```bash
pnpm --filter @iqa/database prisma migrate deploy
```

## Before production
See `docs/PRODUCTION-CHECKLIST.md`. Do not conduct a high-stakes examination until load, failover, restore, sync-replay and security tests have passed.


## Stage 2: authentication and school records

The API now includes JWT login (`POST /api/v1/auth/login`) using Argon2id password verification, role guards, and protected school-record endpoints for classes, subjects, students, and academic sessions. The initial administrator is created through the database seed script.

### Setup the initial administrator

1. Copy `.env.example` to `.env` and set `DATABASE_URL`, a unique `JWT_SECRET` (32+ random characters), `INITIAL_ADMIN_USERNAME`, and a strong `INITIAL_ADMIN_PASSWORD` (12+ characters).
2. Install dependencies with `pnpm install`.
3. Generate Prisma client and apply the schema: `pnpm db:generate` then `pnpm db:migrate`.
4. Run the seed from the database package after installing `tsx` and `argon2` (for example `pnpm --filter @iqa/database seed`).
5. Start the API and sign in to obtain a bearer token. Send it as `Authorization: Bearer <accessToken>` to `/api/v1/school/*`.

### School-record endpoints

- `GET/POST /api/v1/school/classes`
- `GET/POST /api/v1/school/subjects`
- `GET/POST /api/v1/school/students`
- `GET/POST /api/v1/school/sessions`

These endpoints are restricted to `SUPER_ADMIN`, `SCHOOL_ADMIN`, and `EXAM_OFFICER`. The starter exam and attempt endpoints have not yet been fully migrated behind authentication. Do not expose this package to a live school network or use it for real examinations until the remaining endpoints, validation, audit logging, student provisioning, and security review are completed.

## Stage 3 – Question Bank & Bulk Import

See `docs/QUESTION-IMPORT-GUIDE.md` for the spreadsheet and Word layouts, supported API workflow, validation and limitations. The admin import page is available at `/admin/question-bank` after signing in. Set `NEXT_PUBLIC_API_URL` for the web app and store the access token as `iqa_access_token` after authentication. Apply the new Prisma migration before using the `topic` field.

## Stage 4 — Examination Engine
See `docs/STAGE-4-EXAMINATION-ENGINE.md` for the exam creation API, student workflow, configuration and pre-live limitations. The student portal is at `/student`; examination creation and publication are available through the protected API endpoints documented there.

## Stage 5 – Results and Reporting

Stage 5 adds automatic result retrieval from completed attempts, student result history, PDF result slips, administrator result management and release/withhold controls, class and subject performance reports, and email delivery to student/guardian addresses. See `docs/STAGE-5-RESULTS-REPORTING.md` for API routes, SMTP configuration and known limitations. The administrator results page is `/admin/results`; the student results page is `/student/results`.

## Stage 6 — Hybrid synchronisation

See `docs/STAGE-6-HYBRID-SYNC.md` for configuration, migration, event flow, verification, and the explicit scope boundary of this transport foundation.

### Stage 6 — two-way hybrid synchronisation

The Stage 6 follow-up adds cloud-to-local examination distribution. Configure `SYNC_ROLE=cloud` on the cloud API and `SYNC_ROLE=local` on each campus API. Local servers require `CLOUD_SYNC_BASE_URL`, the shared `CLOUD_SYNC_SECRET`, a unique `SERVER_ID`, and `SYNC_SERVICE_USER_ID` pointing to an existing local administrator/service user. Apply migrations and generate Prisma Client before starting either API. See `docs/STAGE-6-TWO-WAY-DISTRIBUTION.md`.

### Stage 6.3 – Cloud results reconciliation
See `docs/STAGE-6-RESULTS-RECONCILIATION.md` for the cloud inbox processor, supported attempt events, administrator operations, prerequisites and production limitations. Cloud must already contain matching exam and student UUIDs before local attempts can reconcile.


## Stage 6.4 – Synchronisation dashboard
Administrators can monitor hybrid sync queues and investigate failed events at `/admin/synchronisation`. See `docs/STAGE-6-SYNCHRONISATION-DASHBOARD.md` for actions, API routes and deployment checks.

## Stage 7 — Deployment, Security & Performance Testing

Stage 7 adds production Dockerfiles and a private-network Compose topology, Nginx TLS/rate-limit configuration, stricter API startup/CORS/validation defaults, database-aware readiness, PostgreSQL backup/restore-test scripts, and a k6 candidate login/exam-list scenario. Read `docs/STAGE-7-DEPLOYMENT-SECURITY-TESTING.md` before attempting deployment. This stage is a deployment foundation, not production certification: build, migration, security, offline recovery and realistic 200/500-candidate tests must pass on IQA's actual equipment before live examinations.

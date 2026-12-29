# Stage 7 changelog

## Added
- Production Dockerfiles for the NestJS API and Next.js web application.
- Production Compose topology with private PostgreSQL/Redis services and Nginx as the only published entry point.
- Nginx TLS, baseline security headers and request-rate limits for login/general API routes.
- API production configuration checks, exact CORS allow-list, stricter DTO validation, baseline security headers and graceful shutdown hooks.
- Database-aware readiness endpoint (HTTP 503 when PostgreSQL is unavailable).
- PostgreSQL custom-format backup and guarded restore-test scripts with SHA-256 verification and retention cleanup.
- k6 candidate login/exam-list load scenario ramping to 500 virtual users.
- Deployment, security, backup/restore, offline recovery, load-test and release acceptance documentation.

## Not certified / outstanding
- No dependency installation, Prisma migration, Docker image build, API/web compilation, live integration test, penetration test or k6 run was performed while creating this source package.
- A pnpm lockfile and reproducible pinned image builds must be generated and committed before production.
- Existing application route-level security and functional gaps remain; see `PRODUCTION-CHECKLIST.md`.
- Load script currently covers login and exam-list reads, not question delivery, answer autosave or submission traffic.
- Production certificate provisioning, DNS, firewall rules, monitoring, backup encryption/off-host storage and hardware validation are deployment tasks.

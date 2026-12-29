# Stage 7 — Deployment, Security & Performance Testing

## Purpose and production gate

Stage 7 adds a repeatable deployment topology, safer API defaults, database backup/restore scripts and a candidate-load test. It does **not** certify this application for high-stakes examinations. The inherited application still has known functional/security gaps (see `PRODUCTION-CHECKLIST.md`), and this package has not been dependency-installed, compiled, penetration-tested or load-tested in IQA's environment.

Do not use real candidate data or conduct a live/high-stakes examination until every release gate below has evidence and an authorised school sign-off.

## 7.1 Deployment topology

The production Compose file runs PostgreSQL, Redis, API, web and Nginx on a private Docker network. Only Nginx publishes ports 80/443. PostgreSQL and Redis have no host-published ports. Use separate deployments and credentials for the campus server and cloud server; never point both at the same database.

### Host prerequisites

- Supported 64-bit Ubuntu Server LTS, fully patched.
- Docker Engine and Docker Compose plugin from the official Docker repository.
- Static LAN IP and internal DNS record for `cbt.iqa.lan` (or IQA's chosen name).
- Cloud deployment on a school-owned HTTPS hostname with a trusted certificate.
- UPS, adequate cooling, mirrored enterprise storage and monitored network links.
- Wired candidate network; verify switch uplinks, VLANs and Wi-Fi capacity before the pilot.

### Prepare environment

1. Copy `.env.example` to `.env.production` and fill every required value using a password manager/secret manager.
2. Set `NODE_ENV=production`, a unique `SERVER_ID`, `SYNC_ROLE=local` on the campus host or `SYNC_ROLE=cloud` on the cloud host, exact `WEB_ORIGIN`, `JWT_SECRET` (at least 32 random characters), `CLOUD_SYNC_SECRET` (at least 32 random characters), `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, and the correct SMTP credentials.
3. Set `DATABASE_URL` to the correct private database URL. Compose overrides it for the API to use the internal `postgres` service.
4. Set `TLS_CERT_DIR` to a host directory containing `fullchain.pem` and `privkey.pem`. Replace the sample hostname in `infra/nginx.production.conf` before deploying.
5. Ensure the campus firewall permits candidate VLANs to the proxy only. Do not expose ports 5432 or 6379, and do not forward them from the internet.

### Build and start

Run from the repository root:

```bash
docker compose --env-file .env.production -f infra/docker-compose.production.yml config
docker compose --env-file .env.production -f infra/docker-compose.production.yml build
docker compose --env-file .env.production -f infra/docker-compose.production.yml up -d
```

Apply the already-reviewed Prisma migrations from a one-off API container before opening the service to users:

```bash
docker compose --env-file .env.production -f infra/docker-compose.production.yml run --rm api pnpm --filter @iqa/database exec prisma migrate deploy --schema=prisma/schema.prisma
```

Check service status and API readiness:

```bash
docker compose --env-file .env.production -f infra/docker-compose.production.yml ps
curl -fsS https://cbt.example.edu.ng/api/v1/health
```

The readiness endpoint checks PostgreSQL connectivity. A degraded database returns HTTP 503. This endpoint is for operational readiness only; do not expose database details or credentials through health output.

## 7.2 Security controls

Implemented in this stage:

- Production startup fails when trusted `WEB_ORIGIN` or a sufficiently long `JWT_SECRET` is missing.
- Browser CORS origins are explicitly allow-listed.
- Global DTO validation rejects unknown fields.
- Baseline response headers are set by the API and Nginx.
- Nginx provides TLS termination, login/API request-rate limits and hides its version.
- PostgreSQL and Redis are private to the Compose network; Redis requires a password.
- API and web processes run in containers; database ports are not published to the host.

Required before production:

- Complete route-by-route authorization and ownership review. The inherited starter documentation explicitly identifies unfinished route protection; do not infer that all routes are now secure.
- Move browser authentication from localStorage to secure HttpOnly, Secure, SameSite cookies or another reviewed session design; add CSRF protection where cookie auth is used.
- Add MFA for privileged roles, session revocation/rotation, account lockout policy and audited administrative actions.
- Review upload limits, MIME validation, malware scanning, HTML sanitisation, PDF generation and import parser resource limits.
- Add application-level rate limiting, structured audit logs, central monitoring, alerting and dependency/container vulnerability scanning.
- Restrict SSH to named administrators and keys; enable host firewall, automatic security updates, time synchronisation and least-privilege service accounts.
- Obtain an independent security assessment and remediate all critical/high findings.

Do not enable HSTS on an internal hostname unless HTTPS is correctly deployed and all relevant clients trust the certificate. The included sample Nginx config is for a TLS-enabled hostname; adapt it for internal CA certificates or the school's DNS arrangement.

## 7.3 Backup and disaster recovery

Back up campus and cloud databases independently. A cloud backup is not a substitute for a local restore plan during an internet outage.

```bash
export DATABASE_URL='postgresql://...'
export BACKUP_DIR=/secure-backups/iqa-local
export RETENTION_DAYS=14
./infra/scripts/backup-postgres.sh
```

The script creates a PostgreSQL custom-format dump and SHA-256 checksum. Store backups encrypted, off-host and access-controlled. The example retention is 14 days; IQA should approve an RPO/RTO policy and retention schedule appropriate to its legal and operational obligations.

Restore only into a separate test database first:

```bash
export RESTORE_TARGET_DATABASE_URL='postgresql://.../iqa_restore_test'
export BACKUP_FILE='/secure-backups/iqa-local/iqa-YYYYMMDDTHHMMSSZ.dump'
export CONFIRM_RESTORE=YES_I_UNDERSTAND_THIS_REPLACES_THE_TARGET
./infra/scripts/restore-postgres.sh
```

After restore, verify migration state, row counts, users, exam definitions, attempts, answers, sync outbox/inbox and result totals. Perform an application smoke test. Never use a production connection as the restore target during routine drills.

### Recovery objectives

IQA must formally approve target RPO and RTO values. For the campus exam server, a suggested pilot objective is RPO no greater than 5 minutes for committed database transactions only if synchronous/durable storage and backup/replication design support it; this is not guaranteed by periodic dumps. Do not claim zero data loss. Test UPS runtime, abrupt power loss, disk failure, server replacement and recovery without internet.

## 7.4 Offline and sync recovery test plan

Use synthetic candidates and a non-critical mock exam. Record timestamps and evidence for each test:

1. Sync exam, questions, options and marking metadata to the campus server before disconnecting WAN.
2. Disconnect internet/WAN while keeping LAN operational. Verify candidates can sign in, load the exam, save answers and submit.
3. Restart a candidate workstation/browser during an attempt; verify server-acknowledged answers restore correctly.
4. Restart the API process while candidates are active; verify attempts resume and no acknowledged answers disappear.
5. Simulate local server power loss in a controlled drill; verify UPS shutdown/startup and database recovery.
6. Restore internet; verify outbox retries, duplicate delivery is idempotent, reconciliation catches up and result totals match local source records.
7. Interrupt WAN repeatedly during sync; verify retry/backoff and no duplicate attempts or answers.
8. Stop cloud services; verify local examinations remain usable and sync resumes later.
9. Test missing student/exam master records and malformed events; verify they are visible for operator action and are not silently discarded.
10. Verify result release occurs only after an authorised administrator reviews reconciled results.

The current Stage 6 event contract does not yet synchronise all student/guardian master data and every possible administrative correction/cancellation. Ensure matching student and exam UUIDs exist in the cloud before reconciling attempts. Document this limitation in the pilot runbook.

## 7.5 Candidate load testing

The k6 script `tests/load/exam-candidates.js` ramps to 500 virtual users and exercises candidate login plus the published-exam list. It is a first API capacity test, **not** a full exam simulation: it does not yet model question retrieval, answer autosave bursts or 500 simultaneous submissions.

Install k6 on a separate load-generator machine. Create a dedicated synthetic test class and at least 500 synthetic student accounts. Use unique usernames `iqa-load-1` through `iqa-load-500` with a shared temporary test password, or configure one test account if only smoke-testing (unique accounts are preferred).

```bash
BASE_URL=https://cbt.example.edu.ng \
K6_USERNAME_PREFIX=iqa-load- \
K6_PASSWORD='temporary-test-only-password' \
k6 run tests/load/exam-candidates.js
```

The default thresholds are initial gates: less than 1% failed requests, p95 overall latency below 1.5 seconds, p99 below 3 seconds, login p95 below 2 seconds and exam-list p95 below 1 second. Adjust them only with documented school acceptance criteria. Do not run a 500-VU test against a live exam or shared production data. Obtain approval and monitor server CPU, RAM, disk IOPS, PostgreSQL connections/locks, network utilisation, API latency, answer-ack latency and sync queue depth.

Run separate controlled scenarios for:

- 500 logins in a 5–10 minute ramp.
- 500 question-set retrievals.
- Answer autosave at realistic intervals and synchronised reconnect bursts.
- 500 final submissions.
- 30-minute WAN outage followed by sync replay.
- API restart, database restart and controlled power recovery.

A pass on login/list endpoints alone does not prove the examination engine can handle 500 candidates. Repeat the tests on the actual proposed IQA server, switches, cabling and candidate devices.

## 7.6 Release acceptance checklist

- [ ] Production images build successfully from a clean checkout and pinned dependency lockfile.
- [ ] All Prisma migrations apply on a clean database and an upgraded copy.
- [ ] Every route has an authorization/ownership test; no known critical/high security findings remain.
- [ ] HTTPS certificate and browser trust validated on every candidate device.
- [ ] Firewall scan confirms database/cache ports are not externally reachable.
- [ ] Backup schedule, encrypted off-host copy, retention and restore drill are evidenced.
- [ ] Offline exam, workstation restart, API restart, UPS and power-loss recovery drills pass.
- [ ] Sync interruption/replay, idempotency and reconciliation totals pass.
- [ ] Full candidate workload including autosave and submit passes at 200 and 500 VUs.
- [ ] Monitoring and alerting cover disk, CPU, memory, database, API, email and sync lag.
- [ ] Staff training, incident contacts and rollback procedure are signed off.
- [ ] A full mock examination pilot passes before any high-stakes exam.

## Rollback

Keep the previous application image and a verified pre-deployment backup. If a release fails, stop candidate access, preserve logs and the current database, roll back application images only when schema compatibility permits, and restore a database only under an approved recovery procedure. Never delete or overwrite local attempt data merely to make cloud synchronisation appear healthy.

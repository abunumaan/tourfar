# Stage 6 — Cloud-to-local examination distribution

This increment adds the pull half of the hybrid workflow. A cloud deployment publishes versioned snapshots of published/in-progress/completed exams. Each local server requests changes using its durable `cloud-exams` cursor, verifies the signed request on the cloud, and applies the bundle in one local database transaction.

## Roles and configuration

Cloud API:

```env
SYNC_ROLE=cloud
CLOUD_SYNC_SECRET=<long-random-shared-secret>
```

Each school LAN API:

```env
SYNC_ROLE=local
SERVER_ID=IQA-LOCAL-01
CLOUD_SYNC_BASE_URL=https://cbt.your-school-domain.ng
CLOUD_SYNC_SECRET=<same-long-random-secret>
SYNC_SERVICE_USER_ID=<UUID-of-an-existing-local-admin-user>
SYNC_INTERVAL_MS=5000
```

`SYNC_SERVICE_USER_ID` must identify an existing local user because the current Exam schema requires a creator relation. It is used only as the local attribution account for imported exams; cloud credentials/password hashes are not copied. Configure a dedicated, least-privilege local service account in a future hardening pass.

## Protocol

- Local server sends a timestamped HMAC-SHA256 signed POST to `/api/v1/sync/distribution`.
- Cloud returns up to 100 changed exams plus their referenced classes, subjects and full question records (including answer keys, because the local server must mark offline attempts).
- Local applies the snapshot transactionally and records the cloud watermark in `SyncCursor`.
- A version check prevents an older cloud snapshot from overwriting a newer local exam record.
- Student-facing exam APIs must continue to project only prompts/options/marks. Never expose answer keys or explanations to browser clients.
- Cloud distribution is read-only from the local server's perspective. Locally originated student attempts remain authoritative on the local server.

## Database update

```bash
pnpm --filter @iqa/database prisma migrate deploy
pnpm --filter @iqa/database prisma generate
```

## Operational verification

1. Start cloud API with `SYNC_ROLE=cloud` and local API with `SYNC_ROLE=local`.
2. Ensure the local service account UUID exists and both servers share the sync secret.
3. Publish a test examination in cloud.
4. Confirm it appears in local database and local student exam list after the next pull interval.
5. Change the exam in cloud and verify the new version arrives.
6. Disconnect internet; confirm a student can start and complete an already distributed exam locally.
7. Restore internet and confirm local-to-cloud event receipt continues.

## Current boundaries

This increment distributes exams, classes, subjects and question content from cloud to local. It does not yet apply incoming attempt events into cloud-side attempt/result tables; the cloud inbox remains a durable receipt queue for those events. Master-data distribution is limited to records referenced by changed exams. Deletion/tombstone propagation, large-batch pagination hardening, per-device credentials, key rotation, and two-server automated integration tests remain future hardening tasks.

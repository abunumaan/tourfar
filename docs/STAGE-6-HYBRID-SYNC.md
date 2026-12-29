# Stage 6 — Hybrid synchronisation (transport foundation)

## What this stage adds

- A transactional outbox sender: the existing exam-attempt endpoints write outbox events in the same database transaction as the corresponding attempt/answer change.
- Background HTTPS delivery in batches of up to 50 events.
- HMAC-SHA256 request authentication using a timestamped request body; requests outside a five-minute clock window are rejected.
- A cloud inbox with a unique event ID. Re-delivery is safe: the receiver reports duplicates rather than creating duplicate inbox rows.
- Durable-receipt acknowledgement. The local outbox is marked SYNCED only after the cloud confirms that its inbox transaction committed.
- Exponential retry with jitter and a visible failed count.
- An administrator-only sync status endpoint: `GET /api/v1/sync/status`.

## Event delivery flow

1. The local CBT API commits an attempt or answer change and its outbox event atomically.
2. The worker periodically reads due outbox rows.
3. It sends a signed batch to `POST /api/v1/sync/events` on the cloud API.
4. The cloud validates the signature and persists each event in `SyncInbox` with a unique event ID.
5. Only after the cloud confirms durable receipt does the local server mark those outbox rows `SYNCED`.
6. If the internet is down, the local database retains the events and retries later.

## Configuration

Set these values on the local server:

```env
SERVER_ID=IQA-LOCAL-01
CLOUD_SYNC_BASE_URL=https://cbt.example.edu.ng
CLOUD_SYNC_SECRET=<same-long-random-secret-configured-on-cloud>
SYNC_INTERVAL_MS=5000
```

On the cloud server, configure the same `CLOUD_SYNC_SECRET`. Keep it out of source control, rotate it deliberately on both servers, and use HTTPS with a valid certificate. Use a different `SERVER_ID` for every installation. Do not expose PostgreSQL or Redis publicly.

Apply the database migration and regenerate Prisma Client:

```bash
pnpm --filter @iqa/database prisma migrate deploy
pnpm --filter @iqa/database prisma generate
```

## Important scope boundary

This stage implements authenticated, durable **local-to-cloud event transport and cloud inbox storage**. It does not yet apply received events to cloud-side student/result tables, distribute cloud-authored exams/questions/schedules down to the local server, or resolve cross-server master-data changes. Those require explicit event handlers, versioned master-data snapshots, and a controlled pull/acknowledgement protocol; they must not be approximated with last-write-wins. The cloud inbox is therefore a durable receipt queue, not yet a complete replicated reporting database.

The current sender uses at-least-once delivery. The inbox deduplicates by event ID. Production hardening still required: per-server credentials/allow-lists, key rotation tooling, monitoring/alerts, dead-letter replay UI, bounded concurrency, clock synchronisation, TLS deployment, backup/restore drills, and integration tests across two independently running installations.

## Verify

- `GET /api/v1/sync/status` as an authorised administrator.
- Temporarily disconnect internet: attempts should continue locally and outbox rows remain pending/failed.
- Restore internet: confirm cloud inbox receives the events and local outbox transitions to `SYNCED`.
- Replay a previously received event: cloud should count it as a duplicate.
- Alter the request body or signature: cloud must reject it.


## Cloud-to-local distribution follow-up

The pull workflow is documented in `STAGE-6-TWO-WAY-DISTRIBUTION.md`. Configure `SYNC_ROLE=cloud` on the cloud deployment and `SYNC_ROLE=local` on campus deployments. The local pull agent requests signed published-exam snapshots and applies them transactionally.

# Stage 6.4 – Synchronisation Dashboard and Conflict Management

## Administrator interface
Open **Administration → Synchronisation** (`/admin/synchronisation`). The dashboard refreshes automatically every 15 seconds and can be refreshed manually.

It reports:
- Server role and server identifier.
- Database query connectivity and whether cloud sync configuration is present.
- Outgoing queue totals: pending, failed, processing and successfully sent.
- Incoming cloud inbox backlog and failed reconciliation count.
- Most recent successful outgoing delivery and oldest outstanding outgoing item.
- Individual failed incoming and outgoing events, including origin, event/entity identifiers, versions, timestamps and error details.

## Available actions
- **Retry** on a failed outgoing event: returns it to the local pending queue and starts a delivery attempt.
- **Retry** on a failed incoming event: clears its processing error so the cloud worker can try it again.
- **Run cloud reconciliation**: manually processes a batch of up to 100 incoming events.
- **Park** on a cloud inbox event: requires an administrator note and marks the event as manually parked so it is no longer retried automatically. It does not apply or change the candidate's answers or result. Use only after investigation.

## API
All routes below require a JWT and the documented roles, except the HMAC-protected machine-to-machine routes already described in `SYNC-PROTOCOL.md`.

- `GET /api/v1/sync/status` – SUPER_ADMIN, SCHOOL_ADMIN, EXAM_OFFICER
- `GET /api/v1/sync/issues` – SUPER_ADMIN, SCHOOL_ADMIN, EXAM_OFFICER
- `POST /api/v1/sync/issues/:id/retry` – SUPER_ADMIN, SCHOOL_ADMIN, EXAM_OFFICER
- `POST /api/v1/sync/issues/:id/resolve` – SUPER_ADMIN, SCHOOL_ADMIN; JSON body `{ "note": "..." }`
- `POST /api/v1/sync/reconcile` – SUPER_ADMIN, SCHOOL_ADMIN, EXAM_OFFICER

## Conflict policy and limitations
The dashboard surfaces failed processing events and provides controlled retry/parking. It is not a full field-by-field conflict editor. Existing entity-version checks prevent an older event from overwriting a newer answer or attempt version. An event that cannot be applied because its parent attempt or student/exam record is missing remains an issue until the prerequisite arrives or an administrator investigates it.

Parking is a workflow state recorded in the inbox processing fields, not a successful sync and not a data correction. The current schema does not provide a dedicated immutable administrator audit log for this action; add that before production if formal audit evidence is required.

The status endpoint's database indicator confirms only that a simple query succeeds. It does not report disk capacity, backup age, PostgreSQL replication, network latency or cloud reachability by itself. Cloud configuration presence also does not prove the remote endpoint is reachable.

## Before production
1. Build the API and web applications and run Prisma validation against the deployed schema/client version.
2. Test every endpoint with each role and verify unauthorized users cannot view or alter sync data.
3. Test retries, duplicate deliveries, out-of-order events, missing prerequisites and parked events using separate local and cloud databases.
4. Test local examinations during an internet outage and recovery after reconnection.
5. Add immutable administrator audit events, alerting/dead-letter policy, retention controls and full infrastructure health metrics.
6. Run realistic 200- and 500-candidate load tests and verify backups and restore procedures.

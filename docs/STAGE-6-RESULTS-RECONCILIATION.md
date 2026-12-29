# Stage 6.3 – Cloud Results Reconciliation

## Purpose

The cloud server now applies locally captured examination events from `SyncInbox` to its canonical `ExamAttempt` and `AttemptAnswer` tables. Receipt and application are separate: `/sync/events` confirms durable inbox receipt; the cloud reconciliation worker applies events asynchronously.

## Supported event types

- `ATTEMPT_STARTED` / `ExamAttempt`: creates the cloud attempt using the local attempt UUID, student UUID, exam UUID, start time and originating server ID.
- `ANSWER_SAVED` / `AttemptAnswer`: upserts the answer by `(attemptId, questionId)` and applies only a newer answer version.
- `ATTEMPT_SUBMITTED` and `ATTEMPT_AUTO_SUBMITTED` / `ExamAttempt`: applies final status, submission time, score and percentage only when the incoming attempt version is newer.

The worker processes oldest events first, in batches of 100, inside database transactions. An event is marked processed only after its database changes commit. Failed events retain `processingError` and are retried on subsequent worker cycles; the inbox event ID and entity versions make retries safe.

## Administrator operations

- `GET /api/v1/sync/status` – authenticated administrator view of outbox and inbox counts, including reconciliation failures.
- `POST /api/v1/sync/reconcile` – authenticated administrator-triggered reconciliation pass. This endpoint only processes inbox events; it does not accept arbitrary result payloads.

The automatic worker runs only when `SYNC_ROLE=cloud`.

## Required data prerequisites

Before a local server can upload attempts, the cloud database must already contain the matching exam and student records using the same UUIDs as the local server. Cloud-to-local distribution currently distributes exams, questions, subjects and classes; it does not provision student identity records. Provision/synchronise student and guardian master data separately before enabling real examinations.

The local attempt is authoritative for answers and final objective score. The cloud applies the signed event stream; it must not independently recalculate or overwrite an attempt while local events are still arriving. Result release remains an administrator action after reconciliation is complete.

## Operational checks

1. Set `SYNC_ROLE=cloud` on the cloud API and `SYNC_ROLE=local` on the school API.
2. Configure the same high-entropy `CLOUD_SYNC_SECRET` on both servers and use HTTPS.
3. Ensure exam and student UUIDs match on both databases before a candidate starts an examination.
4. Confirm local outbox counts move from pending to synced.
5. Confirm cloud inbox unprocessed and failed counts return to zero after processing.
6. Compare local and cloud attempt IDs, answer counts, status, score and percentage before releasing results.

## Limitations before production

This increment handles the current objective-attempt event contract. It does not yet synchronise student/guardian master data, short-answer marking workflows, void/cancel events, administrative result corrections, or cloud-to-local result-release state. A failed event is retried automatically and may remain pending if its prerequisite exam/student/attempt has not arrived. Add dead-letter alerting, audit trails, retention policy, integration tests and load tests before production. Run Prisma migration deployment and build/test the API in the target environment.

# Synchronisation protocol

## Pattern
Transactional outbox + cloud inbox. The local API commits the domain change and its outbox event in the same PostgreSQL transaction. A background worker claims pending outbox rows, sends batches over outbound HTTPS, and marks events acknowledged only after the cloud confirms durable receipt.

## Event envelope
```json
{
  "eventId": "uuid",
  "originServerId": "IQA-LOCAL-01",
  "entityType": "ExamAttempt",
  "entityId": "uuid",
  "entityVersion": 3,
  "eventType": "ATTEMPT_SUBMITTED",
  "occurredAt": "ISO-8601",
  "payload": {}
}
```

## Required guarantees
- At-least-once delivery; idempotent processing at the cloud.
- Unique event ID and unique `(originServerId, entityType, entityId, entityVersion)`.
- Cloud stores processed event IDs in an inbox table.
- Acknowledgement only after transaction commit.
- Exponential retry with jitter and dead-letter visibility after repeated failures.
- Preserve original attempt and submission timestamps.
- Submitted attempts are immutable. Corrections require a separately audited amendment workflow.
- Use TLS, signed service credentials, rotation and least-privilege scopes.
- Never sync correct answers to student clients. Exam delivery API must project only prompt/options/marks, not `correctAnswer`.

## Conflict rules
- Cloud-authored master data: cloud version wins; local copies are read-only.
- Local campus attempts: local origin is authoritative; cloud accepts the event once and never writes back a competing attempt.
- Remote cloud attempts: cloud origin is authoritative.
- No last-write-wins for submitted answers/results.

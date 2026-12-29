
## Stage 6 follow-up — cloud-to-local distribution
- Added a signed cloud distribution endpoint for approved exams and referenced question/class/subject data.
- Added local transactional snapshot upserts and a persistent `SyncCursor` watermark.
- Added automatic local pull alongside the existing local-to-cloud outbox sender.
- Added `SYNC_ROLE` and `SYNC_SERVICE_USER_ID` configuration and operational verification guide.

## Stage 6.3 – Cloud Results Reconciliation
- Added cloud-only inbox processor for attempt-start, answer-save and attempt-submit events.
- Applies events transactionally and in event-time order; uses entity versions to reject stale updates.
- Failed inbox events retain diagnostic errors and are retried by subsequent worker cycles.
- Added administrator-triggered reconciliation endpoint and inbox failure count to sync status.
- Documented master-data prerequisites and operational verification steps.

## Stage 6.4 – Synchronisation dashboard and issue management
- Added an administrator dashboard at `/admin/synchronisation`, linked from the administration home.
- Added live status metrics for outgoing queue states, incoming reconciliation backlog, failed incoming events, database connectivity, cloud configuration and most recent successful outgoing delivery.
- Added issue listing for failed local outbox events and cloud inbox events with processing errors.
- Added administrator retry actions for failed outgoing events and incoming events.
- Added a cloud reconciliation action and a restricted park action for cloud inbox events. Parking records an administrator note and stops automatic retries; it does not modify attempt/result data.
- Dashboard refreshes every 15 seconds and supports manual refresh.

### Operational notes
- Issue actions require an authenticated SUPER_ADMIN, SCHOOL_ADMIN or EXAM_OFFICER; parking is restricted to SUPER_ADMIN and SCHOOL_ADMIN.
- The dashboard is an operational view, not a full data-merging interface. It does not silently choose between competing answer values. Entity-version checks remain the automatic stale-update protection.
- Parked events should be investigated and documented. A parked event is not equivalent to a successful reconciliation.
- Database connectivity indicates that the API can execute a simple query; it is not a complete database health, replication, disk, backup or latency assessment.
- Validate Prisma/client compatibility, TypeScript builds, role permissions, retry behavior and the full two-server offline/reconnect flow in a staging environment before production.

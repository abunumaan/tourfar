# Stage 6.4 change log

- Added `/admin/synchronisation` dashboard and Administration home navigation.
- Added queue counts, incoming backlog/error counts, last successful outgoing sync, oldest pending timestamp, database query check and cloud configuration indicator.
- Added detailed failed inbox/outbox event lists, retry controls, manual cloud reconciliation and administrator-note parking.
- Added role-protected API endpoints for issue listing, retry and parking.
- Added an in-process guard so scheduled and manually triggered cloud inbox reconciliation do not process the same batch concurrently within one API instance.
- No Prisma schema changes or migration required.

Validation performed for this delivery: source files reviewed and ZIP archive integrity checked. Package-manager dependencies are not installed in this environment; API/web builds, Prisma validation, automated tests and two-server integration tests have not been run.

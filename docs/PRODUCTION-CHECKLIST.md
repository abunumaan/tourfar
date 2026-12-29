# Production readiness checklist

This checklist is intentionally conservative. A checked box requires recorded test evidence, not an assumption based on source code being present.

## Application and identity
- [ ] Complete route-by-route authentication, authorization and record-ownership review; protect every examination, attempt, result, school and sync endpoint.
- [ ] Replace browser localStorage JWT handling with reviewed secure session handling (HttpOnly/Secure/SameSite cookies or equivalent) and CSRF protection where applicable.
- [ ] Add MFA for privileged accounts, session revocation/rotation, lockout policy and audit logs.
- [ ] Derive student identity from the authenticated session; never accept a client-supplied student ID as authority.
- [ ] Add exam access controls, server-side timing, strict exam-window checks and scheduled server-side auto-submission.
- [ ] Prevent `correctAnswer` and explanations from appearing in all student-facing projections, logs and sync responses.
- [ ] Independently test objective marking, multiple choice exact-set policy, short-answer workflow and submitted-attempt immutability.
- [ ] Add audited result amendments, cancellation/void handling and result release controls.

## Data, imports and email
- [ ] Validate import file type/content, size, parser limits, HTML sanitisation and preview/error reporting.
- [ ] Verify student/guardian identity and email addresses; approve recipient/consent policy.
- [ ] Add durable email queue, retries, bounce handling and delivery monitoring.
- [ ] Ensure cloud has matching student/guardian/exam UUIDs before sync; test all master-data and administrative change flows.
- [ ] Verify sync idempotency, ordering, retry/dead-letter alerting and conflict recovery.

## Infrastructure and security
- [ ] Pin dependencies and commit a reviewed pnpm lockfile; build images reproducibly.
- [ ] Apply and verify all Prisma migrations on clean and upgraded databases.
- [ ] Deploy TLS certificates trusted by all candidate devices; verify DNS and time synchronisation.
- [ ] Confirm database/cache ports are not exposed; firewall and VLAN rules are tested.
- [ ] Configure host hardening, least privilege, SSH keys, patching, secrets management and vulnerability scanning.
- [ ] Complete independent security review; no unresolved critical/high findings.
- [ ] Configure monitoring/alerts for CPU, RAM, disk, DB, API, network, email and sync backlog.

## Resilience and capacity
- [ ] Configure encrypted local and off-host cloud backups with approved retention.
- [ ] Complete and record a restore drill into an isolated database.
- [ ] Complete UPS, power-loss, disk-failure and server-replacement recovery drills.
- [ ] Complete WAN outage, API restart, database restart and sync replay tests without losing acknowledged answers.
- [ ] Load-test 200 and 500 candidates including login, question delivery, autosave bursts and simultaneous submission on IQA's actual equipment.
- [ ] Run a non-critical mock examination and reconcile every candidate result before approval.
- [ ] Obtain written sign-off from school management and examination administration before high-stakes use.

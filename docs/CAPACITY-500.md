# Capacity plan: 500 simultaneous candidates

500 concurrent users is a performance target, not a guarantee from the framework choice. Validate it with realistic load tests on the actual hardware and exam mix.

## Initial sizing for a pilot
- Local server: modern 16-core CPU, 64 GB ECC RAM, enterprise NVMe storage in mirrored configuration, dual 1 GbE (or faster), UPS and monitored cooling.
- PostgreSQL: start with 16–24 GB available memory for database/cache needs, connection pooling, tuned shared buffers and durable storage. Final settings depend on measured workload.
- Redis: 2–4 GB initial allocation for queues/cache; never use Redis as the only store for answers.
- Network: wired gigabit switching with adequate uplinks; prefer wired candidate PCs. Conduct a Wi-Fi site survey and use multiple managed APs for tablets rather than one consumer router.
- Cloud: separate API/database/worker resources, encrypted backups and monitoring. Size after load tests and email burst tests.

## Load-test scenarios
1. 500 logins over a realistic 5–10 minute ramp.
2. 500 students opening the exam and downloading question sets.
3. Answer autosave bursts, including a synchronised burst after a temporary LAN interruption.
4. 500 simultaneous final submissions.
5. Database restart and API restart while attempts are active.
6. Internet disconnect for 30 minutes, then sync replay.
7. Cloud unavailable while local exams continue.
8. Email provider throttling and retry.

Measure p95/p99 API latency, error rate, DB CPU/IO, connection saturation, answer acknowledgement latency, sync lag and queue depth. Agree pass/fail thresholds before the pilot.

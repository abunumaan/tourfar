# IQA Hybrid CBT architecture

## Runtime topology
- Local site: local Next.js web app + NestJS API + PostgreSQL + Redis + sync worker.
- Cloud: separate Next.js/API/PostgreSQL/Redis deployment plus email worker.
- Local clients on campus resolve `cbt.iqa.lan` to the local server. Remote users use the cloud HTTPS hostname.
- Local and cloud databases are not in a synchronous multi-primary cluster. Each environment has a clear write authority for its own transactions.

## Authority matrix
| Data | Write authority | Replication |
|---|---|---|
| Students/classes/guardians | Cloud administration | Down to local |
| Subjects/question bank | Cloud administration | Down to local |
| Exam setup and schedule | Cloud administration | Down to local |
| Campus exam attempts/answers | Local server | Up to cloud |
| Campus exam result | Local marking service | Up to cloud |
| Email delivery state | Cloud email worker | Status may sync back |
| Audit events | Originating server | Append-only replication |

## Campus and remote examination
Campus students use the local server even when internet is available. Remote examinations, if enabled in a later release, create attempts on the cloud and are tagged with their origin server. An attempt is never migrated between authorities after it starts.

## Network
Use wired Ethernet for the server and as many candidate workstations as possible. Tablets should connect to managed Wi-Fi access points with capacity planning and site survey. Separate candidate, staff and server VLANs where practical. Candidate clients must not have direct database or server-management access.

## High availability
For the first release, use a single local application/database host with UPS and tested backup/restore. A later high-availability design can add a standby database and redundant application host. Do not introduce database multi-master replication for exam writes.

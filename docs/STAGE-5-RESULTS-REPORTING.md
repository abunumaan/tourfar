# Stage 5 – Results and Reporting

## Included
- Uses the objective score and percentage calculated when an attempt is submitted in Stage 4.
- Student result history and individual result slip endpoints. Students can only retrieve their own released results.
- PDF result slips generated server-side.
- Administrator result register with optional exam, class and subject filters.
- Administrator release and withhold controls. Student history and result-slip endpoints only return released results.
- Class/examination performance report: candidate count, average, high/low percentage, and a provisional 50% pass-band summary.
- Subject performance report grouped by examination.
- Email result endpoint for student and linked guardian addresses, with PDF attachment and EmailDelivery records.
- Admin and student results pages.

## API endpoints
All endpoints are under `/api/v1` and require a Bearer JWT.

| Method | Endpoint | Access |
|---|---|---|
| GET | `/students/me/results` | Student |
| GET | `/students/me/results/:id` | Student, own released result |
| GET | `/students/me/results/:id/pdf` | Student, own released result |
| GET | `/admin/results?examId=&classId=&subjectId=` | Super admin, school admin, exam officer |
| POST | `/admin/results/:id/release` | Same administrator roles |
| POST | `/admin/results/:id/withhold` | Same administrator roles |
| GET | `/admin/results/:id/pdf` | Same administrator roles |
| POST | `/admin/results/:id/email` | Same administrator roles; released results only |
| GET | `/admin/reports/class-performance?examId=` | Same administrator roles |
| GET | `/admin/reports/subject-performance?subjectId=` | Same administrator roles |

## Email setup
Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM`. When SMTP is not configured, the endpoint records deliveries as `PENDING_CONFIG`; it does not claim an email was sent. Configure a verified sender and test delivery before production.

## Important assumptions and remaining work
- The current pass-band summary uses 50% as a provisional threshold. IQA should approve its grading and pass-mark policy before official reporting. This is not a grade/remark engine yet.
- Objective marking remains the Stage 4 exact-match implementation. Short-answer marking, partial credit, negative marking, moderation/remark workflows and transcript/term aggregation are not included.
- Email is sent synchronously by the API in this starter. Production should move delivery to a durable background queue with retry/backoff, bounce handling and delivery monitoring.
- Email addresses for guardians must be entered and linked to the student in the school records. Student email is optional.
- Result release/withhold actions are role-protected but a full immutable audit trail and approval workflow still need to be added before production.
- Reports currently aggregate submitted attempts, regardless of release status, for administrator use. Students only see released results.
- No build, database integration test, SMTP test, PDF visual QA or load test has been run in this environment. Run migrations/generate client, build both apps, test with representative records, and load-test before live examinations.

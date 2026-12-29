# IQA CBT Stage 4 — Examination Engine

## Included
- Examination creation API: `POST /api/v1/exams` (JWT; super admin, school admin, exam officer or teacher).
- Exam publication API: `POST /api/v1/exams/:id/publish` (JWT; super admin, school admin or exam officer).
- Published exam listing filtered to the authenticated student's class.
- Student-safe exam projection: answer keys and explanations are never sent to the browser.
- Student-owned attempt start/resume, attempt retrieval, answer persistence and submission endpoints.
- Browser examination workspace with question navigation, answer restoration, countdown, autosave and manual/automatic submission.
- Objective marking for single-choice, true/false and exact-set multiple-choice answers.

## Exam creation request
`POST /api/v1/exams` with a bearer token:

```json
{
  "title": "First Term Mathematics Examination",
  "instructions": "Answer all questions.",
  "subjectId": "SUBJECT_UUID",
  "classId": "CLASS_UUID",
  "durationMinutes": 60,
  "startsAt": "2027-01-15T08:00:00.000Z",
  "endsAt": "2027-01-15T10:00:00.000Z",
  "questionIds": ["QUESTION_UUID_1", "QUESTION_UUID_2"],
  "shuffleQuestions": true,
  "shuffleOptions": false
}
```

The server calculates total marks from the selected active questions. Publish only after checking the exam details.

## Student workflow
1. Student signs in at `/student` using the account linked to their Student record.
2. The portal lists published exams assigned to their class.
3. Opening an exam creates or resumes the student's unique attempt.
4. Answers are written to the API/database as the student selects them. The server response confirms a saved answer.
5. The deadline is the earlier of `startedAt + durationMinutes` and the exam's `endsAt`.
6. The browser requests automatic submission when the countdown reaches zero; the server independently rejects late answer writes and marks a late submission as `AUTO_SUBMITTED`.

## Configuration
Set `NEXT_PUBLIC_API_URL` for the browser-facing API URL, e.g. `http://cbt.iqa.lan/api/v1` on the school network. The API must allow the web origin in `WEB_ORIGIN`. Student accounts must be linked to Student records through `Student.userId`.

## Important limitations before live examinations
- This is a development milestone, not a production-certified examination system. Run dependency installation, Prisma generation, migrations, API/web builds and integration tests in the deployment environment.
- Configure HTTPS (or a trusted local TLS setup), secure session/token handling, rate limits, audit logs, backups and monitoring before use.
- The browser currently stores the JWT in localStorage; production should move to secure, HttpOnly cookies or an equivalent hardened session design.
- The question runner currently presents single-select radio controls. Multi-select and true/false presentation controls, accessible keyboard navigation, media-rich questions and full option shuffling need the next UI refinement.
- The client triggers auto-submit at the deadline, but a server-side scheduled worker is still required to close attempts if a candidate closes the browser or loses power. The server already rejects answer writes after the deadline.
- Ensure the question import format stores options consistently as `{label, value}` objects or strings and correct answers use matching values.
- Short-answer marking, negative marking, partial credit, accommodations, invigilation and detailed result-release policy are not included.
- Do not expose the service to the public internet until security review and a realistic 200-user then 500-user load test are complete.

# IQA Question Bank & Bulk Import – Stage 3

## Supported files
- `.xlsx`, `.xls`, `.csv`: first worksheet only; first row must contain column headers.
- `.docx`: plain-text extraction with numbered questions and lettered options. Save legacy `.doc` files as `.docx` first.
- Maximum upload size: 10 MB.

## Spreadsheet columns
Required: `Question`, `Option A`, `Option B`, `Correct Answer`.
Optional: `Option C` through `Option H`, `Marks`, `Topic`, `Explanation`, `S/N`.
Correct Answer must be the option letter, e.g. `B`, and the corresponding option must exist. Blank marks default to 1.

## Word document format
Use a numbered question followed by options on separate lines. Include an explicit answer line for each question:

1. What is the capital of Nigeria?
A. Abuja
B. Lagos
C. Kano
D. Ibadan
Answer: A

2. Which planet is known as the Red Planet?
A. Earth
B. Mars
C. Jupiter
D. Venus
Answer: B

Keep answer lines with their questions. The DOCX parser extracts text, not complex tables, columns, images or equation layouts. Review every parsed question before committing it.

## API workflow
All routes require `Authorization: Bearer <JWT>` and a teacher/admin/exam-officer role.

1. `GET /question-bank/subjects` – retrieve subject IDs.
2. `POST /question-bank/import/preview` – multipart form field named `file`; returns parsed rows, errors and counts. No database writes occur.
3. Review and correct the returned rows in the client.
4. `POST /question-bank/import/commit` – JSON body `{ "subjectId": "<uuid>", "questions": [ ...valid preview question objects... ] }`.
5. `GET /question-bank?subjectId=<uuid>` – list up to 200 questions for a subject.

Commit rejects the entire request if any row contains validation errors. Exact case-insensitive duplicate question text within the same subject is skipped. The API returns created, duplicate and received counts.

## Security and operational notes
- Correct answers are deliberately omitted from the question-bank list projection. Do not expose answer keys to student exam endpoints.
- Restrict import routes to trusted staff; use HTTPS on cloud deployments.
- Set reverse-proxy request limits consistently with the 10 MB API limit.
- DOCX parsing is heuristic; treat preview as mandatory and verify answers before committing.
- This stage supports single-choice import. Multi-select, true/false and short-answer authoring need their own validation and marking workflows in a later increment.

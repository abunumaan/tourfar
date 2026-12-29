# Stage 3 changes

- Added protected question-bank list, subject lookup and manual question creation endpoints.
- Added spreadsheet and DOCX preview parser with row-level validation.
- Added transactional bulk import with subject validation and duplicate skipping.
- Added optional `topic` field to Question and Prisma migration.
- Added spreadsheet template and question-import guide.

Before running: install workspace dependencies, run `pnpm db:generate`, apply migration with `pnpm db:migrate` (or deploy migrations in production), then build and test. Do not run against production until the migration is backed up and reviewed.

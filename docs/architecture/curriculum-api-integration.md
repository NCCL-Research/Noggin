# Curriculum API integration boundary

## Current contract (observed on `main`)

The backend exposes two read-only catalog endpoints:

- `GET /api/catalog/courses`: published course summaries with `id`, `title`, `description`, `subject`, and `lesson_count`.
- `GET /api/catalog/courses/{course_id}`: the same summary plus ordered published lesson metadata (`id`, `title`, `position`, `objective`, and `topic`).

The catalog deliberately omits answer keys and hints. The frontend lesson player currently requires richer authored lesson content, including worked examples, support prompts, questions, options, answers, and explanations.

## Data-alignment issue

The frontend's authored curriculum currently contains six courses and seven lessons. The backend seed process imports the separate Noggimigo curriculum registry and its tests expect four courses and eight lessons. Their course and lesson identifiers are not interchangeable.

Therefore, the catalog API must not yet replace the frontend's `courses` or `lessons` imports. Doing so would produce missing course matches and incomplete lesson-player data.

## Integration decision

This branch adds a small typed client for the existing metadata contract, including runtime response validation and learner-safe network/HTTP errors. It does not silently merge two different curriculum datasets or change the current lesson experience.

Before the UI switches to database-backed curriculum data, a separate migration must:

1. Choose one canonical curriculum source and stable IDs.
2. Decide which lesson fields are public content and which assessment logic remains server-side.
3. Migrate and validate all existing course and lesson records.
4. Add contract tests that prove the frontend and backend agree on IDs, ordering, and required content.
5. Only then replace the frontend's static catalog dependency and preserve a tested fallback/loading/error experience.

No live database or deployed API was queried by this change. The endpoint contract was derived from the checked-in FastAPI routes and backend tests.

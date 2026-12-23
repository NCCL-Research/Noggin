# ADR-0001: Canonical curriculum source

- **Status:** Proposed
- **Date:** 2026-12-23
- **Decision owner:** NCCL / Noggin maintainers
- **Scope:** Main Noggin learner curriculum, database catalog, and Noggimigo lesson alignment

## Context

Noggin currently contains two related but non-identical curriculum registries.

### Learner-facing frontend registry

`src/features/curriculum/model.ts` defines six courses and seven lessons:

| Course ID | Lesson IDs |
|---|---|
| `fractions-course` | `fractions`, `equivalent-fractions` |
| `algebra-course` | `algebra-balance` |
| `photosynthesis-course` | `photosynthesis` |
| `circuits-course` | `circuits` |
| `english-course` | `phonics` |
| `sel-course` | `emotion-compass` |

The lesson records contain learner-facing explanations, worked examples, support prompts, questions, options, answer values, and explanations.

### Backend / Noggimigo registry

`backend/noggimigo/curriculum.py` defines eight tutoring lessons:

- `fractions_intro`
- `equivalent_fractions`
- `algebra_intro`
- `photosynthesis_intro`
- `circuits_intro`
- `phonics_intro`
- `emotion_compass_intro`
- `ratios_proportions`

`backend/seed_curriculum.py` groups those records by subject, derives database course IDs from subject names, and writes course/lesson metadata to SQL storage. The database catalog is therefore seeded from the Noggimigo registry, not from the learner-facing frontend registry.

The frontend and backend records overlap conceptually, but their identifiers and instructional structures differ. The backend tutoring records contain node-based question, answer, hint, misconception, and progression data. The frontend records contain a richer lesson-player structure. Similar titles or subjects do not establish that two records are interchangeable.

The existing read-only catalog API returns metadata only. It intentionally does not return answer keys or hints. The frontend also has a typed client for that API, but its current lesson experience still consumes the authored frontend registry.

## Problem

There is no single maintained contract that establishes:

1. Which course and lesson IDs are canonical.
2. How a learner-facing lesson maps to its Noggimigo tutoring sequence.
3. Which fields are safe to expose to the browser.
4. Which assessment and tutoring fields must remain server-side.
5. How the SQL catalog is generated and checked against authored content.

Replacing the frontend registry with the current database catalog would be incorrect: the catalog is metadata-only, its IDs differ, and it does not contain the lesson-player fields the frontend requires.

## Options considered

### Option A — Make the frontend TypeScript registry authoritative

Advantages:
- Minimal disruption to the current learner experience.
- Existing course and lesson IDs remain stable.
- Existing frontend tests already exercise catalog integrity.

Disadvantages:
- Python seeding would need to consume a TypeScript-specific format or a generated export.
- Server-side assessment rules would remain awkward to maintain separately.
- Does not naturally establish a shared cross-language contract.

### Option B — Make the Noggimigo Python registry authoritative

Advantages:
- Tutoring logic and deterministic answer verification already use this registry.
- The backend can control assessment fields.

Disadvantages:
- The existing tutoring registry is not a complete representation of the learner-facing lesson experience.
- Its IDs and content model do not match the frontend.
- Promoting it directly would risk losing or rewriting authored frontend content.

### Option C — Introduce a language-neutral, versioned curriculum source

Use structured curriculum files (for example JSON) with a versioned schema as the canonical authored source. Generate or validate typed frontend and backend representations from that source.

Advantages:
- One canonical set of stable course and lesson identifiers.
- Both TypeScript and Python can validate the same source.
- Learner-visible content can be separated from answer keys, verification rules, and tutor-only misconception data.
- Database seeding can become a deterministic projection of the canonical source.
- Noggimigo can link to a canonical lesson without pretending its tutoring graph is the lesson itself.

Disadvantages:
- Requires a schema, validation tooling, and a migration.
- Adds build/test work before the frontend can switch data sources.
- Requires careful decisions about authoring ergonomics and generated artifacts.

## Recommendation

**Prefer Option C**, subject to maintainer approval.

The canonical curriculum should distinguish three related layers:

1. **Course and lesson identity:** stable IDs, titles, subject, level, ordering, objectives, and relationships.
2. **Learner-facing instructional content:** introductions, worked examples, accessible explanations, support prompts, reflection prompts, and activity presentation.
3. **Private instructional logic:** answer keys, accepted-answer rules, misconception mappings, tutor progression, and other fields that should not be exposed by a public catalog endpoint.

Noggimigo should remain a separate tutoring representation. Each tutoring sequence should reference a canonical lesson ID where a genuine relationship exists. It should not be forced into a one-to-one mapping when its instructional scope differs.

The existing frontend IDs are the safest compatibility baseline for learner-facing content during the first migration. Do not silently rename them. The backend-only `ratios_proportions` lesson should be reviewed as a candidate for a new canonical lesson rather than discarded or automatically attached to an unrelated course.

## Proposed migration sequence

1. **Freeze and inventory current content.** Export the six frontend courses, seven frontend lessons, and eight Noggimigo tutoring lessons into a reviewed mapping table. Record unmatched and partial matches.
2. **Define a versioned schema.** Specify required fields, optional fields, stable-ID rules, course ordering, lesson ordering, content blocks, and private assessment fields.
3. **Create canonical structured records.** Migrate content without rewriting instructional wording or changing learner-visible behavior.
4. **Add cross-language validation.** Validate the same canonical files from TypeScript and Python. Fail on duplicate IDs, missing course references, invalid ordering, missing lesson references, and invalid assessment structures.
5. **Generate safe projections.** Produce a learner-facing frontend projection and a backend/private assessment projection. Do not expose private answer or misconception fields through the public catalog API.
6. **Make database seeding deterministic.** Seed/update catalog records from the canonical source, with explicit migration handling for legacy IDs. Do not delete or overwrite existing data without a reviewed migration.
7. **Add explicit Noggimigo links.** Map tutoring lesson IDs to canonical lesson IDs only where reviewed. Preserve tutoring node IDs and progression semantics.
8. **Switch the frontend behind a tested boundary.** Preserve the existing static experience as a fallback until API contract tests and learner-journey tests pass.
9. **Verify and document.** Run frontend typecheck, tests, production build, backend tests, migration tests, and curriculum consistency checks.

## Acceptance criteria

- Every canonical course and lesson has a unique, stable ID.
- Every lesson references an existing course.
- Course and lesson ordering is deterministic.
- Every Noggimigo-to-curriculum mapping is explicit and reviewed.
- No public catalog response contains answer keys, private hints, or tutor-only misconception rules.
- Database seed output is reproducible and idempotent.
- Frontend and backend validators agree on the canonical schema.
- The current learner journey remains functional throughout migration.
- No real learner data is introduced by this curriculum refactor.

## Non-goals

- Do not add learner accounts or remote learner profiles as part of this decision.
- Do not deploy BKT or claim validated adaptive learning from this migration.
- Do not replace Noggimigo with the lesson-player engine.
- Do not introduce microservices.
- Do not change the visual design or rewrite lesson content as part of the schema migration.

## Open questions for maintainer review

1. Is a versioned JSON source acceptable as the authoring format, or should the project use another language-neutral format?
2. Should the canonical source include full assessment definitions, with build-time/public projections stripping private fields, or should private assessment rules live in a separate linked file?
3. Should the backend-only `ratios_proportions` tutoring lesson become a new learner-facing course/lesson, remain tutor-only, or be retired after review?
4. Which existing deployment environment should be used for contract and migration testing before the frontend switches to the API?

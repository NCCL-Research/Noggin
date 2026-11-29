# Adaptive learning foundation (AL-01)

## Status

Implemented as a deterministic, frontend-only learner-state and support-selection layer. This milestone builds on ALE-001 (the initial repeated-incorrect support prompt) and ALE-002 (learner-controlled support format).

## Purpose

Create an explicit boundary between recorded learning evidence and the support Noggin offers. The first state model intentionally uses only the two most recent recorded answer outcomes for the currently open lesson.

## State signals

| Signal | Evidence rule | System response |
| --- | --- | --- |
| `insufficient-evidence` | Fewer than two recorded answers for this lesson | Do not offer the repeated-incorrect prompt |
| `repeated-incorrect` | Both most recent answers are incorrect | Offer the learner's selected support format |
| `mixed-evidence` | One recent answer is correct and one is incorrect | Do not offer the repeated-incorrect prompt |
| `recent-success` | Both most recent answers are correct | Do not offer the repeated-incorrect prompt |

The state includes the number of attempts considered, correct and incorrect counts, a boolean support recommendation, and a plain-language rationale. The support prompt remains optional and learner-controlled.

## Boundaries

- The model is scoped to one lesson and the current browser's append-ordered attempt history.
- It does not calculate or claim mastery, ability, confidence, motivation, or learning style.
- It does not infer why an answer was incorrect.
- It does not use response time, disability, diagnosis, demographic information, or cross-lesson comparisons.
- It does not change lesson difficulty, pacing, curriculum sequence, or access to content.
- A recent correct answer does not prove mastery; it simply means the repeated-incorrect support rule does not trigger.
- The current data remains browser-local. This milestone does not create accounts, remote learner records, or synchronization.

## Validation

Unit tests cover all four signals, lesson isolation, append-order behavior, learner-selected support formats, and the support trigger boundary.

Run `npm test`, `npm run typecheck`, and `npm run build` in the project environment. GitHub file operations do not execute these checks; the pull request's CI results are the verification source.

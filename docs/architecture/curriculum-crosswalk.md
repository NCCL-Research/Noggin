# Curriculum crosswalk: current registries

**Status:** Review draft. This file records candidate relationships; it does not declare the two lesson systems equivalent.

The frontend registry is the compatibility baseline for learner-facing course and lesson IDs. Noggimigo remains a separate tutoring graph. A link means that the tutor sequence may support or extend the learner lesson; it does not mean their content, questions, or progression can be substituted.

## Frontend course and lesson inventory

| Frontend course ID | Frontend lesson ID | Candidate Noggimigo lesson | Relationship | Review note |
|---|---|---|---|---|
| `fractions-course` | `fractions` | `fractions_intro` | partial | Frontend lesson introduces fraction meaning; tutor graph also includes a decimal-conversion node. Scope is not identical. |
| `fractions-course` | `equivalent-fractions` | `equivalent_fractions` | aligned | Same broad concept, but prompts and progression differ. |
| `algebra-course` | `algebra-balance` | `algebra_intro` | aligned | Both cover inverse operations; examples and node sequences differ. |
| `photosynthesis-course` | `photosynthesis` | `photosynthesis_intro` | aligned | Shared topic and energy-source objective; tutor graph is narrower. |
| `circuits-course` | `circuits` | `circuits_intro` | aligned | Shared complete-path concept; wording and question differ. |
| `english-course` | `phonics` | `phonics_intro` | aligned | Both cover phonemes and the word “ship”; tutor graph is a single-node check. |
| `sel-course` | `emotion-compass` | `emotion_compass_intro` | aligned | Shared emotion-naming concept; keep wording and safeguards independently reviewed. |

## Backend-only tutoring lesson

| Noggimigo lesson ID | Candidate disposition | Reason |
|---|---|---|
| `ratios_proportions` | unresolved | It has no current learner-facing lesson. Review whether to promote it into a new canonical lesson, keep it tutor-only, or retire it. Do not silently attach it to `fractions-course`. |

## Rules for migration

1. Preserve the seven frontend lesson IDs and six course IDs during the first migration.
2. Treat every row above as a candidate crosswalk until a content owner reviews it.
3. Keep Noggimigo node IDs, answer verification, hints, misconception rules, and progression semantics in the tutoring layer.
4. A tutor-only extension may link to a lesson only when the instructional relationship is explicit.
5. Do not expose private assessment fields through the public catalog endpoint.
6. Do not rewrite instructional wording as a side effect of moving records into JSON.

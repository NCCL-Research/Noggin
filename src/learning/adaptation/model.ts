import type { Attempt } from "../../lib/progress";

export type LearningSupportFormat = "worked-example" | "hint" | "step-by-step";

export function isLearningSupportFormat(value: unknown): value is LearningSupportFormat {
  return value === "worked-example" || value === "hint" || value === "step-by-step";
}

export type LearningEvidenceSignal =
  | "insufficient-evidence"
  | "repeated-incorrect"
  | "mixed-evidence"
  | "recent-success";

export type LearningState = {
  lessonId: string;
  signal: LearningEvidenceSignal;
  evidence: {
    attemptsConsidered: number;
    correctCount: number;
    incorrectCount: number;
  };
  supportRecommended: boolean;
  rationale: string;
};

/**
 * Summarises only the two most recent recorded answer outcomes for one lesson.
 *
 * This is a small, deterministic interaction state—not a mastery score,
 * learner profile, diagnosis, or explanation of why an answer was incorrect.
 * Attempt order is the append order used by the current browser progress store.
 */
export function getLearningState(attempts: Attempt[], lessonId: string): LearningState {
  const recentForLesson = attempts
    .filter((attempt) => attempt.lessonId === lessonId)
    .slice(-2);
  const correctCount = recentForLesson.filter((attempt) => attempt.correct).length;
  const incorrectCount = recentForLesson.length - correctCount;
  const supportRecommended = recentForLesson.length === 2 && incorrectCount === 2;

  let signal: LearningEvidenceSignal;
  let rationale: string;

  if (recentForLesson.length < 2) {
    signal = "insufficient-evidence";
    rationale = "Noggin needs two recorded answers in this lesson before offering this support prompt.";
  } else if (supportRecommended) {
    signal = "repeated-incorrect";
    rationale = "The two most recent recorded answers for this lesson were incorrect.";
  } else if (correctCount === 2) {
    signal = "recent-success";
    rationale = "The two most recent recorded answers for this lesson were correct.";
  } else {
    signal = "mixed-evidence";
    rationale = "The two most recent recorded answers for this lesson were different.";
  }

  return {
    lessonId,
    signal,
    evidence: {
      attemptsConsidered: recentForLesson.length,
      correctCount,
      incorrectCount
    },
    supportRecommended,
    rationale
  };
}

export type LearningSupportSuggestion = {
  kind: LearningSupportFormat;
  title: string;
  message: string;
  rationale: string;
};

/**
 * Offers optional learner-selected support after two consecutive incorrect
 * answers in the active lesson. The learner remains free to continue.
 */
export function getLearningSupportSuggestion(
  attempts: Attempt[],
  lessonId: string,
  format: LearningSupportFormat = "worked-example"
): LearningSupportSuggestion | null {
  const state = getLearningState(attempts, lessonId);
  if (!state.supportRecommended) return null;

  const suggestions: Record<LearningSupportFormat, Omit<LearningSupportSuggestion, "kind" | "rationale">> = {
    "worked-example": {
      title: "Revisit the worked example",
      message: "You can review the worked example, then decide whether you want to try again."
    },
    hint: {
      title: "A small hint",
      message: "Start by identifying what the question asks, then find the part of the worked example that uses the same idea."
    },
    "step-by-step": {
      title: "Break it into steps",
      message: "Here are the steps from this lesson's worked example to help you trace the reasoning."
    }
  };

  return { kind: format, rationale: state.rationale, ...suggestions[format] };
}

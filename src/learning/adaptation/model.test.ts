import { describe, expect, it } from "vitest";
import {
  getLearningState,
  getLearningSupportSuggestion,
  isLearningSupportFormat
} from "./model";
import type { Attempt } from "../../lib/progress";

const attempt = (correct: boolean, lessonId = "fractions", at = "2026-11-28T10:00:00.000Z"): Attempt => ({
  lessonId,
  correct,
  at
});

const twoIncorrect = [attempt(false), attempt(false, "fractions", "2026-11-28T10:01:00.000Z")];

describe("getLearningState", () => {
  it("reports insufficient evidence before two attempts", () => {
    expect(getLearningState([attempt(false)], "fractions")).toMatchObject({
      signal: "insufficient-evidence",
      evidence: { attemptsConsidered: 1, correctCount: 0, incorrectCount: 1 },
      supportRecommended: false
    });
  });

  it("identifies two recent incorrect answers without assigning a mastery label", () => {
    expect(getLearningState(twoIncorrect, "fractions")).toMatchObject({
      signal: "repeated-incorrect",
      evidence: { attemptsConsidered: 2, correctCount: 0, incorrectCount: 2 },
      supportRecommended: true,
      rationale: "The two most recent recorded answers for this lesson were incorrect."
    });
  });

  it("reports mixed evidence when the latest two outcomes differ", () => {
    expect(getLearningState([attempt(false), attempt(true)], "fractions")).toMatchObject({
      signal: "mixed-evidence",
      evidence: { attemptsConsidered: 2, correctCount: 1, incorrectCount: 1 },
      supportRecommended: false
    });
  });

  it("reports recent success without claiming mastery", () => {
    expect(getLearningState([attempt(false), attempt(true), attempt(true)], "fractions")).toMatchObject({
      signal: "recent-success",
      evidence: { attemptsConsidered: 2, correctCount: 2, incorrectCount: 0 },
      supportRecommended: false
    });
  });

  it("isolates evidence to the active lesson", () => {
    expect(getLearningState([attempt(false), attempt(false, "algebra")], "fractions")).toMatchObject({
      signal: "insufficient-evidence",
      evidence: { attemptsConsidered: 1 },
      supportRecommended: false
    });
  });

  it("uses the two most recent attempts in append order", () => {
    expect(getLearningState([...twoIncorrect, attempt(true)], "fractions")).toMatchObject({
      signal: "mixed-evidence",
      evidence: { attemptsConsidered: 2, correctCount: 1, incorrectCount: 1 },
      supportRecommended: false
    });
  });
});

describe("getLearningSupportSuggestion", () => {
  it("offers the default worked-example prompt after two incorrect answers", () => {
    expect(getLearningSupportSuggestion(twoIncorrect, "fractions")).toMatchObject({
      kind: "worked-example",
      title: "Revisit the worked example",
      rationale: "The two most recent recorded answers for this lesson were incorrect."
    });
  });

  it("returns the learner-selected hint format", () => {
    expect(getLearningSupportSuggestion(twoIncorrect, "fractions", "hint")).toMatchObject({
      kind: "hint",
      title: "A small hint"
    });
  });

  it("returns the learner-selected step-by-step format", () => {
    expect(getLearningSupportSuggestion(twoIncorrect, "fractions", "step-by-step")).toMatchObject({
      kind: "step-by-step",
      title: "Break it into steps"
    });
  });

  it("does not make a suggestion before two attempts", () => {
    expect(getLearningSupportSuggestion([attempt(false)], "fractions")).toBeNull();
  });

  it("does not make a suggestion when the latest two attempts include a correct answer", () => {
    expect(getLearningSupportSuggestion([attempt(false), attempt(true)], "fractions")).toBeNull();
  });

  it("rejects unknown stored support formats", () => {
    expect(isLearningSupportFormat("hint")).toBe(true);
    expect(isLearningSupportFormat("visual-learner")).toBe(false);
    expect(isLearningSupportFormat(null)).toBe(false);
  });
});

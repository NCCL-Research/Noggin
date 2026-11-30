import { describe, expect, it } from "vitest";
import { courses, lessons } from "./model";

describe("curriculum catalog integrity", () => {
  it("uses unique course and lesson identifiers", () => {
    expect(new Set(courses.map((course) => course.id)).size).toBe(courses.length);
    expect(new Set(lessons.map((lesson) => lesson.id)).size).toBe(lessons.length);
  });

  it("keeps every lesson attached to an existing course", () => {
    const courseIds = new Set(courses.map((course) => course.id));
    expect(lessons.every((lesson) => courseIds.has(lesson.courseId))).toBe(true);
    for (const lesson of lessons) {
      expect(courses.find((course) => course.id === lesson.courseId)?.lessonIds).toContain(lesson.id);
    }
  });

  it("keeps course lesson references valid and consistent", () => {
    const lessonIds = new Set(lessons.map((lesson) => lesson.id));
    for (const course of courses) {
      expect(course.lessonIds.length).toBeGreaterThan(0);
      expect(new Set(course.lessonIds).size).toBe(course.lessonIds.length);
      expect(course.lessonIds.every((lessonId) => lessonIds.has(lessonId))).toBe(true);
      for (const lessonId of course.lessonIds) {
        expect(lessons.find((lesson) => lesson.id === lessonId)?.courseId).toBe(course.id);
      }
    }
  });

  it("provides a distinct hint and guided sequence for every lesson", () => {
    expect(lessons.length).toBeGreaterThan(0);
    for (const lesson of lessons) {
      expect(lesson.support.hint.trim(), lesson.id + " hint").not.toBe("");
      expect(lesson.support.guidedSteps.length, lesson.id + " guided steps").toBeGreaterThanOrEqual(3);
      expect(lesson.support.guidedSteps.every((step) => step.trim().length > 0), lesson.id + " non-empty steps").toBe(true);
    }
  });

  it("includes each correct answer among its lesson options", () => {
    for (const lesson of lessons) {
      expect(lesson.options).toContain(lesson.answer);
      expect(lesson.options.length).toBeGreaterThan(1);
    }
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CatalogApiError,
  getCatalogCourse,
  getCatalogCourses,
} from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
});

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const course = {
  id: "mathematics-foundations",
  title: "Mathematics Foundations",
  description: "Build mathematical understanding.",
  subject: "Mathematics",
  lesson_count: 2,
};

describe("curriculum API client", () => {
  it("loads and validates the published course list", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([course]));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getCatalogCourses()).resolves.toEqual([course]);
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8000/api/catalog/courses",
      { headers: { Accept: "application/json" } },
    );
  });

  it("loads ordered lesson metadata for one course", async () => {
    const detail = {
      ...course,
      lessons: [{
        id: "fractions_intro",
        title: "Fractions",
        position: 1,
        objective: "Interpret a fraction.",
        topic: "Fractions",
      }],
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(detail));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getCatalogCourse(course.id)).resolves.toEqual(detail);
    expect(fetchMock.mock.calls[0][0]).toBe(
      "http://localhost:8000/api/catalog/courses/mathematics-foundations",
    );
  });

  it("encodes course IDs before putting them in a URL", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ ...course, lessons: [] }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await getCatalogCourse("course/with spaces");
    expect(fetchMock.mock.calls[0][0]).toBe(
      "http://localhost:8000/api/catalog/courses/course%2Fwith%20spaces",
    );
  });

  it("rejects malformed course data instead of trusting an unchecked cast", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      jsonResponse([{ ...course, lesson_count: -1 }]),
    ));

    await expect(getCatalogCourses()).rejects.toThrow(CatalogApiError);
  });

  it("surfaces HTTP status for a missing course", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      jsonResponse({ detail: "Course not found." }, 404),
    ));

    await expect(getCatalogCourse("missing")).rejects.toMatchObject({
      name: "CatalogApiError",
      status: 404,
      message: "That course could not be found.",
    });
  });

  it("normalizes network failures into a learner-safe error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));

    await expect(getCatalogCourses()).rejects.toThrow(
      "Noggin could not reach the curriculum service.",
    );
  });

  it("rejects an empty course ID before making a request", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(getCatalogCourse("  ")).rejects.toThrow("A course ID is required.");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

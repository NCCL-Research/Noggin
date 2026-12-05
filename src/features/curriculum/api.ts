/**
 * Typed boundary for the database-backed curriculum catalog.
 *
 * The API intentionally exposes learner-facing metadata only. Rich lesson
 * activities remain in the authored frontend curriculum until the backend
 * content contract is deliberately migrated.
 */

export type CatalogCourseSummary = {
  id: string;
  title: string;
  description: string;
  subject: string;
  lesson_count: number;
};

export type CatalogLessonSummary = {
  id: string;
  title: string;
  position: number;
  objective: string;
  topic: string;
};

export type CatalogCourseDetail = CatalogCourseSummary & {
  lessons: CatalogLessonSummary[];
};

export class CatalogApiError extends Error {
  readonly status: number | undefined;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "CatalogApiError";
    this.status = status;
  }
}

const configuredBaseUrl = (import.meta.env.VITE_NOGGIMIGO_API_URL || "http://localhost:8000").trim();
const baseUrl = configuredBaseUrl.replace(/\/+$/, "");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const parseCourseSummary = (value: unknown): CatalogCourseSummary => {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.title) ||
    typeof value.description !== "string" ||
    !isNonEmptyString(value.subject) ||
    !Number.isInteger(value.lesson_count) ||
    (value.lesson_count as number) < 0
  ) {
    throw new CatalogApiError("The curriculum API returned an invalid course.");
  }

  return {
    id: value.id,
    title: value.title,
    description: value.description,
    subject: value.subject,
    lesson_count: value.lesson_count as number,
  };
};

const parseLessonSummary = (value: unknown): CatalogLessonSummary => {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.title) ||
    !Number.isInteger(value.position) ||
    (value.position as number) < 1 ||
    typeof value.objective !== "string" ||
    typeof value.topic !== "string"
  ) {
    throw new CatalogApiError("The curriculum API returned an invalid lesson.");
  }

  return {
    id: value.id,
    title: value.title,
    position: value.position as number,
    objective: value.objective,
    topic: value.topic,
  };
};

const requestJson = async (path: string): Promise<unknown> => {
  let response: Response;

  try {
    response = await fetch(`${baseUrl}${path}`, {
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new CatalogApiError("Noggin could not reach the curriculum service.");
  }

  if (!response.ok) {
    throw new CatalogApiError(
      response.status === 404
        ? "That course could not be found."
        : "The curriculum service could not complete the request.",
      response.status,
    );
  }

  try {
    return await response.json();
  } catch {
    throw new CatalogApiError("The curriculum service returned unreadable data.");
  }
};

/** Fetch published course summaries from the database-backed catalog. */
export const getCatalogCourses = async (): Promise<CatalogCourseSummary[]> => {
  const payload = await requestJson("/api/catalog/courses");
  if (!Array.isArray(payload)) {
    throw new CatalogApiError("The curriculum API returned an invalid course list.");
  }
  return payload.map(parseCourseSummary);
};

/** Fetch one published course and its ordered, published lesson summaries. */
export const getCatalogCourse = async (courseId: string): Promise<CatalogCourseDetail> => {
  if (!courseId.trim()) {
    throw new CatalogApiError("A course ID is required.");
  }

  const payload = await requestJson(
    `/api/catalog/courses/${encodeURIComponent(courseId)}`,
  );

  if (!isRecord(payload) || !Array.isArray(payload.lessons)) {
    throw new CatalogApiError("The curriculum API returned an invalid course detail.");
  }

  return {
    ...parseCourseSummary(payload),
    lessons: payload.lessons.map(parseLessonSummary),
  };
};

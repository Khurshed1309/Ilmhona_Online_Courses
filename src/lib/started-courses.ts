import { db } from './db';

// A course belongs to a student's profile only after recorded learning activity.
// A failed submission also counts as starting; simply publishing a course does not.
export async function startedCoursesByStudent(studentIds: readonly string[]): Promise<Map<string, Set<string>>> {
  const result = new Map<string, Set<string>>();
  if (studentIds.length === 0) return result;
  const rows = await db.$queryRaw<{ studentId: string; courseId: string }[]>`
    SELECT DISTINCT activity."studentId", activity."courseId"
    FROM (
      SELECT p."studentId", m."courseId"
      FROM "StepProgress" p
      JOIN "LessonStep" s ON s.id = p."stepId"
      JOIN "Lesson" l ON l.id = s."lessonId"
      JOIN "Module" m ON m.id = l."moduleId"
      WHERE p."studentId" = ANY(${[...studentIds]}::text[])
      UNION ALL
      SELECT p."studentId", m."courseId"
      FROM "LessonProgress" p
      JOIN "Lesson" l ON l.id = p."lessonId"
      JOIN "Module" m ON m.id = l."moduleId"
      WHERE p."studentId" = ANY(${[...studentIds]}::text[])
      UNION ALL
      SELECT sub."studentId", m."courseId"
      FROM "Submission" sub
      JOIN "LessonStep" s ON s.id = sub."stepId"
      JOIN "Lesson" l ON l.id = s."lessonId"
      JOIN "Module" m ON m.id = l."moduleId"
      WHERE sub."studentId" = ANY(${[...studentIds]}::text[])
      UNION ALL
      SELECT sub."studentId", m."courseId"
      FROM "Submission" sub
      JOIN "Assignment" a ON a.id = sub."assignmentId"
      JOIN "Module" m ON m.id = a."moduleId"
      WHERE sub."studentId" = ANY(${[...studentIds]}::text[])
    ) activity
    JOIN "Course" c ON c.id = activity."courseId"
    WHERE c."isPublished" OR c."isStudyPublished"
  `;
  for (const row of rows) {
    const ids = result.get(row.studentId) ?? new Set<string>();
    ids.add(row.courseId);
    result.set(row.studentId, ids);
  }
  return result;
}

export async function startedCourseIds(studentId: string): Promise<string[]> {
  return [...((await startedCoursesByStudent([studentId])).get(studentId) ?? [])];
}

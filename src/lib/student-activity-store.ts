import { db } from './db';
import { STUDY_TIME_ZONE, studyDay, summarizeActivity } from './study-activity';

export async function studentActivity(userId: string, now = new Date()) {
  const rows = await db.$queryRaw<{ date: string; steps: number; submissions: number }[]>`
    WITH activity AS (
      SELECT p."completedAt" AS time, 1 AS step, 0 AS submission
      FROM "StepProgress" p
      JOIN "LessonStep" t ON t.id = p."stepId"
      JOIN "Lesson" l ON l.id = t."lessonId"
      JOIN "Module" m ON m.id = l."moduleId"
      JOIN "Course" c ON c.id = m."courseId"
      WHERE p."studentId" = ${userId} AND p."isCompleted" AND p."completedAt" IS NOT NULL
        AND (c."isPublished" OR c."isStudyPublished")
      UNION ALL
      SELECT s."createdAt", 0, 1
      FROM "Submission" s
      LEFT JOIN "LessonStep" t ON t.id = s."stepId"
      LEFT JOIN "Lesson" l ON l.id = t."lessonId"
      LEFT JOIN "Module" m ON m.id = l."moduleId"
      LEFT JOIN "Course" c ON c.id = m."courseId"
      LEFT JOIN "Assignment" a ON a.id = s."assignmentId"
      LEFT JOIN "Module" am ON am.id = a."moduleId"
      LEFT JOIN "Course" ac ON ac.id = am."courseId"
      WHERE s."studentId" = ${userId}
        AND (c."isPublished" OR c."isStudyPublished" OR ac."isPublished" OR ac."isStudyPublished")
    )
    SELECT ((time AT TIME ZONE 'UTC') AT TIME ZONE ${STUDY_TIME_ZONE})::date::text AS date,
      SUM(step)::int AS steps, SUM(submission)::int AS submissions
    FROM activity
    GROUP BY 1
  `;
  return summarizeActivity(rows, studyDay(now));
}

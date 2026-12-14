import type { Prisma } from '@prisma/client';
import { CPP_COURSE, OOP_PYTHON_COURSE, PYTHON_COURSE } from './courses';

// The added curriculum stays out of the previous app's catalog after a code rollback.
export const publishedCourseWhere = {
  OR: [{ isPublished: true }, { isStudyPublished: true }],
} satisfies Prisma.CourseWhereInput;

// Keep the temporarily unlisted courses available by direct URL and in teaching reports.
export const listedCourseWhere = {
  ...publishedCourseWhere,
  slug: { notIn: [CPP_COURSE, PYTHON_COURSE] },
} satisfies Prisma.CourseWhereInput;

export function studyCourseViewerScope(signedIn: boolean): Prisma.CourseWhereInput {
  return signedIn ? {} : { NOT: { slug: OOP_PYTHON_COURSE } };
}

export const publishedStepWhere = {
  lesson: { module: { course: publishedCourseWhere } },
} satisfies Prisma.LessonStepWhereInput;

export const publishedAssignmentWhere = {
  module: { course: publishedCourseWhere },
} satisfies Prisma.AssignmentWhereInput;

export const publishedSubmissionWhere = {
  OR: [
    { step: publishedStepWhere },
    { assignment: publishedAssignmentWhere },
  ],
} satisfies Prisma.SubmissionWhereInput;

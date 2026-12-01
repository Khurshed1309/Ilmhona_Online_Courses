import type { Prisma } from '@prisma/client';

// The added curriculum stays out of the previous app's catalog after a code rollback.
export const publishedCourseWhere = {
  OR: [{ isPublished: true }, { isStudyPublished: true }],
} satisfies Prisma.CourseWhereInput;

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

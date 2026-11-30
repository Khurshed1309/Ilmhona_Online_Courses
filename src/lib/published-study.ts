import type { Prisma } from '@prisma/client';

export const publishedStepWhere = {
  lesson: { module: { course: { isPublished: true } } },
} satisfies Prisma.LessonStepWhereInput;

export const publishedAssignmentWhere = {
  module: { course: { isPublished: true } },
} satisfies Prisma.AssignmentWhereInput;

export const publishedSubmissionWhere = {
  OR: [
    { step: publishedStepWhere },
    { assignment: publishedAssignmentWhere },
  ],
} satisfies Prisma.SubmissionWhereInput;

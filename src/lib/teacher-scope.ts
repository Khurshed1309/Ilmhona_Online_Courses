import type { Prisma } from '@prisma/client';
import { publishedAssignmentWhere, publishedSubmissionWhere } from './published-study';

export const oldestGroupFirst = [{ createdAt: 'asc' }, { id: 'asc' }] satisfies Prisma.GroupOrderByWithRelationInput[];

export function studentsOf(teacherId: string): Prisma.UserWhereInput {
  return { role: 'STUDENT', group: { teacherId } };
}

export function assignmentsOf(teacherId: string): Prisma.AssignmentWhereInput {
  return { group: { teacherId }, ...publishedAssignmentWhere };
}

export function submissionsOf(teacherId: string): Prisma.SubmissionWhereInput {
  return {
    student: studentsOf(teacherId),
    AND: [
      publishedSubmissionWhere,
      { OR: [{ assignmentId: null }, { assignment: assignmentsOf(teacherId) }] },
    ],
  };
}

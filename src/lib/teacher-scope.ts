import type { Prisma } from '@prisma/client';

export const oldestGroupFirst = [{ createdAt: 'asc' }, { id: 'asc' }] satisfies Prisma.GroupOrderByWithRelationInput[];

export function studentsOf(teacherId: string): Prisma.UserWhereInput {
  return { role: 'STUDENT', group: { teacherId } };
}

export function assignmentsOf(teacherId: string): Prisma.AssignmentWhereInput {
  return { group: { teacherId } };
}

export function submissionsOf(teacherId: string): Prisma.SubmissionWhereInput {
  return {
    student: studentsOf(teacherId),
    OR: [{ assignmentId: null }, { assignment: assignmentsOf(teacherId) }],
  };
}

import { db } from './db';

export function groupReport(teacherId: string) {
  return db.$queryRaw<
    {
      id: string;
      name: string;
      students: number;
      activeDay: number;
      activeWeek: number;
      activeMonth: number;
      avgPoints: number;
      attempts: number;
      accepted: number;
    }[]
  >`
    WITH roster AS (SELECT u.id,u."groupId" FROM "User" u JOIN "Group" g ON g.id=u."groupId" WHERE g."teacherId"=${teacherId} AND u.role='STUDENT'),
    attempts AS (SELECT s."studentId",count(*) AS n,count(*) FILTER(WHERE s.status='ACCEPTED') AS ok,max(s."createdAt") AS last
      FROM "Submission" s JOIN roster r ON r.id=s."studentId" GROUP BY 1),
    activity AS (SELECT p."studentId", max(p."completedAt") AS last FROM "StepProgress" p JOIN roster r ON r.id=p."studentId" GROUP BY 1),
    points AS (SELECT p."studentId",sum(p.points) AS total FROM "StudentReward" p JOIN roster r ON r.id=p."studentId" GROUP BY 1),
    metrics AS (SELECT r.*,greatest(a.last,b.last) AS last,coalesce(a.n,0) AS attempts,coalesce(a.ok,0) AS accepted,coalesce(p.total,0) AS points
      FROM roster r LEFT JOIN attempts a ON a."studentId"=r.id LEFT JOIN activity b ON b."studentId"=r.id LEFT JOIN points p ON p."studentId"=r.id)
    SELECT g.id,g.name,count(m.id)::int AS students,coalesce(round(avg(m.points)),0)::int AS "avgPoints",
      count(*) FILTER(WHERE last >= timezone('UTC',now())-interval '1 day')::int AS "activeDay",
      count(*) FILTER(WHERE last >= timezone('UTC',now())-interval '7 days')::int AS "activeWeek",
      count(*) FILTER(WHERE last >= timezone('UTC',now())-interval '30 days')::int AS "activeMonth",
      coalesce(sum(m.attempts),0)::int AS attempts,coalesce(sum(m.accepted),0)::int AS accepted FROM "Group" g
      LEFT JOIN metrics m ON m."groupId"=g.id WHERE g."teacherId"=${teacherId} GROUP BY g.id ORDER BY g.name,g.id`;
}

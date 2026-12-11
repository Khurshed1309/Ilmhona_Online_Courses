BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE "StepProgress" ADD COLUMN IF NOT EXISTS "fullyCorrect" boolean;
ALTER TABLE "LessonStep" ADD COLUMN IF NOT EXISTS "rewardPointsOverride" integer CHECK ("rewardPointsOverride" IN (10,20,40,80));
ALTER TABLE "Assignment" ADD COLUMN IF NOT EXISTS "rewardPointsOverride" integer CHECK ("rewardPointsOverride" IN (10,20,40,80));
CREATE TABLE IF NOT EXISTS "StudentReward" (
  "studentId" text NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  "taskKey" text NOT NULL,
  "sourceSubmissionId" text,
  points integer NOT NULL CHECK (points IN (10,20,40,80)),
  "earnedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("studentId","taskKey")
);
ALTER TABLE "StudentReward" ADD COLUMN IF NOT EXISTS "sourceSubmissionId" text;
CREATE UNIQUE INDEX IF NOT EXISTS "StudentReward_sourceSubmissionId_key" ON "StudentReward" ("sourceSubmissionId");
CREATE INDEX IF NOT EXISTS "StudentReward_earnedAt_studentId_idx" ON "StudentReward" ("earnedAt","studentId");

CREATE OR REPLACE VIEW reward_tasks AS
SELECT 'step:' || s.id AS key, coalesce(s."rewardPointsOverride",
  CASE WHEN replace(s.title,'️','') LIKE '%🌶🌶🌶%' THEN 80
       WHEN replace(s.title,'️','') LIKE '%🌶🌶%' OR (s."stepType"='CODE_PRACTICE' AND m.title ILIKE '%итогов%') THEN 40
       WHEN s."stepType"='CODE_PRACTICE' AND coalesce(s."solutionCode",'') ~ E'(for |while )[^\n]*\n([ ]+[^\n]+\n)*[ ]+(for |while )' THEN 40
       WHEN s."stepType"='CODE_PRACTICE' AND m.title IN ('Ввод-вывод данных','Условный оператор') AND replace(s.title,'️','') NOT LIKE '%🌶%' THEN 10
       WHEN s."stepType"='CODE_PRACTICE' OR replace(s.title,'️','') LIKE '%🌶%' THEN 20 ELSE 10 END) AS points
FROM "LessonStep" s JOIN "Lesson" l ON l.id=s."lessonId" JOIN "Module" m ON m.id=l."moduleId"
WHERE s."stepType" IN ('CODE_PRACTICE','QUIZ','STEPIK_CHOICE','STEPIK_STRING','STEPIK_NUMBER','STEPIK_MATCHING','STEPIK_FILL_BLANKS','STEPIK_SORTING','STEPIK_TABLE')
UNION ALL
SELECT 'assignment:' || id, coalesce("rewardPointsOverride",20) FROM "Assignment" WHERE "stepId" IS NULL;

CREATE OR REPLACE FUNCTION reward_quiz_size(raw text) RETURNS integer LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  RETURN jsonb_array_length(raw::jsonb);
EXCEPTION WHEN invalid_text_representation OR invalid_parameter_value THEN RETURN NULL;
END $$;

CREATE OR REPLACE VIEW reward_evidence AS
SELECT s.id, 'submission'::text AS source, s."studentId", coalesce('step:' || s."stepId",'step:' || a."stepId",'assignment:' || a.id) AS key,
  coalesce(s."reviewedAt",s."createdAt") AS earned
FROM "Submission" s LEFT JOIN "Assignment" a ON a.id=s."assignmentId" WHERE s.status='ACCEPTED'
UNION ALL
SELECT p.id,'progress',p."studentId",'step:' || p."stepId",CASE WHEN p."fullyCorrect" THEN p."updatedAt" ELSE p."completedAt" END
FROM "StepProgress" p JOIN "LessonStep" s ON s.id=p."stepId"
WHERE p."isCompleted" AND p."completedAt" IS NOT NULL AND (s."stepType" <> 'CODE_PRACTICE' OR NOT EXISTS (SELECT 1 FROM "Submission" h WHERE h."studentId"=p."studentId" AND h."stepId"=p."stepId"))
AND p.score=s."maxScore" AND s."maxScore">0
AND (s."stepType" <> 'QUIZ' OR p."fullyCorrect" OR (p."fullyCorrect" IS NULL AND
  CASE WHEN s."quizData" IS NULL THEN true
       ELSE reward_quiz_size(s."quizData") < 2*s."maxScore" END));

CREATE OR REPLACE FUNCTION record_student_reward() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "StudentReward" ("studentId","taskKey",points,"earnedAt","sourceSubmissionId")
  SELECT e."studentId", t.key,t.points,e.earned,CASE WHEN e.source='submission' THEN e.id END FROM reward_evidence e
  JOIN reward_tasks t USING(key) JOIN "User" u ON u.id=e."studentId" AND u.role='STUDENT'
  WHERE e.source=TG_ARGV[0] AND e.id=NEW.id
  ON CONFLICT DO NOTHING;
  RETURN NULL;
END $$;
CREATE OR REPLACE TRIGGER reward_accepted AFTER INSERT OR UPDATE OF status ON "Submission"
FOR EACH ROW WHEN (NEW.status='ACCEPTED') EXECUTE FUNCTION record_student_reward('submission');
CREATE OR REPLACE TRIGGER reward_completed AFTER INSERT OR UPDATE OF score,"isCompleted" ON "StepProgress"
FOR EACH ROW WHEN (NEW."isCompleted") EXECUTE FUNCTION record_student_reward('progress');
COMMIT;

-- Release the schema locks before scanning historical records.
BEGIN;

INSERT INTO "StudentReward" ("studentId","taskKey",points,"earnedAt")
SELECT e."studentId",t.key,t.points,min(e.earned) FROM reward_evidence e
JOIN reward_tasks t USING(key) JOIN "User" u ON u.id=e."studentId" AND u.role='STUDENT'
GROUP BY e."studentId",t.key,t.points
ON CONFLICT ("studentId","taskKey") DO UPDATE SET "earnedAt"=EXCLUDED."earnedAt"
WHERE "StudentReward".points > 0 AND EXCLUDED."earnedAt" < "StudentReward"."earnedAt";
COMMIT;

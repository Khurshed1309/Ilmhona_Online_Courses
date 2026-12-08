BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "authorId" text REFERENCES "User"(id) ON DELETE RESTRICT;
CREATE TABLE IF NOT EXISTS "StepEdition" (
  "stepId" text NOT NULL REFERENCES "LessonStep"(id) ON DELETE RESTRICT,
  revision integer NOT NULL,
  "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  payload jsonb NOT NULL,
  PRIMARY KEY ("stepId",revision)
);
COMMIT;

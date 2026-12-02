ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "dailyStudyGoal" INTEGER NOT NULL DEFAULT 3;
CREATE INDEX IF NOT EXISTS "Submission_studentId_createdAt_idx" ON "Submission" ("studentId", "createdAt");

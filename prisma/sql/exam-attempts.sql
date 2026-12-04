CREATE TABLE IF NOT EXISTS "ExamAttempt" (
  "studentId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "moduleId" TEXT NOT NULL REFERENCES "Module"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "startedAt" TIMESTAMP(3) NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  PRIMARY KEY ("studentId", "moduleId"),
  CHECK ("expiresAt" = "startedAt" + interval '4 hours')
);
CREATE INDEX IF NOT EXISTS "ExamAttempt_moduleId_idx" ON "ExamAttempt" ("moduleId");

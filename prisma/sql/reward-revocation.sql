-- Keep a zero-point tombstone so automatic INSERT ... ON CONFLICT DO
-- NOTHING (including historical backfills) cannot restore an annulled award.
BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE "StudentReward"
  ADD COLUMN IF NOT EXISTS "revokedById" text,
  ADD COLUMN IF NOT EXISTS "revokedAt" timestamp(3),
  ADD COLUMN IF NOT EXISTS "revocationReason" text,
  ADD COLUMN IF NOT EXISTS "revokedPoints" integer,
  ADD COLUMN IF NOT EXISTS "revokedStepScore" integer,
  ADD COLUMN IF NOT EXISTS "revokedStepCompletedAt" timestamp(3),
  ADD COLUMN IF NOT EXISTS "revokedStepFullyCorrect" boolean,
  ADD COLUMN IF NOT EXISTS "restoredAt" timestamp(3);
ALTER TABLE "StudentReward" DROP CONSTRAINT IF EXISTS "StudentReward_points_check";
ALTER TABLE "StudentReward" ADD CONSTRAINT "StudentReward_points_check"
  CHECK (points IN (0,10,20,40,80) AND (points <> 0 OR
    ("revokedById" IS NOT NULL AND "revokedAt" IS NOT NULL
      AND "revokedPoints" IS NOT NULL AND "revokedPoints" IN (10,20,40,80)
      AND "revocationReason" IS NOT NULL AND "restoredAt" IS NULL)));
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE "Group" ADD COLUMN IF NOT EXISTS "archivedAt" timestamp(3);
COMMIT;

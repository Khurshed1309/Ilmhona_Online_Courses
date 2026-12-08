BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lastSeenAt" timestamp(3);
ALTER TABLE "Group" ADD COLUMN IF NOT EXISTS "archivedAt" timestamp(3);
COMMIT;

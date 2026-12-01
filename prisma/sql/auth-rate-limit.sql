BEGIN;
SELECT pg_advisory_xact_lock(714128410362214052);
CREATE TABLE IF NOT EXISTS "AuthRateBucket" (
  "key" TEXT PRIMARY KEY,
  "count" INTEGER NOT NULL,
  "expiresAt" TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS "AuthRateBucket_expiresAt_idx"
  ON "AuthRateBucket" ("expiresAt");
COMMIT;

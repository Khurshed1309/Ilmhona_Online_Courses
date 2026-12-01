# Ilmhona production release candidate — 2026-12-01

Source: preview/stepik-pr10 at 3b79828fc0c0df0319f5a73032ce2e60a2949220; production base main at 0e9d86e78d56f0c16091622361a469f7aca58fc8.
The production tree includes the reviewed preview features and adapts the main dashboard performance patch to the preview's grading and progress model. Preview Render-specific configuration, test account file, launcher and no-index robots file are excluded. Do not transfer preview databases, JWT keys, credentials or Render service settings.

## Blocking release checklist

- [ ] CI (Stepik, course performance) passes on this release candidate; check real preview smoke tests.
- [ ] Identify the existing production Render service and confirm the linked branch, build/start command and active deployed commit.
- [ ] Back up the existing production PostgreSQL database with a restorable full backup, store it outside Git, verify it, and record the current live deployment for rollback.
- [ ] Confirm the deliberate single-teacher model: all existing internal groups are reassigned to the explicitly selected teacher; other teacher logins lose privileged access. Confirm publication of the 67-lesson Python course and pause of C++ (records are retained).
- [ ] Verify the current private DATABASE_URL, DATABASE_URL_UNPOOLED and JWT_SECRET. Do not change them or copy preview values.
- [ ] Set the following in the actual production Render environment, privately: PYTHON_CURRICULUM=stepik; ILMHONA_OWNER_LOGIN; ILMHONA_OWNER_PASSWORD (12+ characters, at most 72 UTF-8 bytes); ILMHONA_OWNER_USER_ID or ILMHONA_OWNER_LEGACY_EMAIL identifying the existing teacher to preserve. After successful migration remove the one-time password. If a valid owner was already configured, do not reset it.
- [ ] After the above checks, set ILMHONA_PRODUCTION_RELEASE_APPROVED=1. For Docker use the image default command or explicitly select npm run start:production; for a native service use npm run start:production. Do not use the preview launcher or the full demo seed.
- [ ] Confirm production startup preflight, schema push (no forced data loss), account migration, curriculum activation and health check; test existing student login and progress, teacher access and groups, new registration, Python, C++ pause and browser mobile layout.
- [ ] Monitor Render logs and latency. Roll back with the prior build and verified database recovery plan if a migration is incompatible; a code rollback alone is not guaranteed to reverse schema or ownership changes.

The migration does not intentionally delete existing users, submissions or historical course records, but only a verified backup and isolated upgrade rehearsal establish recoverability. Progress in the prior Python edition is retained under its archive and does not become completion of the new course automatically.

Status: candidate only; no production deployment or database operation has been performed.

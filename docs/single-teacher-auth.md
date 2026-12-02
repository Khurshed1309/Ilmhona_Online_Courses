# Ilmhona: login and single-teacher access

Public registration accepts only name, username and password. The username is normalized to lowercase; it contains 3–32 ASCII letters, digits, dots, hyphens or underscores and is unique. Old email addresses are retained as legacy login aliases; new users need no email. Existing user IDs, password hashes, progress, submissions, groups and assignments are retained.

## Required one-time owner setup
Only the exact user associated with the fixed PlatformOwner record can enter teacher routes. Existing teachers and public demo accounts are not automatically trusted. Before activation, existing teachers keep their access and students can still join by code from their dashboard. The production migration requires an explicitly selected existing teacher.

Configure the following PRIVATE environment variables in the intended Render service (never commit credentials):
- ILMHONA_OWNER_LOGIN: unique username chosen by the operator.
- ILMHONA_OWNER_PASSWORD: new private password, at least 12 characters and no more than 72 UTF-8 bytes.
- ILMHONA_OWNER_USER_ID or ILMHONA_OWNER_LEGACY_EMAIL: exact ID or legacy email of the existing teacher whose account and history should be retained.

The startup migration initializes the owner only once and never resets the password on subsequent deploys. After successful setup, remove the password from the service environment. Never use a demo password. If a stored owner already exists, changing the environment does not transfer ownership.

The migration creates unique logins for older accounts, assigns existing internal groups to the configured teacher, and enrolls previously ungrouped students in the teacher's primary group. Existing group membership and assignment visibility remain intact. No data is deleted. The public join-by-code endpoint is retired. New students automatically join the primary group. The teacher sees students across all of their groups.

The teacher can block/unblock student accounts or reset a password without deleting progress. Reset generates a one-time-displayed temporary password. Password changes, resets and blocking revoke old sessions. Students can change their password from account settings. Authentication attempts are limited per account; students cannot grant themselves privileged roles.

Run the migration with `node scripts/configure-single-teacher.cjs` after applying the Prisma schema. Do this only against the intended database after backing it up. On the release branch, the production launcher applies the additive schema and runs the ownership migration only when `ILMHONA_SINGLE_TEACHER=1` is configured. CLI and preview tests use disposable accounts. Verify a restorable backup before enabling the production flag.

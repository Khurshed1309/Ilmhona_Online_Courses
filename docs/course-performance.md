# Course loading performance

The dashboard previously requested the full default course and the account in parallel,
then fetched each remaining full course. It now fetches one compact summary. The
summary excludes step content and is private/no-store, so user progress cannot be
shared through a public HTTP cache. The full catalog API remains available.

The lesson sidebar reads filtered step counts instead of arrays of step IDs, and
the progress API projects only displayed fields and groups submission statuses.
No production database schema changes are required.

## Verification

Use Node.js 22 and a disposable PostgreSQL database. Never run the demo seed on
production. GitHub Actions uses a fresh local PostgreSQL service and synthetic users.

```sh
npm ci
npx prisma generate
npm run build
node --experimental-strip-types --test scripts/test-course-summary.mjs
node scripts/check-course-summary.mjs
node scripts/benchmark-course-loading.mjs
```

Start the test server before the last two commands. Set ILMHONA_TEST_URL to its
origin if different from localhost:3000. The integration check accepts an existing
test session via ILMHONA_TEST_COOKIE or test credentials via ILMHONA_TEST_EMAIL
and ILMHONA_TEST_PASSWORD. Never put real credentials into source control.

The benchmark compares the old fetch pattern and new summary against the SAME
instance, alternating warmed requests, without concurrent users. It reports the
number of requests, decoded JSON body bytes, median (p50) and p95 latency. It
does not claim a production speedup or measure page rendering. For a genuine
release comparison, measure the old and new builds on equivalent staging
instances, with the same data, account, network, region and resources; measure
browser LCP/INP as well. Test multiple students on staging separately.

## Release

Do not merge until CI passes and test the dashboard, lesson navigation, saved
progress, and teacher views. Do not change Render plans, sandbox concurrency,
or production secrets as part of this performance patch.

## Preview release compatibility

The dashboard summary uses `summarizeTrackedLesson` and `combineStudyCounts` to preserve eligible steps, historical completion, score totals, module completion, and resume/recent lesson behavior. Unlike the old catalog count, active imported steps can have different grading eligibility. The summary integration check compares with the full catalog and sidebar. The original `course-summary` helper unit tests describe the legacy implementation; the active route is covered by the integration check. No production latency claims are made.

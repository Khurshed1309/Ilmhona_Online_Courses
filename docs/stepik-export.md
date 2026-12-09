# Universal public Stepik course exporter

This is an extraction tool, not an importer or deployment. It uses anonymous GET requests to the official REST API, never makes attempts, never accesses author-only step sources and never connects to the database. It rejects courses not explicitly marked public and free. Confirm authorship and permission for third-party content before publishing.

First target: [BEEGEEK — Python advanced (68343)](https://stepik.org/course/68343/syllabus).

## Run locally (Python 3.9+, no additional dependencies)

```sh
python3 scripts/export-stepik.py --self-test
python3 scripts/export-stepik.py 68343 --attribution BEEGEEK --output ~/Downloads/ilmhona-stepik
```

For other courses supply a numeric ID or a Stepik course URL and the verified author credit. Use a new output directory for a repeat snapshot. The exporter refuses to overwrite an existing course folder.

Outputs: stepik_ID.json (public snapshot with the legacy course_id/course/sections/units/lessons/steps layout), source.json.gz (same bytes compressed), report.json (counts, step types, missing IDs, grading/media review queue, SHA-256, attribution and license). Missing objects are reported, not invented. A successful download is not evidence that the content is ready for publication. HTML remains raw and must be sanitized by the importer. The export retains references to media rather than copying media binaries.

## GitHub Actions

A push changing the exporter or its workflow on feat/stepik-course-exporter starts a pilot for 68343. Download stepik-public-course-export from the run's Artifacts section. Artifacts expire after 14 days. Once the workflow is reviewed and present on the default branch, it can also be started via Run workflow with a course ID/URL and attribution. No production deployment is part of this workflow.

## Next steps

Review completeness, license and third-party media; verify public tests and independently create grading keys; then implement a separate generic importer with stable course-specific IDs and a staged database transaction. Do not reuse the 58852-specific seed or publish a new course until verified.

References: https://help.stepik.org/article/64188 and https://help.stepik.org/article/63315.

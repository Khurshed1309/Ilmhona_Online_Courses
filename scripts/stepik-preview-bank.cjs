// Preview deployments consume only revisions approved for their runtime version.
async function previewBank(db, config) {
  const [schema] = await db.$queryRaw`SELECT to_regclass('ilmhona_grading.preview_bank_v2') IS NOT NULL AS ready`;
  if (!schema.ready) return undefined;
  const rows = await db.$queryRaw`
    SELECT step_id, kind, payload FROM ilmhona_grading.preview_bank_v2
    WHERE course_id = ${config.id} AND archive_sha = ${config.archiveDigest}
    ORDER BY step_id`;
  if (!rows.length) return undefined;
  const bank = {version: 1, courseId: config.id, archiveDigest: config.archiveDigest, code: {}, interactions: {}};
  for (const row of rows) {
    if (!['code', 'interactions'].includes(row.kind)) throw new Error('Unknown grading record type');
    bank[row.kind][row.step_id] = row.payload;
  }
  return JSON.stringify(bank);
}
module.exports = { previewBank };

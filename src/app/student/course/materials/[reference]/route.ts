const references = new Map([
  ['source', 'https://stepik.org/course/58852/syllabus'],
  ['advanced-source', 'https://stepik.org/course/68343/syllabus'],
  ['source-license', 'https://help.stepik.org/article/63315'],
  ['authors', 'https://stepik.org/lesson/363346/step/1'],
]);

export async function GET(_request: Request, { params }: { params: Promise<{ reference: string }> }) {
  const url = references.get((await params).reference);
  return url ? Response.redirect(url, 302) : new Response(null, { status: 404 });
}

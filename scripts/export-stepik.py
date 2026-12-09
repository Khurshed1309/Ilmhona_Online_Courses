#!/usr/bin/env python3
"""Export public, openly licensed Stepik materials; never make learner attempts."""
import argparse
from collections import Counter
from datetime import datetime, timezone
import gzip
import hashlib
import json
from pathlib import Path
import re
import sys
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

BASE = 'https://stepik.org'
LICENSE = 'https://creativecommons.org/licenses/by-sa/4.0/'
KINDS = {'text', 'video', 'code', 'choice', 'string', 'number', 'matching',
         'fill-blanks', 'sorting', 'table'}
FIELDS = {
    'courses': ('id', 'title', 'summary', 'description', 'sections', 'authors',
                'language', 'is_public', 'is_paid', 'price', 'slug'),
    'sections': ('id', 'course', 'position', 'title', 'units', 'is_exam'),
    'units': ('id', 'section', 'position', 'lesson'),
    'lessons': ('id', 'title', 'steps', 'is_public', 'canonical_url'),
    'steps': ('id', 'lesson', 'position', 'block'),
}


def course_id(value):
    if re.fullmatch(r'[1-9][0-9]{0,11}', value):
        return int(value)
    parsed = urlsplit(value)
    match = re.fullmatch(r'/course/([1-9][0-9]{0,11})(?:/(?:promo|syllabus|info))?/?', parsed.path)
    if parsed.scheme == 'https' and parsed.netloc in ('stepik.org', 'www.stepik.org') and match:
        return int(match[1])
    raise argparse.ArgumentTypeError('Use a numeric course ID or https://stepik.org/course/ID/syllabus')


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class Client:
    def __init__(self, delay=0.6):
        self.opener = build_opener(NoRedirect)
        self.delay = delay
        self.requests = 0

    def get(self, kind, ids):
        if kind not in FIELDS or not 1 <= len(ids) <= 20:
            raise ValueError('Invalid endpoint or batch size')
        url = BASE + '/api/' + kind + '?' + urlencode([('ids[]', i) for i in ids])
        for attempt in range(3):
            time.sleep(self.delay)
            self.requests += 1
            try:
                req = Request(url, headers={'Accept': 'application/json', 'User-Agent': 'Ilmhona-public-course-export/1.0'})
                with self.opener.open(req, timeout=30) as response:
                    data = json.load(response)
                rows = data[kind]
                if not isinstance(rows, list):
                    raise ValueError('Unexpected API result: ' + kind)
                return rows
            except HTTPError as error:
                if error.code in (403, 404):
                    return []
                if error.code not in (429, 500, 502, 503, 504) or attempt == 2:
                    raise
                retry = error.headers.get('Retry-After', '')
                if error.code == 429 and (not retry.isdecimal() or int(retry) > 60):
                    raise RuntimeError('Rate limit; stop and retry later') from error
                time.sleep(max(2 ** attempt, int(retry) if retry.isdecimal() else 0))
            except (URLError, TimeoutError):
                if attempt == 2:
                    raise
                time.sleep(2 ** attempt)


def unique(values):
    if not isinstance(values, list) or any(type(v) is not int or v <= 0 for v in values):
        raise ValueError('Expected a list of positive Stepik IDs')
    return list(dict.fromkeys(values))


def project(kind, row):
    result = {k: row[k] for k in FIELDS[kind] if k in row}
    if kind == 'steps':
        block = row.get('block')
        if not isinstance(block, dict):
            raise ValueError('Invalid public step block')
        # Keep public presentation fields, not author-only step sources.
        result['block'] = {k: block[k] for k in ('name', 'text', 'options', 'video',
                                                'subtitle_files', 'is_deprecated') if k in block}
    return result


def export(client, cid, credit):
    missing = []
    def load(kind, ids):
        ids = unique(ids)
        result = {}
        for offset in range(0, len(ids), 20):
            batch = ids[offset:offset + 20]
            for row in client.get(kind, batch):
                ident = row.get('id')
                if ident not in batch or ident in result:
                    raise ValueError('Unexpected or duplicate ID in ' + kind)
                result[ident] = project(kind, row)
        for ident in ids:
            if ident not in result:
                missing.append({'kind': kind, 'id': ident, 'reason': 'not_returned_by_public_api'})
        print(f'{kind}: {len(result)}/{len(ids)}', flush=True)
        return [result[i] for i in ids if i in result]

    courses = load('courses', [cid])
    if not courses:
        raise ValueError('Course unavailable')
    course = courses[0]
    if course.get('is_public') is not True or course.get('is_paid') is not False:
        raise ValueError('Only courses explicitly marked public and free are eligible')
    sections = load('sections', course['sections'])
    if any(s.get('course') != cid for s in sections):
        raise ValueError('Section/course mismatch')
    units = load('units', [i for s in sections for i in unique(s['units'])])
    section_ids = {s['id'] for s in sections}
    if any(u.get('section') not in section_ids for u in units):
        raise ValueError('Unit/section mismatch')
    lessons = load('lessons', [u['lesson'] for u in units])
    public_lessons = []
    for lesson in lessons:
        if lesson.get('is_public') is not True:
            missing.append({'kind': 'lessons', 'id': lesson['id'], 'reason': 'not_explicitly_public'})
            # Keep outline, not restricted content.
            lesson['steps'] = []
        else:
            public_lessons.append(lesson)
    steps = load('steps', [i for l in public_lessons for i in unique(l['steps'])])
    owners = {}
    for lesson in public_lessons:
        for pos, ident in enumerate(lesson['steps'], 1):
            if ident in owners:
                raise ValueError('Step belongs to multiple lesson positions')
            owners[ident] = (lesson['id'], pos)
    types, review = Counter(), []
    for step in steps:
        if owners[step['id']] != (step.get('lesson'), step.get('position')):
            raise ValueError('Step/lesson/position mismatch')
        step['source_url'] = f"{BASE}/lesson/{step['lesson']}/step/{step['position']}"
        block = step['block']
        kind = block.get('name') or 'unknown'
        types[kind] += 1
        reasons = []
        if kind not in KINDS:
            reasons.append('unsupported_type_review')
        if kind == 'code':
            options = block.get('options') or {}
            if not options.get('samples'):
                reasons.append('no_public_samples')
            reasons.append('independent_grader_and_runtime_review')
        elif kind not in ('text', 'video'):
            reasons.append('interaction_and_grading_review')
        if kind == 'video':
            reasons.append('media_rights_and_availability_review')
        if reasons:
            review.append({'id': step['id'], 'type': kind, 'url': step['source_url'], 'reasons': reasons})
    source = {'course_id': cid, 'course': course, 'sections': sections, 'units': units,
              'lessons': lessons, 'steps': steps}
    report = {'course_id': cid, 'title': course['title'], 'source_url': f'{BASE}/course/{cid}/syllabus',
              'attribution': credit, 'license': 'CC BY-SA 4.0', 'license_url': LICENSE,
              'license_note': 'Check third-party media rights separately; preserve author credit and mark adaptations.',
              'exported_at': datetime.now(timezone.utc).isoformat(),
              'counts': {'sections': len(sections), 'units': len(units), 'lessons': len(lessons),
                         'public_lessons': len(public_lessons), 'steps': len(steps)},
              'step_types': dict(sorted(types.items())), 'missing': missing,
              'needs_review': review, 'request_count': client.requests,
              'content_ready_for_publication': False}
    return source, report


def write_bundle(output, source, report):
    target = output / f"stepik-{source['course_id']}"
    if target.exists():
        raise FileExistsError(f'{target} already exists; use a new output directory')
    output.mkdir(parents=True, exist_ok=True)
    raw = (json.dumps(source, ensure_ascii=False, sort_keys=True, indent=2) + '\n').encode('utf-8')
    report['source_sha256'] = hashlib.sha256(raw).hexdigest()
    with tempfile.TemporaryDirectory(dir=output) as tmp:
        staging = Path(tmp) / target.name
        staging.mkdir()
        (staging / f"stepik_{source['course_id']}.json").write_bytes(raw)
        (staging / 'source.json.gz').write_bytes(gzip.compress(raw, mtime=0))
        (staging / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        staging.rename(target)
    print(json.dumps({k: report[k] for k in ('course_id', 'counts', 'step_types', 'source_sha256')}, ensure_ascii=False))
    print(f"Missing objects: {len(report['missing'])}; steps to review: {len(report['needs_review'])}")
    return target


def self_test():
    import unittest
    class Fake:
        requests = 0
        def __init__(self, paid=False):
            self.data = {
                'courses': [{'id': 1, 'title': 'Fixture', 'sections': [2], 'is_public': True, 'is_paid': paid}],
                'sections': [{'id': 2, 'course': 1, 'units': [3, 4], 'position': 1}],
                'units': [{'id': 3, 'section': 2, 'lesson': 5}, {'id': 4, 'section': 2, 'lesson': 6}],
                'lessons': [{'id': 5, 'is_public': True, 'steps': [7, 8, 9]}, {'id': 6, 'is_public': False, 'steps': [10]}],
                'steps': [{'id': 7, 'lesson': 5, 'position': 1, 'block': {'name': 'text', 'text': '<p>Example</p>'}},
                          {'id': 8, 'lesson': 5, 'position': 2, 'block': {'name': 'code', 'options': {'samples': []}}},
                          {'id': 10, 'lesson': 6, 'position': 1, 'block': {'name': 'text'}}],
            }
        def get(self, kind, ids):
            self.requests += 1
            if kind == 'steps':
                assert 10 not in ids
            return [r for r in reversed(self.data[kind]) if r['id'] in ids]
    class Tests(unittest.TestCase):
        def test_bundle(self):
            source, report = export(Fake(), 1, 'Fixture author')
            self.assertEqual([s['id'] for s in source['steps']], [7, 8])
            self.assertEqual(source['lessons'][1]['steps'], [])
            self.assertEqual(len(report['missing']), 2)
            self.assertEqual(report['needs_review'][0]['id'], 8)
            self.assertFalse(report['content_ready_for_publication'])
            with tempfile.TemporaryDirectory() as folder:
                target = write_bundle(Path(folder), source, report)
                raw = (target / 'stepik_1.json').read_bytes()
                self.assertEqual(gzip.decompress((target / 'source.json.gz').read_bytes()), raw)
                self.assertEqual(report['source_sha256'], hashlib.sha256(raw).hexdigest())
                with self.assertRaises(FileExistsError):
                    write_bundle(Path(folder), source, report)
        def test_paid(self):
            with self.assertRaises(ValueError):
                export(Fake(paid=True), 1, 'Fixture author')
        def test_id(self):
            self.assertEqual(course_id('68343'), 68343)
            self.assertEqual(course_id('https://stepik.org/course/68343/syllabus?x=1'), 68343)
            with self.assertRaises(argparse.ArgumentTypeError):
                course_id('https://other.example/course/68343')
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(Tests)
    return 0 if unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful() else 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('course', type=course_id, nargs='?')
    parser.add_argument('--attribution', help='Author or organization credit; verify reuse rights before export')
    parser.add_argument('--output', type=Path, default=Path('stepik-exports'))
    parser.add_argument('--self-test', action='store_true')
    args = parser.parse_args()
    if args.self_test:
        return self_test()
    if args.course is None or not args.attribution or not args.attribution.strip():
        parser.error('Course and verified --attribution are required')
    try:
        source, report = export(Client(), args.course, args.attribution.strip())
        write_bundle(args.output, source, report)
        return 0
    except (OSError, ValueError, KeyError, RuntimeError) as exc:
        print(f'Export stopped: {exc}', file=sys.stderr)
        return 1


if __name__ == '__main__':
    sys.exit(main())

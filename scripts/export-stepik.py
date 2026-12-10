#!/usr/bin/env python3
"""Export public Stepik course content; Python 3.9+, standard library only."""
import argparse, collections, gzip, hashlib, json, re, sys, time
from email.utils import parsedate_to_datetime
from urllib.parse import urlparse
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlencode
from urllib.error import HTTPError, URLError

BASE = 'https://stepik.org/api/'

FIELDS = {
    'courses': ('id', 'title', 'owner', 'authors', 'is_public', 'is_paid', 'sections', 'update_date'),
    'sections': ('id', 'position', 'title', 'units', 'is_exam', 'exam_duration_minutes', 'is_active'),
    'units': ('id', 'position', 'section', 'lesson', 'title'),
    'lessons': ('id', 'title', 'is_public', 'canonical_url', 'steps', 'time_to_complete'),
    'steps': ('id', 'lesson', 'position', 'worth', 'is_enabled', 'block'),
    'users': ('id', 'full_name'),
}
BLOCK_FIELDS = ('name', 'text', 'options', 'video', 'subtitle_files')
OPTION_FIELDS = ('is_multiple_choice', 'samples', 'code_templates', 'execution_time_limit',
                 'execution_memory_limit', 'limits', 'is_run_user_code_allowed',
                 'code_templates_header_lines_count', 'code_templates_footer_lines_count')
LABEL_FIELDS = ('options', 'choices', 'pairs', 'rows', 'columns', 'items', 'segments')

def public_labels(value):
    if isinstance(value, str):
        return value
    if isinstance(value, list):
        return [item for part in value if (item := public_labels(part)) is not None]
    if isinstance(value, dict):
        labels = {key: value[key] for key in ('text', 'label', 'prompt') if isinstance(value.get(key), str)}
        return labels or None
    return None

def public_record(kind, row):
    record = {key: row[key] for key in FIELDS[kind] if key in row}
    if kind == 'steps' and isinstance(record.get('block'), dict):
        block = {key: record['block'][key] for key in BLOCK_FIELDS if key in record['block']}
        if isinstance(block.get('options'), dict):
            original = block['options']
            block['options'] = {key: original[key] for key in OPTION_FIELDS if key in original}
            for key in LABEL_FIELDS:
                if key in original and (labels := public_labels(original[key])) is not None:
                    block['options'][key] = labels
        record['block'] = block
    return record

CACHE = None

def write_atomic(path, content):
    temporary = path.with_suffix(path.suffix + '.tmp')
    temporary.write_bytes(content)
    temporary.replace(path)

def fetch(kind, query='', suffix=''):
    url = BASE + kind + suffix + ('?' + query if query else '')
    cached = CACHE / (hashlib.sha256(url.encode()).hexdigest() + '.json')
    if cached.exists():
        try:
            data = json.loads(cached.read_bytes())
            return {kind: [public_record(kind, row) for row in data[kind]], "meta": data["meta"]}
        except (UnicodeError, ValueError):
            pass
    for attempt in range(5):
        delay = 2 ** attempt
        try:
            with urlopen(Request(url, headers={'Accept':'application/json','User-Agent':'Ilmhona-course-export/1.0'}), timeout=45) as response:
                data = json.load(response)
            if not isinstance(data, dict) or not isinstance(data.get(kind), list):
                raise RuntimeError(f'Unexpected API envelope: {kind}')
            data = {kind: [public_record(kind, row) for row in data[kind]], 'meta': {'has_next': bool(data.get('meta', {}).get('has_next'))}}
            write_atomic(cached, json.dumps(data, ensure_ascii=False).encode())
            time.sleep(.25)
            return data
        except HTTPError as exc:
            if exc.code in (401,403,404):
                return None
            if (exc.code != 429 and exc.code < 500) or attempt == 4:
                raise
            retry_after = exc.headers.get('Retry-After')
            if retry_after:
                try:
                    seconds = float(retry_after)
                except ValueError:
                    try:
                        seconds = parsedate_to_datetime(retry_after).timestamp() - time.time()
                    except (ValueError, TypeError):
                        seconds = 0
                delay = max(delay, seconds)
        except (URLError, TimeoutError):
            if attempt == 4:
                raise
        time.sleep(delay)

def many(kind, ids, missing):
    ids = list(dict.fromkeys(ids)); result = {}
    for offset in range(0, len(ids), 20):
        batch = ids[offset:offset+20]; page = 1
        while True:
            query = urlencode([('ids[]', i) for i in batch]+[('page',page)])
            data = fetch(kind,query)
            if data is None: break
            for row in data.get(kind,[]):
                if row.get('id') in batch: result[row['id']] = row
            if not data.get('meta',{}).get('has_next'): break
            page += 1
            if page > 100: raise RuntimeError('Unexpected pagination')
        for i in batch:
            if i not in result: missing.append({'kind':kind,'id':i})
        print(f'{kind}: {min(offset+20,len(ids))}/{len(ids)}', flush=True)
    return [result[i] for i in ids if i in result]

def export(course_id):
    missing=[]
    data=fetch('courses',suffix=f'/{course_id}')
    rows=(data or {}).get('courses',[])
    if len(rows)!=1 or rows[0].get('id')!=course_id: raise RuntimeError('Course inaccessible or not found')
    course=rows[0]
    if course.get('is_paid') is not False or course.get('is_public') is not True:
        raise RuntimeError('Only explicitly public, free courses are supported.')
    sections=many('sections',course.get('sections',[]),missing)
    units=many('units',[i for s in sections for i in s.get('units',[])],missing)
    lessons=many('lessons',[u['lesson'] for u in units],missing)
    public=[l for l in lessons if l.get('is_public') is True]
    for l in lessons:
        if l.get('is_public') is not True: missing.append({'kind':'nonpublic-lesson','id':l['id']})
    steps=many('steps',[i for l in public for i in l.get('steps',[])],missing)
    for s in steps:
        s['source_url']=f"https://stepik.org/lesson/{s['lesson']}/step/{s['position']}"
    for l in lessons: l.setdefault('canonical_url',f"https://stepik.org/lesson/{l['id']}")
    # Store only requested public objects, not side-loaded account data.
    authors = many('users', course.get('authors') or ([course['owner']] if course.get('owner') else []), missing)
    authors = [{k: author[k] for k in ('id', 'full_name') if k in author} for author in authors]
    source=dict(format_version=1, authors=authors, course_id=course_id,course=course,sections=sections,units=units,lessons=lessons,steps=steps)
    kinds=collections.Counter(s.get('block',{}).get('name','unknown') for s in steps)
    review=[]
    unsupported=[]
    supported={'text','video','code','choice','string','number','matching','fill-blanks','sorting','table'}
    for s in steps:
        b=s.get('block',{}); kind=b.get('name','unknown'); options=b.get('options') or {}
        if kind not in supported:
            unsupported.append(dict(id=s['id'],kind=kind,url=s['source_url']))
        if kind not in ('text','video'):
            review.append(dict(id=s['id'],kind=kind,url=s['source_url'],public_samples=len(options.get('samples') or []),public_option_fields=[key for key in LABEL_FIELDS if options.get(key)],status='grading-review-required'))
    report=dict(course_id=course_id,title=course.get('title'),source_url=f'https://stepik.org/course/{course_id}/syllabus',license_review='CC BY-SA 4.0 for applicable public free content; verify third-party assets and attribution',counts=dict(sections=len(sections),units=len(units),lessons=len(lessons),steps=len(steps)),step_types=dict(kinds),missing=missing,unsupported=unsupported,authors=authors,grading_review=review)
    return source,report

def course_id(value):
    if re.fullmatch(r'[1-9][0-9]*', value):
        return int(value)
    url = urlparse(value)
    match = re.fullmatch(r'/course/([1-9][0-9]*)(?:/[^?#]*)?', url.path)
    if url.scheme == 'https' and url.netloc == 'stepik.org' and match:
        return int(match[1])
    raise ValueError('Use a numeric ID or an official https://stepik.org/course/ID URL')

def main():
    global CACHE
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('course')
    parser.add_argument('--output', type=Path, default=Path('stepik-exports'))
    parser.add_argument('--refresh', action='store_true', help='Use a fresh API cache')
    args = parser.parse_args()
    try:
        identifier = course_id(args.course)
    except ValueError as exc:
        parser.error(str(exc))
    target = args.output / str(identifier)
    CACHE = target / (f'.cache-{time.time_ns()}' if args.refresh else '.cache')
    CACHE.mkdir(parents=True, exist_ok=True)
    source, report = export(identifier)
    raw = (json.dumps(source, ensure_ascii=False, separators=(',', ':'))+'\n').encode()
    archive = gzip.compress(raw, mtime=0)
    report['sourceDigest'] = hashlib.sha256(raw).hexdigest()
    report['archiveDigest'] = hashlib.sha256(archive).hexdigest()
    write_atomic(target/'source.json.gz', archive)
    write_atomic(target/'source.json', raw)
    write_atomic(target/'report.json', (json.dumps(report, ensure_ascii=False, indent=2)+'\n').encode())
    print(json.dumps(report['counts'], ensure_ascii=False))
    print(f'Saved to {target}; unresolved objects: {len(report["missing"])}')

if __name__ == '__main__':
    try:
        main()
    except (RuntimeError, HTTPError, URLError, TimeoutError) as error:
        sys.exit(str(error))

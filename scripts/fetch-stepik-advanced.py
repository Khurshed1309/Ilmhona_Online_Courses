import concurrent.futures
import gzip
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

COURSE = 68343
BASE = 'https://stepik.org/api/'
def request(kind, ids):
    query = urllib.parse.urlencode([('ids[]', key) for key in ids])
    target = urllib.request.Request(BASE + kind + '?' + query, headers={'Accept':'application/json','User-Agent':'Ilmhona educational curriculum import'})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(target,timeout=22) as res:
                return json.load(res)[kind]
        except urllib.error.HTTPError as e:
            if attempt == 3 or e.code not in {429,500,502,503,504}:
                raise
            time.sleep(max(int(e.headers.get('Retry-After', '0')), 2 ** attempt))
        except (urllib.error.URLError, TimeoutError):
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)
    raise AssertionError('unreachable')

def fetch(kind, ids, fields):
    unique = list(dict.fromkeys(ids))
    batches = [unique[i:i+25] for i in range(0, len(unique), 25)]
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        parts = list(pool.map(lambda b: request(kind,b), batches))
    rows = {r['id']:{k:r[k] for k in fields if k in r} for p in parts for r in p}
    print(kind, 'received',len(rows),'of',len(unique),flush=True)
    return [rows[k] for k in unique if k in rows]

[course] = fetch('courses',[COURSE],['id','title','owner','authors','is_public','is_paid','sections','update_date'])
assert course['is_public'] and not course['is_paid']
sections = fetch('sections',course['sections'],['id','position','title','units','is_exam','exam_duration_minutes','is_active'])
units = fetch('units',[i for s in sections for i in s['units']],['id','position','section','lesson','title'])
lessons = fetch('lessons',[u['lesson'] for u in units],['id','title','is_public','canonical_url','steps','time_to_complete'])
steps = fetch('steps',[i for l in lessons if l['is_public'] for i in l['steps']],['id','lesson','position','worth','is_enabled','block'])
people = fetch('users',course['authors'],['id','full_name'])
for step in steps:
    block = step['block']
    step['block'] = {k: block[k] for k in ('name','text','options','video','subtitle_files') if k in block}
result = {'course':course,'sections':sections,'units':units,'lessons':lessons,'steps':steps,'authors':people}
with open(sys.argv[1],'wb') as out:
    out.write(gzip.compress((json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n').encode(),mtime=0))

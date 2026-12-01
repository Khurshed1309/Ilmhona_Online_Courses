"""Extract examples verbatim for verification in Ilmhona's WASI Python."""
import gzip
import html
import json
import re
import string
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'src/data/stepik-58852'
source = json.loads(gzip.decompress((ROOT / 'source.json.gz').read_bytes()))
blocks = {step['id']: step['block'] for step in source['steps']}
counting = {968125: ('splitlines', ''), 8360465: ('exact-lines','Python🐍'),
            8360466: ('exact-lines','Go'), 8360467: ('occurrences','7')}
manual = {
    1099180: ('i = 5\nhits = 0\nwhile i <= 11:\n    hits += 1\n    i += 1\nassert hits == 7\nprint(11)', ''),
    1099181: ('i = 4\nhits = 0\nwhile i <= 10:\n    hits += 1\n    i += 1\nassert hits == 7\nprint(4)', ''),
    1056433: ('''from collections import defaultdict
from itertools import combinations_with_replacement
power = {n: n**5 for n in range(1, 151)}
pairs = defaultdict(list)
for a, b in combinations_with_replacement(power, 2):
    pairs[power[a]+power[b]].append((a,b))
sums = set()
for e in power:
    for ab, small in pairs.items():
        if ab * 2 > power[e]:
            continue
        for a, b in small:
            for c, d in pairs.get(power[e]-ab, ()):
                if b <= c < e and d < e:
                    sums.add(a+b+c+d+e)
assert sums == {498}
print(*sums)''', ''),
    1309276: ('print(int("111111",2))',''),
    1309275: ('print(int("1AF2",16))',''),
    1309823: ('bases=[b for b in range(9,100) if 8*b+8==(3*b+2)+(2*b+2)+(b+6)+(b+7)]\nassert len(bases)==1\nprint(*bases)',''),
    1309658: ('print(bin(513)[2:])',''),
    1309656: ('print(hex(1000)[2:].upper())',''),
}

def pre(text):
    matches = re.findall(r'<pre[^>]*>\s*<code(?: class="([^"]*)")?[^>]*>(.*?)</code>\s*</pre>', text, re.S)
    return [(language, html.unescape(value)) for language, value in matches]

records = {}
for key, block in blocks.items():
    kind = block['name']
    if kind not in {'number', 'string'}:
        continue
    snippets = pre(block['text'])
    if key in manual:
        code, stdin = manual[key]
    elif key in (1306985,1306986,1306991,1306992,1306990):
        shift = {1306985:10,1306986:17,1306991:-7,1306992:-25,1306990:-22}[key]
        alphabet = 'абвгдежзийклмнопрстуфхцчшщъыьэюя' if key in (1306985,1306991) else string.ascii_lowercase
        alphabet += alphabet.upper()
        letters = len(alphabet)//2
        rotated = ''.join(alphabet[offset+(index+shift)%letters] for offset in (0,letters) for index in range(letters))
        code, stdin = f'print(input().translate(str.maketrans({alphabet!r}, {rotated!r})))', snippets[0][1]
    else:
        python = [value for language, value in snippets if language == 'language-python']
        assert len(python) == 1, (key, snippets)
        code = python[0]
        stdin = next((value for language, value in snippets if language == 'language-no-highlight'), '') if 'input()' in code else ''
        if key == 1203061:
            code += '\nprint_number(2, 3, 11)'
    record = {'kind':kind,'code':code,'stdin':stdin}
    if key in counting:
        record['operation'], record['needle'] = counting[key]
    if key == 1309658:
        record['comparison'] = 'literal'
    if key == 1309656:
        record['comparison'] = 'hexadecimal'
    records[key] = record
(ROOT / 'short-answer-verification.json').write_text(json.dumps(records, ensure_ascii=False, indent=2) + '\n')

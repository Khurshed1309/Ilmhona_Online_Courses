"""Rebuild hidden vectors from independently selected Ilmhona boundary inputs."""
import gzip
import json
import re
import subprocess
import sys
import textwrap
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'src' / 'data' / 'stepik-58852'
source = json.loads(gzip.decompress((ROOT / 'source.json.gz').read_bytes()))
blocks = {step['id']: step['block'] for step in source['steps']}
records = {}
parts = re.split(r'^@(\d+) (\[[^\n]*\])([^\n]*)\n',
                 (ROOT / 'expanded-solutions.txt').read_text(), flags=re.M)
for key, raw_inputs, raw_tags, body in zip(parts[1::4], parts[2::4], parts[3::4], parts[4::4]):
    options = blocks[int(key)]['options']
    assert key not in records
    tags = raw_tags.split()
    code = body.rstrip() + '\n'
    rules = []
    if 'sample_exact' in tags:
        code = f'print({options["samples"][0][1]!r})\n'
    if 'body' in tags:
        template = next(options['code_templates'][name] for name in ('python3.10', 'python3.12', 'python3')
                        if options['code_templates'].get(name))
        name = re.search(r'^def (\w+)', template, flags=re.M)[1]
        rules.append('function:' + name)
        assert template.count('    pass') == 1
        code = template.replace('    pass', textwrap.indent(code.rstrip(), '    '), 1)
        if 'eval(input())' in code:
            code = 'from ast import literal_eval\n' + code.replace('eval(input())', 'literal_eval(input())')
    rules.extend(tag for tag in tags if tag.startswith('function:') or tag in {'for1','for3','continue','listcomp','slice','format','fstring','base','nested-for','nested-while'})
    tests = []
    for supplied in json.loads(raw_inputs):
        run = subprocess.run([sys.executable, '-I', '-c', code], text=True, capture_output=True,
                             input=supplied + '\n', timeout=4, check=True)
        tests.append([supplied, run.stdout.removesuffix('\n')])
    records[key] = {'solution': code, 'tests': tests}
    if rules:
        records[key]['rules'] = rules
    if 'numeric' in tags:
        records[key]['numeric'] = True
    if 'unordered' in tags:
        records[key]['unordered'] = True

(ROOT / 'expanded-graders.json').write_text(json.dumps(records, ensure_ascii=False, indent=2) + '\n')

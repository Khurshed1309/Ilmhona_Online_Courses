"""Build the Ilmhona exercise supplement from the pinned Stepik export."""
import ast
import collections
import gzip
import hashlib
import json
import random
import re
import subprocess
import sys
import textwrap
from html.parser import HTMLParser
from pathlib import Path

from stepik_interaction_content import CHOICES, STRUCTURED, SURVEYS, ASSUMPTIONS, RANGE_CALLS, OUTPUT_DISTRACTORS, FILL

ROOT = Path(__file__).resolve().parents[1] / 'src/data/stepik-58852'
TYPES = {'choice': 306, 'matching': 24, 'fill-blanks': 14, 'sorting': 13, 'table': 6}


class Material(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.blocks = []
        self.block = None
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        if tag == 'pre':
            self.block = []
        elif tag == 'br' and self.block is not None:
            self.block.append('\n')

    def handle_endtag(self, tag):
        if tag == 'pre' and self.block is not None:
            self.blocks.append(textwrap.dedent(''.join(self.block).replace('\xa0', ' ')).strip('\n'))
            self.block = None

    def handle_data(self, text):
        if self.block is not None:
            self.block.append(text)


# Run the exact example, with a bounded stdout buffer for endless beginner loops.
HARNESS = """
import sys
class OutputLimit(Exception): pass
write = sys.stdout.write
count = 0
def bounded(text):
    global count
    count += len(text)
    if count > 12000:
        raise OutputLimit()
    return write(text)
sys.stdout.write = bounded
exec(compile(sys.argv[1], '<lesson>', 'exec'), {'__name__': '__main__'})
"""


def execute(code, input_data=''):
    try:
        ast.parse(code, feature_version=(3, 11))
    except IndentationError:
        return 'Ошибка: IndentationError'
    except SyntaxError:
        return 'Ошибка: SyntaxError'
    try:
        result = subprocess.run([sys.executable, '-I', '-c', HARNESS, code], input=input_data + '\n',
                                capture_output=True, text=True, timeout=0.5, check=False)
    except subprocess.TimeoutExpired:
        return 'Цикл не завершится.'
    if result.returncode:
        error = result.stderr.strip().splitlines()[-1].split(':')[0]
        if error == 'OutputLimit':
            return 'Цикл не завершится.'
        assert error != 'EOFError', (code, input_data)
        return 'Ошибка: ' + error
    return result.stdout.removesuffix('\n') if result.stdout != '\n' else 'Одна пустая строка.'


def shuffled(values, rng):
    result = list(dict.fromkeys(values))
    rng.shuffle(result)
    return result


def choice(correct, distractors, multiple, rng):
    options = shuffled([*correct, *distractors], rng)
    assert correct and len(options) >= 2 and (multiple or len(correct) == 1)
    assert set(correct).isdisjoint(distractors), (correct, distractors)
    return {'options': options, 'multiple': multiple}, [[options.index(value) for value in correct]]


def variants(code, stdin, correct):
    """Probe single concept mistakes in executable examples."""
    try:
        tree = ast.parse(code)
    except SyntaxError:
        tree = None
    if tree:
        operators = {ast.Add: [ast.Sub, ast.Mult], ast.Sub: [ast.Add],
                     ast.Mult: [ast.Add], ast.Div: [ast.FloorDiv], ast.FloorDiv: [ast.Div, ast.Mod],
                     ast.Mod: [ast.FloorDiv], ast.Pow: [ast.Mult],
                     ast.Lt: [ast.LtE, ast.Gt], ast.Gt: [ast.GtE, ast.Lt],
                     ast.LtE: [ast.Lt], ast.GtE: [ast.Gt], ast.Eq: [ast.NotEq],
                     ast.NotEq: [ast.Eq], ast.In: [ast.NotIn], ast.NotIn: [ast.In],
                     ast.And: [ast.Or], ast.Or: [ast.And]}
        for node in ast.walk(tree):
            changes = []
            if isinstance(node, ast.BinOp | ast.BoolOp):
                changes.extend((node, 'op', cls()) for cls in operators.get(type(node.op), []))
            elif isinstance(node, ast.Compare):
                for index, op in enumerate(node.ops):
                    for cls in operators.get(type(op), []):
                        changes.append((node, 'ops', node.ops[:index] + [cls()] + node.ops[index + 1:]))
            elif isinstance(node, ast.Call):
                for keyword in node.keywords:
                    if keyword.arg in ('sep', 'end', 'reverse'):
                        changes.append((node, 'keywords', [item for item in node.keywords if item is not keyword]))
                if isinstance(node.func, ast.Name) and node.func.id == 'range':
                    stop = min(len(node.args) - 1, 1)
                    for delta in (1, -1):
                        if stop >= 0:
                            args = node.args[:]
                            args[stop] = ast.BinOp(args[stop], ast.Add(), ast.Constant(delta))
                            changes.append((node, 'args', args))
            elif isinstance(node, ast.Subscript) and isinstance(node.slice, ast.Constant) and type(node.slice.value) is int:
                changes.extend((node, 'slice', ast.Constant(node.slice.value + offset)) for offset in (-1, 1))
            elif isinstance(node, ast.Slice):
                for field in ('lower', 'upper'):
                    value = getattr(node, field)
                    if isinstance(value, ast.Constant) and type(value.value) is int:
                        changes.extend((node, field, ast.Constant(value.value + delta)) for delta in (-1, 1))
            for target, field, replacement in changes:
                original = getattr(target, field)
                setattr(target, field, replacement)
                changed = ast.unparse(tree)
                setattr(target, field, original)
                try:
                    value = execute(changed, stdin)
                except AssertionError:
                    continue
                if value != correct and len(value) < 550 and value != 'Цикл не завершится.':
                    yield value or 'Вывода нет.'
    lines = correct.splitlines()
    if len(lines) > 1:
        yield '\n'.join(lines[::-1])
        yield '\n'.join(lines[:-1])
        yield '\n'.join(lines[1:])
        yield ' '.join(lines)
    # A branch skipped or evaluated independently is a common prediction.
    if tree:
        for node in ast.walk(tree):
            if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id == 'print':
                if len(node.args) == 1 and isinstance(node.args[0], ast.Constant) and isinstance(node.args[0].value, str):
                    yield node.args[0].value
    if re.fullmatch(r'-?\d+(\.\d+)?', correct):
        number = float(correct) if '.' in correct else int(correct)
        for value in (number + 1, number - 1, 0, -number):
            yield str(value)
    if 'True' in correct or 'False' in correct:
        yield correct.replace('True', '\0').replace('False', 'True').replace('\0', 'False')
    if correct.startswith('Ошибка:'):
        # Interpret the data as valid, confusing a failed conversion with a successful one.
        for value in re.findall(r"""['"](-?[0-9]+(?:\.[0-9]+)?)""", code):
            yield value
        yield 'Вывода нет.'
        yield 'Ошибка: TypeError'
    try:
        sequence = ast.literal_eval(correct)
    except (SyntaxError, ValueError):
        sequence = None
    if isinstance(sequence, list) and sequence:
        yield repr(sequence[::-1])
        yield repr(sequence[:-1])
        yield repr(sequence[1:])
        yield repr(sequence + sequence[-1:])
    if len(lines) == 1 and not correct.startswith('Ошибка:') and not isinstance(sequence, list):
        if re.search(r'\d', correct):
            yield re.sub(r'\d+', lambda m: str(int(m[0]) + 1), correct, count=1)
        if ' ' in correct.strip():
            yield correct.strip().split()[0]
        yield correct.strip()
    yield 'Вывода нет.'
    yield 'Ошибка: NameError'
    yield 'Ошибка: TypeError'


def output_choice(blocks, rng, source_id):
    code, *other = blocks
    stdin = other[0] if other else ''
    # Python 3.12 changed the grammar for quote reuse inside f-strings.
    correct = 'Ошибка: SyntaxError' if source_id == 5249871 else execute(code, stdin)
    if source_id in OUTPUT_DISTRACTORS:
        return choice([correct], OUTPUT_DISTRACTORS[source_id], False, rng)
    if source_id in {1017205, 1039635, 1039630, 1040633}:
        if correct != 'Цикл не завершится.':
            correct = str(len(correct.splitlines()))
        if source_id == 1017205:
            return choice([correct], ['4', '6', '1'], False, rng)
        return choice([correct], [v for v in ['0', '1', '9', '10', 'Цикл не завершится.'] if v != correct][:3], False, rng)
    display = correct or 'Вывода нет.'
    if display == 'Цикл не завершится.':
        return choice([display], ['Вывода нет, программа завершится.', '1', '3'], False, rng)
    wrong = []
    for value in variants(code, stdin, correct):
        if value and value != display and value not in wrong:
            wrong.append(value)
        if len(wrong) == 3:
            break
    return choice([display], wrong, False, rng)


def matching(pairs, rng):
    prompts, values = zip(*pairs)
    options = shuffled(values, rng)
    assert len(set(prompts)) == len(prompts) and len(options) >= 2
    return {'prompts': prompts, 'options': options}, [[options.index(value) for value in values]]


def sorting(ordered, rng):
    assert len(set(ordered)) == len(ordered)
    options = shuffled(ordered, rng)
    if options == ordered:
        options = options[1:] + options[:1]
    return {'options': options}, [[options.index(value) for value in ordered]]


def table(rows, columns):
    prompts, keys = zip(*rows)
    assert len(set(prompts)) == len(prompts) and len(set(columns)) == len(columns)
    return {'rows': prompts, 'columns': columns, 'multiple': False}, [[[columns.index(key)] for key in keys]]


def blanks(template, keys, wrong, rng):
    assert template.count('___') == len(keys) == len(wrong)
    return {'segments': template.split('___'), 'options': [shuffled([key, *group], rng) if group else []
            for key, group in zip(keys, wrong)]}, [list(keys)]


def evaluated(expressions, setup=''):
    values = execute(setup + '\n' + '\n'.join(f'print(repr({expr}))' for expr in expressions)).splitlines()
    assert len(values) == len(expressions)
    return list(zip(expressions, values))


def source_choice(source_id, blocks, rng):
    if source_id in RANGE_CALLS:
        start, stop, step = RANGE_CALLS[source_id]
        options = [list(range(start, stop, step)), list(range(start, stop + step, step)),
                   list(range(start + step, stop, step)), list(range(start, stop, 1 if step < 0 else step + 1))]
        return choice([str(options[0])], [str(value) for value in options[1:] if value != options[0]], False, rng)
    if source_id in {8231581, 8231583, 8360494, 8503331, 7989109, 8034047}:
        good, bad = [], []
        for i, block in enumerate(blocks, 1):
            try:
                compile(block.replace('...', 'True'), '<fragment>', 'exec')
                good.append(f'Фрагмент {i}')
            except SyntaxError:
                bad.append(f'Фрагмент {i}')
        if source_id == 8503331:
            good, bad = bad, good
        return choice(good, bad, True, rng)
    if source_id in {1006242, 1247400}:
        good, bad = [], []
        for i, block in enumerate(blocks, 1):
            if source_id == 1006242:
                correct = all(execute(f'i = {n}\n' + block) == f'{n} ' + ('чётное' if n % 2 == 0 else 'нечётное') for n in range(-4, 5))
            else:
                correct = execute(block).startswith('Ошибка:')
            (good if correct else bad).append(f'Фрагмент {i}')
        return choice(good, bad, True, rng)
    return None


def verify_authored_code(original):
    by_id = {step['id']: Material(step['block']['text']).blocks for step in original['steps']
             if step['block']['name'] == 'choice'}
    for source_id, evaluate in {
        5448836: lambda candidate: execute(candidate) == by_id[5448836][0],
        1092736: lambda candidate: execute('s = ' + candidate + '\n' + by_id[1092736][0]) == 'YES',
        7845625: lambda candidate: execute('print(type(' + candidate + ') is list and ' + candidate + ' == [])') == 'True',
        7953161: lambda candidate: execute('print(' + candidate + ')') == '[1, 3, 5, 7]',
        7953199: lambda candidate: execute('print(' + candidate + ')') == '[0, 2, 4, 6]',
    }.items():
        correct, incorrect = CHOICES[source_id]
        assert all(evaluate(candidate) for candidate in correct), source_id
        assert not any(evaluate(candidate) for candidate in incorrect), source_id
    for source_id in (5445078, 1198208, 1017604, 1017607, 1017609):
        correct, incorrect = CHOICES[source_id]
        def compiles(candidate):
            try:
                ast.parse(candidate + ' = 1' if source_id in (5445078, 1198208) else candidate)
                return True
            except SyntaxError:
                return False
        assert all(compiles(candidate) for candidate in correct), source_id
        assert not any(compiles(candidate) for candidate in incorrect), source_id

    for source_id, trials in {
        8428877: [('', '6')],
        8932888: [('3\n1\n-1\n0', 'положительное\nотрицательное\nноль')],
        8932891: [('3\n12345\n123456\n1234567', '13'), ('1\n', '0')],
        8932889: [('python\nPython', 'Неверно! Попробуйте еще раз.\nМолодец! Вы получили 5 баллов за задачу!'),
                  ('Python', 'Молодец! Вы получили 5 баллов за задачу!')],
        8932890: [('1', '1'), ('6', '2\n4\n6'), ('5', '1\n3\n5')],
        5688450: [('', 'one-two-three')],
        1191564: [('', '[8, 9, 3]')],
    }.items():
        template, keys, _, _ = FILL[source_id]
        code = ''.join(
            part + (keys[index] if index < len(keys) else '') for index, part in enumerate(template.split('___')))
        for input_data, expected in trials:
            assert execute(code, input_data) == expected, (source_id, input_data)


def build(raw):
    original = json.loads(raw)
    verify_authored_code(original)
    records = {}
    counts = collections.Counter()
    for step in original['steps']:
        source_id = step['id']
        block = step['block']
        kind = block['name']
        if kind not in TYPES:
            continue
        multiple = bool(block['options'].get('is_multiple_choice'))
        blocks = Material(block['text']).blocks
        rng = random.Random(source_id)
        survey = source_id in SURVEYS
        prompt = ASSUMPTIONS.get(source_id)
        replacement = None
        if survey:
            replacement, options = SURVEYS[source_id]
            task, accepted = {'options': options, 'multiple': multiple}, []
        elif source_id in CHOICES:
            good, bad = CHOICES[source_id]
            task, accepted = choice(good, bad, multiple, rng)
        elif kind == 'choice':
            detected = source_choice(source_id, blocks, rng)
            if detected:
                task, accepted = detected
                if blocks:
                    prompt = 'Фрагменты пронумерованы сверху вниз.'
            else:
                if multiple:
                    raise ValueError(f'Отсутствуют варианты задания {source_id}')
                try:
                    task, accepted = output_choice(blocks, rng, source_id)
                except (ValueError, AssertionError) as error:
                    raise ValueError(f'Не удалось проверить пример {source_id}') from error
        else:
            task, accepted, replacement = structured(source_id, kind, blocks, rng)
        records[str(source_id)] = {
            'interaction': {'kind': kind, **task}, 'accepted': accepted,
            'gradingOrigin': 'ilmhona', 'materialOrigin': 'ilmhona',
        }
        if survey:
            records[str(source_id)]['survey'] = True
        if replacement:
            records[str(source_id)]['replacement'] = replacement
        if prompt:
            records[str(source_id)]['conditionAddendum'] = prompt
        counts[kind] += 1
    assert counts == TYPES, counts
    return {'sourceDigest': hashlib.sha256(raw).hexdigest(), 'interactions': records}


def structured(source_id, kind, blocks, rng):
    from stepik_interaction_content import contextual
    data = STRUCTURED.get(source_id)
    replacement = None
    if data is None:
        data, replacement = contextual(source_id, kind, blocks, execute, evaluated)
    if kind == 'matching':
        task, accepted = matching(data, rng)
    elif kind == 'sorting':
        task, accepted = sorting(data, rng)
    elif kind == 'table':
        task, accepted = table(*data)
    else:
        task, accepted = blanks(*data, rng)
    return task, accepted, replacement


COUNT_QUESTIONS = {1017205, 1039635, 1039630, 1040633}


def runtime_cases(raw):
    bank = json.loads((ROOT / 'ilmhona-interactions.json').read_bytes())['interactions']
    cases = []
    for step in json.loads(raw)['steps']:
        step_id = step['id']
        record = bank.get(str(step_id))
        if not record or record['interaction']['kind'] != 'choice' or record.get('survey'):
            continue
        task = record['interaction']
        blocks = Material(step['block']['text']).blocks
        if task['multiple'] or not blocks or step_id in CHOICES:
            continue
        [[key]] = record['accepted']
        cases.append([step_id, blocks[0], blocks[1] if len(blocks) > 1 else '',
                      task['options'][key], step_id in COUNT_QUESTIONS])
    return cases


if __name__ == '__main__':
    raw = gzip.decompress((ROOT / 'source.json.gz').read_bytes())
    if '--runtime-cases' in sys.argv:
        print(json.dumps(runtime_cases(raw), ensure_ascii=False))
        sys.exit()
    supplement = build(raw)
    generated = json.dumps(supplement, ensure_ascii=False, indent=2) + '\n'
    path = ROOT / 'ilmhona-interactions.json'
    if '--check' in sys.argv:
        assert path.read_text() == generated, 'Пересоберите пакет интерактивных шагов'
    else:
        path.write_text(generated)
    print(f"Проверено {len(supplement['interactions'])} интерактивных шагов")

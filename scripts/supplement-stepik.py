"""Prepare a private ID-indexed supplement without making learner attempts."""
import argparse
import getpass
import gzip
import hashlib
import json
import os
from pathlib import Path
import time
from urllib.error import HTTPError
from urllib.request import Request, build_opener, HTTPRedirectHandler

KINDS = {'choice', 'matching', 'fill-blanks', 'sorting', 'table'}
ROOT = Path(__file__).resolve().parents[1] / 'src' / 'data' / 'stepik-58852'


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def load_source(path):
    data = path.read_bytes()
    raw = gzip.decompress(data) if data.startswith(b'\x1f\x8b') else data
    source = json.loads(raw)
    if source.get('course_id') != 58852:
        raise ValueError('Ожидается исходная выгрузка Stepik 58852')
    return hashlib.sha256(raw).hexdigest(), {
        step['id']: step for step in source['steps'] if step['block']['name'] in KINDS
    }


def save(path, value):
    os.umask(0o077)
    with path.open('x', encoding='utf-8') as stream:
        json.dump(value, stream, ensure_ascii=False, indent=2)
        stream.write('\n')


def make_skeleton(step):
    kind = step['block']['name']
    task = {'kind': kind}
    if kind == 'choice':
        task.update(options=[], multiple=bool(step['block'].get('options', {}).get('is_multiple_choice')))
    elif kind in {'matching', 'sorting', 'fill-blanks'}:
        task['options'] = []
        if kind == 'matching':
            task['prompts'] = []
        if kind == 'fill-blanks':
            task['segments'] = []
    else:
        task.update(rows=[], columns=[], multiple=False)
    return {'sourceUrl': step['source_url'], 'interaction': task, 'accepted': [], 'gradingOrigin': 'stepik'}


def download(directory, steps, limit):
    token = os.environ.get('STEPIK_AUTHOR_TOKEN') or getpass.getpass('OAuth token с правами преподавателя Stepik: ')
    if not token:
        raise SystemExit('Токен отсутствует')
    os.umask(0o077)
    directory.mkdir(parents=True, exist_ok=True)
    client = build_opener(NoRedirect)
    downloaded = 0
    for step_id in steps:
        destination = directory / f'{step_id}.json'
        if destination.exists():
            continue
        if limit is not None and downloaded >= limit:
            break
        request = Request(f'https://stepik.org/api/step-sources/{step_id}', headers={
            'Authorization': f'Bearer {token}', 'Accept': 'application/json'
        })
        try:
            with client.open(request, timeout=20) as response:
                data = json.load(response)
        except HTTPError as error:
            if error.code in (401, 403, 429):
                raise SystemExit(f'Stepik вернул {error.code} на {step_id}. Запросы остановлены.') from None
            print(f'Шаг {step_id}: HTTP {error.code}')
            continue
        items = data.get('step-sources', [])
        if len(items) != 1 or items[0].get('id') != step_id:
            raise SystemExit(f'Stepik вернул неожиданный объект для шага {step_id}. Запросы остановлены.')
        save(destination, items[0])
        downloaded += 1
        time.sleep(0.4)
    print(f'Сохранено новых авторских записей: {downloaded}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=ROOT / 'source.json.gz')
    actions = parser.add_subparsers(dest='action', required=True)
    template = actions.add_parser('template')
    template.add_argument('output', type=Path)
    template.add_argument('--ids', nargs='+', type=int)
    author = actions.add_parser('download-author')
    author.add_argument('directory', type=Path)
    author.add_argument('--ids', nargs='+', type=int)
    author.add_argument('--limit', type=int)
    args = parser.parse_args()
    digest, steps = load_source(args.source)
    if args.ids:
        unknown = set(args.ids).difference(steps)
        if unknown:
            parser.error(f'Неизвестные или уже укомплектованные ID: {sorted(unknown)}')
        steps = {key: steps[key] for key in dict.fromkeys(args.ids)}
    if args.action == 'download-author':
        if args.limit is not None and args.limit < 1:
            parser.error('--limit должен быть положительным')
        download(args.directory, steps, args.limit)
    else:
        save(args.output, {'sourceDigest': digest, 'interactions': {
            key: make_skeleton(step) for key, step in steps.items()
        }})
        print(f'Записано шаблонов: {len(steps)}. Перед импортом оставьте только заполненные записи.')


if __name__ == '__main__':
    main()

"""Local, paste-only browser form for collecting Stepik 58852 interaction labels."""
import argparse
import fcntl
import html
import json
import os
import re
import secrets
import tempfile
import threading
import webbrowser
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from importlib import import_module

load_source = import_module('supplement-stepik').load_source
PILOT = (1015803, 978628, 7868776, 981258, 1017825)
KINDS = {'choice': 'Выбор ответа', 'sorting': 'Сортировка', 'matching': 'Соответствие',
         'fill-blanks': 'Пропуски', 'table': 'Таблица'}
STEP_URL = re.compile(r'https://stepik\.org/lesson/[0-9]+/step/[0-9]+')
BLANK = '⟦…⟧'


def labels(text, mode):
    text = text.replace('\r\n', '\n').replace('\r', '\n')
    if mode == 'paragraphs':
        values = re.split(r'\n[ \t]*\n+', text)
    elif mode == 'delimiter':
        values = re.split(r'^---[ \t]*$', text, flags=re.MULTILINE)
    else:
        values = text.split('\n')
    return [value.strip('\n') for value in values if value.strip()]


def one(form, key):
    return form.get(key, [''])[0]


def need(values, name):
    if not values:
        raise ValueError('Заполните поле «' + name + '».')
    return values


def build_interaction(step, form):
    kind = step['block']['name']
    mode = one(form, 'mode')
    if mode not in ('lines', 'paragraphs', 'delimiter'):
        raise ValueError('Выберите, как разделены элементы.')
    options = lambda key: labels(one(form, key), mode)
    if kind in ('choice', 'sorting'):
        items = need(options('options'), 'Элементы')
        if len(items) < 2:
            raise ValueError('Нужно вставить минимум два отдельных элемента.')
        result = dict(kind=kind, options=items)
        if kind == 'choice':
            result['multiple'] = bool(step['block'].get('options', {}).get('is_multiple_choice'))
        return result
    if kind == 'matching':
        return dict(kind=kind, prompts=need(options('prompts'), 'Левая колонка'),
                    options=need(options('options'), 'Правая колонка'))
    if kind == 'table':
        multiple = one(form, 'multiple')
        if multiple not in ('one', 'many'):
            raise ValueError('Укажите видимые правила выбора в строке таблицы.')
        return dict(kind=kind, rows=need(options('rows'), 'Строки'),
                    columns=need(options('columns'), 'Столбцы'), multiple=multiple == 'many')
    segments = one(form, 'template').split(BLANK)
    count = len(segments) - 1
    if not 1 <= count <= 80:
        raise ValueError('Отметьте от 1 до 80 пропусков знаком ' + BLANK + '.')
    groups = []
    for index in range(count):
        field = f'blank_{index}'
        values = options(field)
        if one(form, field + '_free') == 'yes':
            if values:
                raise ValueError(f'Пропуск №{index + 1}: очистите список у свободного ввода.')
        else:
            need(values, f'Варианты пропуска №{index + 1}')
        groups.append(values)
    return dict(kind=kind, segments=segments, options=groups)


class Collection:
    def __init__(self, source, output, pilot=False):
        self.digest, allowed = load_source(source)
        if len(allowed) != 363:
            raise ValueError('В исходной выгрузке должно быть 363 недостающих шага.')
        for step in allowed.values():
            if not STEP_URL.fullmatch(step.get('source_url', '')):
                raise ValueError(f'Некорректная ссылка в исходнике шага {step["id"]}.')
        self.steps = {key: allowed[key] for key in PILOT} if pilot else allowed
        self.output = output
        self.lock = threading.RLock()
        self.records = {}
        if output.exists():
            existing = json.loads(output.read_text(encoding='utf-8'))
            if existing.get('sourceDigest') != self.digest or not isinstance(existing.get('interactions'), dict):
                raise ValueError('Существующий пакет относится к другой выгрузке.')
            for key, record in existing['interactions'].items():
                step = allowed.get(int(key))
                if (not step or str(step['id']) != key or record.get('sourceUrl') != step['source_url']
                        or record['interaction'].get('kind') != step['block']['name']):
                    raise ValueError(f'Некорректный шаг в существующем пакете: {key}.')
            self.records = existing['interactions']

    def save(self, key, interaction):
        step = self.steps[key]
        with self.lock:
            existing = self.records.get(str(key))
            if existing and existing.get('accepted'):
                if existing['interaction'] == interaction:
                    return
                raise ValueError('У шага уже есть проверенный ключ. Сохраните изменённые варианты в отдельный пакет.')
            updated = dict(self.records)
            updated[str(key)] = {'sourceUrl': step['source_url'], 'interaction': interaction, 'accepted': []}
            self.output.parent.mkdir(parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=self.output.parent, delete=False) as f:
                temp = Path(f.name)
                try:
                    json.dump({'sourceDigest': self.digest, 'interactions': updated}, f, ensure_ascii=False, indent=2)
                    f.write('\n')
                    f.flush()
                    os.fsync(f.fileno())
                    os.replace(temp, self.output)
                finally:
                    temp.unlink(missing_ok=True)
            self.records = updated

    def next_pending(self, after=None):
        keys = list(self.steps)
        if after is not None:
            cursor = keys.index(after) + 1
            keys = keys[cursor:] + keys[:cursor]
        return next((key for key in keys if str(key) not in self.records), None)


STYLE = """
:root{color-scheme:light dark;font:16px system-ui}body{max-width:760px;margin:32px auto;padding:0 16px}
h1{line-height:1.15}p{line-height:1.5}a{color:LinkText}label{display:block;font-weight:600;margin-top:1rem}
textarea,select,button{font:inherit;padding:.5rem}textarea{box-sizing:border-box;width:100%;min-height:7rem;resize:vertical}
form{padding:1rem;border:1px solid GrayText;border-radius:12px}.links{display:flex;gap:1rem;flex-wrap:wrap}
button{margin-top:1rem}code{overflow-wrap:anywhere}.error{color:#c44239}small{display:block;margin-top:.5rem}
"""
SCRIPT = """
const pattern = document.querySelector('#template');
const blanks = document.querySelector('#blanks');
function sync(){
  if (!blanks) return;
  const count = Math.min(80, pattern.value.split('⟦…⟧').length - 1);
  for (let i=0;i<80;i++){
    const group=blanks.querySelector('[data-index="'+i+'"]');
    group.hidden=i>=count;
    for(const input of group.querySelectorAll('input,textarea')) input.disabled=group.hidden;
  }
}
if(pattern){ pattern.addEventListener('input',sync); sync(); }
for(const select of document.querySelectorAll('select[data-nav]')){
  select.addEventListener('change',() => { if(select.value) location.assign('/?step='+select.value); });
}
"""


def page(collection, key, nonce, saved=False, error='', form=None):
    esc = html.escape
    done = sum(str(k) in collection.records for k in collection.steps)
    choices = ''.join(f'<option value="{k}" {"selected" if k == key else ""}>'
                      f'{k} · {KINDS[s["block"]["name"]]} · {"сохранён" if str(k) in collection.records else "ожидает"}</option>'
                      for k, s in collection.steps.items())
    path = esc(str(collection.output))
    header = (f'<header><h1>Сбор вариантов Stepik</h1><p>Сохранено {done} из {len(collection.steps)}. '
              f'Файл <code>{path}</code></p></header>'
              '<label for="jump">Шаг по ID</label><select id="jump" data-nav><option value="">Выберите шаг</option>'
              f'{choices}</select>')
    body = '<p>Все шаги этой очереди собраны. Пакет уже сохранён на диске.</p>'
    if key is not None:
        step = collection.steps[key]
        kind = step['block']['name']
        saved_value = collection.records.get(str(key), {}).get('interaction', {})
        mode = one(form, 'mode') if form else 'lines'
        if saved_value and form is None:
            mode = 'delimiter'
        if form is None:
            form = {}
            for item in ('options', 'prompts', 'rows', 'columns'):
                if item in saved_value and kind != 'fill-blanks':
                    form[item] = ['\n---\n'.join(saved_value[item])]
            if kind == 'fill-blanks' and saved_value:
                form['template'] = [BLANK.join(saved_value['segments'])]
                for i, group in enumerate(saved_value['options']):
                    form[f'blank_{i}'] = ['\n---\n'.join(group)]
                    if not group:
                        form[f'blank_{i}_free'] = ['yes']
            if kind == 'table' and saved_value:
                form['multiple'] = ['many' if saved_value['multiple'] else 'one']

        def area(name, label):
            return f'<label for="{name}">{label}</label><textarea name="{name}" id="{name}" spellcheck="false">{esc(one(form,name))}</textarea>'

        if kind in ('choice', 'sorting'):
            fields = area('options', 'Варианты или элементы в видимом порядке')
        elif kind == 'matching':
            fields = area('prompts', 'Левая колонка') + area('options', 'Правая колонка и варианты')
        elif kind == 'table':
            multiple = one(form, 'multiple')
            fields = area('rows', 'Подписи строк') + area('columns', 'Заголовки столбцов')
            fields += ('<label for="multiple">Выбор в строке</label><select id="multiple" name="multiple">'
                       '<option value="">Укажите режим</option>'
                       f'<option value="one" {"selected" if multiple=="one" else ""}>Один ответ</option>'
                       f'<option value="many" {"selected" if multiple=="many" else ""}>Несколько ответов</option></select>')
        else:
            fields = f'<p>Вставьте только исходный фрагмент с пропусками. На месте каждого пропуска поставьте <code>{BLANK}</code>.</p>'
            fields += area('template', 'Текст с пропусками') + '<div id="blanks">'
            for i in range(80):
                name = f'blank_{i}'
                checked = 'checked' if one(form, name + '_free') == 'yes' else ''
                fields += (f'<div data-index="{i}" hidden>{area(name, f"Варианты пропуска №{i+1}")}'
                           f'<label><input type="checkbox" name="{name}_free" value="yes" {checked}> Свободный ввод без вариантов</label></div>')
            fields += '</div>'
        parsing = ''.join(f'<option value="{value}" {"selected" if mode==value else ""}>{label}</option>' for value,label in
                          [('lines','Один элемент на строку'),('paragraphs','Элементы разделены пустой строкой'),
                           ('delimiter','Многострочные элементы разделены строкой ---')])
        nxt = collection.next_pending(after=key)
        jump = f'<a href="/?step={nxt}">Перейти к следующему несобранному</a>' if nxt and nxt != key else ''
        msg = f'<p class="error" role="alert">{esc(error)}</p>' if error else ''
        body = (f'<h2>Шаг {key} · {KINDS[kind]}</h2><div class="links">'
                f'<a href="{esc(step["source_url"])}" target="_blank" rel="noopener noreferrer">Открыть на Stepik ↗</a>{jump}</div>'
                '<p>Вставьте только видимые элементы задания. Копируйте колонку или список целиком и сверяйте порядок с оригиналом.</p>'
                f'{msg}<form method="post" action="/save?step={key}"><input type="hidden" name="_nonce" value="{nonce}">'
                f'<label for="mode">Как разделены элементы</label><select id="mode" name="mode">{parsing}</select>'
                f'{fields}<button name="action" value="review">Показать перед сохранением</button></form>')
    notice = '<p role="status">Предыдущий шаг сохранён.</p>' if saved else ''
    return ('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
            f'<title>Сбор вариантов Stepik</title><style>{STYLE}</style>{header}{notice}{body}<script>{SCRIPT}</script></html>')


def preview(collection, key, nonce, form, interaction):
    esc = html.escape
    fields = ''.join(f'<input type="hidden" name="{esc(k)}" value="{esc(value)}">'
                     for k, items in form.items() if k not in ('action', '_nonce') for value in items)
    lists = []
    if interaction['kind'] in ('table', 'choice'):
        multiple = 'Несколько ответов' if interaction['multiple'] else 'Один ответ'
        lists.append(f'<p>Режим выбора: {multiple}.</p>')
    for key_name, label in [('options','Варианты'),('prompts','Левая колонка'),
                            ('rows','Строки'),('columns','Столбцы'),('segments','Фрагменты')]:
        if key_name not in interaction:
            continue
        content = ''.join('<li><pre style="white-space:pre-wrap">' + esc(item if isinstance(item, str)
                           else ('\n'.join(item) or 'Свободный ввод')) + '</pre></li>' for item in interaction[key_name])
        lists.append(f'<h2>{label}</h2><ol>{content}</ol>')
    return ('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
            f'<title>Проверка шага {key}</title><style>{STYLE}</style><h1>Проверка шага {key}</h1>'
            f'{"".join(lists)}<form method="post" action="/save?step={key}">{fields}'
            f'<input type="hidden" name="_nonce" value="{nonce}">'
            '<button name="action" value="save">Сохранить и перейти дальше</button> '
            '<button name="action" value="edit">Поправить</button></form></html>')


def start_server(collection, port=0):
    nonce = secrets.token_urlsafe(32)

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def authorize(self):
            if self.headers.get('Host') != f'127.0.0.1:{self.server.server_port}':
                self.send_error(403)
                return False
            return True

        def respond(self, content, status=200):
            data = content.encode('utf-8')
            self.send_response(status)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(data)))
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Referrer-Policy', 'same-origin')
            self.send_header('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; "
                             "script-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
            self.end_headers()
            self.wfile.write(data)

        def key_from(self, query):
            raw = one(query, 'step')
            return int(raw) if raw.isascii() and raw.isdigit() and len(raw) <= 10 else None

        def do_GET(self):
            if not self.authorize():
                return
            route = urlsplit(self.path)
            if route.path != '/':
                self.send_error(404)
                return
            query = parse_qs(route.query)
            key = self.key_from(query)
            if 'step' in query and key not in collection.steps:
                self.send_error(404)
                return
            with collection.lock:
                self.respond(page(collection, key or collection.next_pending(), nonce, one(query,'saved') == '1'))

        def do_POST(self):
            if not self.authorize():
                return
            route = urlsplit(self.path)
            key = self.key_from(parse_qs(route.query))
            if route.path != '/save' or key not in collection.steps:
                self.send_error(404)
                return
            origin = self.headers.get('Origin')
            if origin != f'http://127.0.0.1:{self.server.server_port}':
                self.send_error(403)
                return
            if self.headers.get_content_type() != 'application/x-www-form-urlencoded':
                self.send_error(415)
                return
            try:
                length = int(self.headers.get('Content-Length','0'))
                if length < 1 or length > 256 * 1024:
                    self.send_error(413)
                    return
                form = parse_qs(self.rfile.read(length).decode('utf-8'), keep_blank_values=True, max_num_fields=180)
            except (ValueError, UnicodeError):
                self.send_error(400)
                return
            if not secrets.compare_digest(one(form,'_nonce').encode('utf-8'), nonce.encode()):
                self.send_error(403)
                return
            with collection.lock:
                try:
                    action = one(form,'action')
                    if action == 'edit':
                        self.respond(page(collection, key, nonce, form=form))
                        return
                    interaction = build_interaction(collection.steps[key], form)
                    if action == 'review':
                        self.respond(preview(collection, key, nonce, form, interaction))
                        return
                    if action != 'save':
                        self.send_error(400)
                        return
                    collection.save(key, interaction)
                except ValueError as e:
                    self.respond(page(collection, key, nonce, error=str(e), form=form), 422)
                    return
                except OSError:
                    self.respond(page(collection, key, nonce, error='Не удалось записать пакет. Проверьте права и свободное место.', form=form), 507)
                    return
                nxt = collection.next_pending(after=key)
                self.send_response(303)
                self.send_header('Location', f'/?step={nxt}&saved=1' if nxt else '/?saved=1')
                self.end_headers()

    return ThreadingHTTPServer(('127.0.0.1', port), Handler)


@contextmanager
def lock_output(output):
    output.parent.mkdir(parents=True, exist_ok=True)
    lock_path = output.with_name(output.name + '.lock')
    fd = os.open(lock_path, os.O_CREAT | os.O_RDWR, 0o600)
    with os.fdopen(fd, 'r+b') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError as error:
            raise ValueError('Этот пакет уже открыт. Используйте работающий сборщик или остановите его.') from error
        yield


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path, help='Исходный stepik_58852.json или source.json.gz')
    parser.add_argument('--output', type=Path, default=Path.home() / 'stepik-58852-collected.json')
    parser.add_argument('--pilot', action='store_true', help='Первые пять шагов, по одному каждого типа')
    parser.add_argument('--no-open', action='store_true', help='Только показать локальный адрес')
    args = parser.parse_args()
    if args.output.resolve() == args.source.resolve():
        parser.error('Выберите отдельный путь для пакета собранных данных.')
    try:
        with lock_output(args.output.resolve()):
            collection = Collection(args.source, args.output.resolve(), args.pilot)
            with start_server(collection) as server:
                url = f'http://127.0.0.1:{server.server_port}/'
                print(f'Откройте {url}. Завершить — Control+C. Результаты сохраняются в {collection.output}.', flush=True)
                if not args.no_open:
                    webbrowser.open(url)
                server.serve_forever()
    except KeyboardInterrupt:
        pass
    except (OSError, ValueError, KeyError) as error:
        parser.exit(1, f'{error}\n')


if __name__ == '__main__':
    main()

"""Exercise the local collector against the real five step IDs and synthetic labels."""
import html
import json
import re
import tempfile
import threading
import unittest
from importlib import import_module
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

collector = import_module('collect-stepik')
source = Path(__file__).resolve().parents[1] / 'src/data/stepik-58852/source.json.gz'


class CollectorTest(unittest.TestCase):
    def test_pilot_and_resume(self):
        inputs = {
            1015803: {'options': 'Первый\nВторой'},
            978628: {'options': 'Третья\nВторая\nПервая'},
            7868776: {'prompts': 'A\nБ', 'options': '1\n2'},
            981258: {'template': 'До ⟦…⟧ после ⟦…⟧!', 'blank_0': 'Пример\nДругое', 'blank_1_free': 'yes'},
            1017825: {'rows': 'A\nБ', 'columns': 'Да\nНет', 'multiple': 'one'},
        }
        kinds = ['choice', 'sorting', 'matching', 'fill-blanks', 'table']
        with tempfile.TemporaryDirectory() as temp:
            target = Path(temp) / 'collection.json'
            for ids in (collector.PILOT[:2], collector.PILOT[2:]):
                collection = collector.Collection(source, target, pilot=True)
                with collector.start_server(collection) as server:
                    thread = threading.Thread(target=server.serve_forever, daemon=True)
                    thread.start()
                    try:
                        origin = 'http://127.0.0.1:' + str(server.server_port)
                        with urlopen(origin) as default_page:
                            default_html = default_page.read().decode()
                        self.assertIn(f'<h2>Шаг {ids[0]} ·', default_html)
                        for step in ids:
                            with urlopen(f'{origin}/?step={step}') as current:
                                content = current.read().decode()
                            nonce = re.search(r'name="_nonce" value="([^"]+)"', content)[1]
                            form = dict(_nonce=html.unescape(nonce), mode='lines', **inputs[step])
                            url = f'{origin}/save?step={step}'

                            def submit(action, headers=None):
                                request = Request(url, urlencode(dict(form, action=action)).encode(),
                                                  headers=headers or {'Origin': origin})
                                with urlopen(request) as response:
                                    return response.read().decode()

                            with self.assertRaises(HTTPError) as denied:
                                submit('save', {'Origin': 'https://example.com'})
                            self.assertEqual(denied.exception.code, 403)
                            self.assertIn('Сохранить и перейти дальше', submit('review'))
                            self.assertIn('Предыдущий шаг сохранён', submit('save'))
                    finally:
                        server.shutdown()
                        thread.join()
            data = json.loads(target.read_text())
            self.assertEqual(list(data['interactions']), list(map(str, collector.PILOT)))
            records = list(data['interactions'].values())
            self.assertEqual([row['interaction']['kind'] for row in records], kinds)
            self.assertTrue(all(row['accepted'] == [] for row in records))
            self.assertEqual(records[3]['interaction']['options'], [['Пример', 'Другое'], []])
            self.assertEqual(target.stat().st_mode & 0o777, 0o600)
            full = collector.Collection(source, target)
            self.assertEqual(len(full.steps), 363)
            self.assertNotIn(full.next_pending(), collector.PILOT)


if __name__ == '__main__':
    unittest.main()

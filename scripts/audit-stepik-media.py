"""Check the original course links without downloading media files or using an account."""
import argparse
import csv
import gzip
import json
import socket
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urldefrag, urljoin, urlsplit, urlunsplit
from urllib.request import Request, urlopen

SOURCE = Path(__file__).resolve().parents[1] / 'src/data/stepik-58852/source.json.gz'


class CourseLinks(HTMLParser):
    def __init__(self, step, links):
        super().__init__()
        self.step = step
        self.links = links

    def add(self, kind, raw):
        if not raw or raw.startswith('#'):
            return
        url = urldefrag(urljoin(self.step['source_url'], raw)).url
        parsed = urlsplit(url)
        if parsed.scheme in ('http', 'https') and parsed.hostname and not parsed.username and not parsed.password:
            encoded = urlunsplit((parsed.scheme, parsed.netloc.encode('idna').decode(),
                                  quote(parsed.path, safe="/%:@!$&'()*+,;=-.~"),
                                  quote(parsed.query, safe="%=&/?+:;,@!$'()*-._~"), ''))
            self.links[encoded][kind].add(self.step['id'])

    def handle_starttag(self, tag, attrs):
        if tag in ('a', 'img', 'iframe'):
            self.add(tag, dict(attrs).get('href' if tag == 'a' else 'src'))


def check(entry):
    url, references = entry
    asset = 'img' in references or 'video' in references
    request = Request(url, headers={'Range': 'bytes=0-511'} if asset else {}, method='GET' if asset else 'HEAD')
    status = ''
    final = url
    mime = ''
    try:
        try:
            response = urlopen(request, timeout=12)
        except HTTPError as error:
            if asset or error.code not in (400, 405, 501):
                raise
            response = urlopen(Request(url, headers={'Range': 'bytes=0-511'}), timeout=12)
        with response:
            status = response.status
            final = response.geturl()
            mime = response.headers.get_content_type()
            if asset:
                data = response.read(512)
                is_image = 'img' not in references or mime.startswith('image/')
                is_video = 'video' not in references or mime.startswith('video/') or b'ftyp' in data[:32]
                result = 'ok' if is_image and is_video and data else 'unexpected media response'
            else:
                result = 'ok'
    except HTTPError as error:
        status, final = error.code, error.geturl()
        result = f'HTTP {status}: {error.reason}'
    except (TimeoutError, socket.timeout):
        result = 'timeout'
    except (OSError, URLError, ValueError, UnicodeError) as error:
        result = str(error)
    related = sorted(set().union(*references.values()))
    return (' '.join(sorted(references)), url, ' '.join(map(str, related)), status, final, mime, result)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    with gzip.open(SOURCE, 'rt', encoding='utf-8') as stream:
        course = json.load(stream)
    links = defaultdict(lambda: defaultdict(set))
    for step in course['steps']:
        items = CourseLinks(step, links)
        block = step['block']
        items.feed(block.get('text') or '')
        for video in (block.get('video') or {}).get('urls', []):
            items.add('video', video.get('url'))
    with args.output.open('w', encoding='utf-8-sig', newline='') as output:
        writer = csv.writer(output)
        writer.writerow(['kind', 'original_url', 'step_ids', 'http_status', 'final_url', 'mime', 'result'])
        totals = Counter()
        with ThreadPoolExecutor(max_workers=10) as pool:
            for row in pool.map(check, sorted(links.items())):
                writer.writerow(row)
                totals[(row[0], row[-1] == 'ok')] += 1
    print(dict(totals))


if __name__ == '__main__':
    main()

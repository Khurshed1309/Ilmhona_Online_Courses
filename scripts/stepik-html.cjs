const sanitize = require('sanitize-html');
const { parseDocument } = require('htmlparser2');
const serialize = require('dom-serializer').default;
const { textContent } = require('domutils');
const katex = require('katex');
const Prism = require('prismjs');
require('prismjs/components/prism-python');

const IMAGE_HOST = 'ucarecdn.stepik.net';

function elements(root, tag) {
  const result = [];
  function visit(node) {
    if (node.name === tag) result.push(node);
    for (const child of node.children ?? []) visit(child);
  }
  visit(root);
  return result;
}

function safeUrl(value, source) {
  try {
    const u = new URL(value, source);
    return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password ? u.href : null;
  } catch { return null; }
}

function normalizeHtml(original, source, lessonIndex) {
  const changes = new Set();
  const prepared = sanitize(original, {
    allowedTags: [...sanitize.defaults.allowedTags, 'img', 'details', 'summary', 'figure', 'figcaption', 'caption', 's', 'strike', 'u', 'del', 'mark', 'sub', 'sup'],
    allowedAttributes: {
      '*': ['style', 'class', 'align', 'dir', 'title', 'lang'],
      a: ['href', 'rel'],
      img: ['src', 'alt', 'height', 'width', 'loading', 'referrerpolicy'],
      td: ['colspan', 'rowspan'], th: ['colspan', 'rowspan', 'scope'], ol: ['start'], details: ['open'],
    },
    allowedStyles: {
      '*': {
        'text-align': [/^(left|right|center|justify)$/i],
        'color': [/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i],
        'font-weight': [/^(normal|bold|[1-9]00)$/],
        'white-space': [/^(pre|pre-wrap|normal)$/],
      },
    },
    allowedClasses: { code: ['language-*', 'lang-*'], pre: ['language-*'], div: ['callout*'] },
    allowedSchemes: ['https', 'http'],
    allowProtocolRelative: false,
    transformTags: {
      a(tag, attrs) {
        if (attrs.href?.startsWith('#')) return { tagName: tag, attribs: attrs };
        const href = attrs.href && safeUrl(attrs.href, source);
        if (lessonIndex && href) {
          const url = new URL(href);
          if (url.hostname === 'stepik.org' || url.hostname === 'www.stepik.org') {
            const match = /^\/lesson\/(\d+)(?:\/step\/(\d+))?\/?$/.exec(url.pathname);
            if (match) {
              const lesson = lessonIndex.get(Number(match[1]));
              const position = Number(match[2] ?? 1);
              if (lesson && position > 0 && position <= lesson.steps.length) {
                changes.add('Ссылка на импортированный шаг заменена локальной навигацией');
                return { tagName: tag, attribs: { ...attrs, href: '/student/lesson/stepik-58852-lesson-' + lesson.id + '?step=' + position } };
              }
              changes.add('Ссылка на недоступный в Ilmhona урок оставлена как текст');
              return { tagName: 'span', attribs: { title: 'Этот урок пока недоступен в Ilmhona.' } };
            }
            if (/^\/course\/58852(?:\/|$)/.test(url.pathname)) {
              return { tagName: tag, attribs: { ...attrs, href: '/student/course?course=python-lvl-0' } };
            }
            if (/^\/course\//.test(url.pathname)) {
              changes.add('Необязательная ссылка на внешний курс оставлена как текст');
              return { tagName: 'span', attribs: {} };
            }
          }
        }
        if (href && href !== attrs.href) changes.add('Относительная ссылка разрешена по адресу оригинала');
        return { tagName: tag, attribs: href ? { ...attrs, href, rel: 'noreferrer noopener' } : {} };
      },
      img(tag, attrs) {
        const url = attrs.src && safeUrl(attrs.src, source);
        if (url && new URL(url).hostname === IMAGE_HOST && url.startsWith('https://')) {
          return { tagName: tag, attribs: { ...attrs, src: url, loading: 'lazy', referrerpolicy: 'no-referrer' } };
        }
        changes.add('Стороннее изображение заменено ссылкой до проверки прав');
        return url ? { tagName: 'a', attribs: { href: url, rel: 'noreferrer' }, text: attrs.alt || 'Изображение в оригинале' }
          : { tagName: 'span', attribs: {}, text: attrs.alt || 'Изображение в оригинале' };
      },
      iframe(tag, attrs) {
        changes.add('Внешнее встраивание заменено ссылкой');
        const href = attrs.src && safeUrl(attrs.src, source);
        return href ? { tagName: 'a', attribs: { href, rel: 'noreferrer' }, text: attrs.title || 'Открыть внешний материал' }
          : { tagName: 'span', attribs: {}, text: 'Внешний материал' };
      },
    },
  });
  if (prepared !== original) changes.add('Безопасное форматирование HTML для Ilmhona');

  const document = parseDocument(prepared);
  function highlight(node, insidePre = false, insideCode = false) {
    if (node.name === 'code' && insidePre && /\blang(?:uage)?-python\b/.test(node.attribs.class ?? '') &&
        node.children.every(child => child.type === 'text')) {
      const parts = parseDocument(Prism.highlight(textContent(node), Prism.languages.python, 'python')).children;
      node.children = parts;
      changes.add('Подсветка Python добавлена без изменения текста кода');
      return;
    }
    if (!insideCode && !insidePre && node.type === 'text' && /[$\\]/.test(node.data)) {
      const pattern = /\$\$([^$]+)\$\$|(?<![\\$])\$([^\n$]+)\$(?!\$)|\\\[([\s\S]+?)\\\]|\\\(([^\n]+?)\\\)/g;
      const parts = node.data.split(pattern);
      if (parts.length === 1) return;
      // Preserve the source text outside recognized formula delimiters.
      const escaped = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
      const html = escaped(node.data).replace(pattern, (match, block, inline, displayTex, inlineTex) => {
        const originalFormula = (block ?? inline ?? displayTex ?? inlineTex).replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
        try {
          const rendered = katex.renderToString(originalFormula, { output: 'mathml', displayMode: Boolean(block ?? displayTex),
            trust: false, strict: 'ignore', maxExpand: 100, maxSize: 20 });
          changes.add('Формулы TeX отображены через MathML');
          return rendered;
        } catch { return match; }
      });
      return parseDocument(html).children;
    }
    if (node.children) {
      node.children = node.children.flatMap(child => highlight(child, insidePre || node.name === 'pre',
        insideCode || node.name === 'code') ?? [child]);
    }
  }
  highlight(document);
  return { html: serialize(document, { encodeEntities: 'utf8' }), changes: [...changes] };
}

function originalTests(block) {
  const result = [];
  const seen = new Set();
  function add(input, expectedOutput, origin) {
    if (typeof input !== 'string' || typeof expectedOutput !== 'string') return;
    const key = JSON.stringify([input, expectedOutput]);
    if (origin !== 'stepik-sample' && seen.has(key)) return;
    seen.add(key);
    result.push({ input, expectedOutput, isHidden: false, origin });
  }
  for (const [input, output] of block.options?.samples ?? []) add(input, output, 'stepik-sample');

  for (const table of elements(parseDocument(block.text ?? ''), 'table')) {
    const headers = elements(table, 'th').map(th => textContent(th).trim().toLowerCase());
    const input = headers.findIndex(label => label === 'входные данные');
    const output = headers.findIndex(label => label === 'выходные данные');
    if (input < 0 || output < 0) continue;
    for (const row of elements(table, 'tr')) {
      const cells = row.children.filter(child => child.name === 'td');
      const stdin = cells[input] && elements(cells[input], 'pre')[0];
      const stdout = cells[output] && elements(cells[output], 'pre')[0];
      if (!cells[output] || !cells[input] || (!stdin && textContent(cells[input]).trim() !== '') ||
          (!stdout && textContent(cells[output]).trim() !== '')) continue;
      const data = node => node ? textContent(elements(node, 'code')[0] ?? node) : '';
      add(data(stdin), data(stdout), 'stepik-open-table');
    }
  }
  return result;
}

function heading(html, fallback) {
  const root = parseDocument(html);
  const h = ['h1', 'h2', 'h3'].flatMap(tag => elements(root, tag))[0];
  if (!h) return fallback;
  return textContent(h).trim() || fallback;
}

module.exports = { normalizeHtml, originalTests, heading, safeUrl };

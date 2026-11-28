'use client';

import { useEffect, useRef, type ComponentPropsWithoutRef } from 'react';
import Prism from 'prismjs';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';
import s from './LessonMarkup.module.css';

// Prism also supports Python 2, where print is a keyword. The course uses Python 3.
Prism.languages.insertBefore('python', 'keyword', {
  'print-function': { pattern: /\bprint(?=\s*\()/, alias: 'function' },
  'named-argument': { pattern: /([,(]\s*)[a-zA-Z_]\w*(?=\s*=(?!=))/, lookbehind: true, alias: 'parameter' },
});

function variant(pre: HTMLPreElement, code: HTMLElement | null) {
  const classes = [code?.className, pre.className, pre.closest('.code-block')?.className].join(' ');
  if (/\b(?:language|lang|code-block)-(?:python|py)\b/.test(classes)) return 'python';
  if (/\b(?:language|lang|code-block)-cpp\b/.test(classes)) return 'cpp';
  const preceding = pre.previousElementSibling?.textContent?.trim() ?? '';
  if (/^(?:вывод|результат|выходные данные)(?![\p{L}\p{N}])|(?:выводит(?:ся)?|напечатает|выведет|печатает|результат)[^.!?]{0,75}:\s*$/iu.test(preceding)) return 'output';
  if (/(?:входные данные|на вход|будут поданы|ввод|введите)[^.!?]{0,75}:\s*$/iu.test(preceding)) return 'input';
  return 'example';
}
const labels: Record<string, string> = { python: 'Python', cpp: 'C++', output: 'Результат', input: 'Входные данные', example: 'Пример' };

function prepareBlocks(root: HTMLElement) {
  for (const pre of root.querySelectorAll<HTMLPreElement>('pre')) {
    if (pre.closest('table')) continue;
    const code = pre.querySelector<HTMLElement>('code');
    let block = pre.closest<HTMLDivElement>('.code-block');
    if (block?.querySelector('button[data-copy-snippet]')) continue;
    const kind = block?.classList.contains('code-block-output') ? 'output' : variant(pre, code);
    if (!block) {
      block = document.createElement('div');
      block.className = 'code-block code-block-' + kind;
      pre.before(block);
      block.append(pre);
    }
    block.dataset.snippet = kind;
    let header = block.querySelector<HTMLElement>('.code-block-header');
    if (!header) {
      header = document.createElement('div');
      header.className = 'code-block-header';
      block.prepend(header);
    }
    if (kind === 'output' || !header.textContent) header.textContent = labels[kind];
    if ((kind === 'python' || kind === 'cpp') && code && !code.querySelector('.token')) {
      // Prism escapes the text it highlights. All other nodes retain the imported markup.
      code.innerHTML = Prism.highlight(code.textContent ?? '', Prism.languages[kind], kind);
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.copySnippet = '';
    button.textContent = 'Копировать';
    button.setAttribute('aria-label', 'Копировать ' + (kind === 'output' ? 'результат' : kind === 'input' ? 'входные данные' : 'пример'));
    header.append(button);
    pre.tabIndex = 0;
  }
  // Pair only explicitly labelled, adjacent teaching examples.
  for (const label of root.querySelectorAll('p')) {
    if (!/^Правильно[:.]?$/iu.test(label.textContent?.trim() ?? '')) continue;
    const good = label.nextElementSibling;
    const other = good?.nextElementSibling;
    const bad = other?.nextElementSibling;
    if (!good?.matches('.code-block') || !other?.matches('p') ||
        !/^Неправильно[:.]?$/iu.test(other.textContent?.trim() ?? '') || !bad?.matches('.code-block')) continue;
    const pair = document.createElement('div');
    pair.className = s.examplePair;
    label.before(pair);
    for (const [heading, snippet] of [[label, good], [other, bad]]) {
      const card = document.createElement('section');
      pair.append(card);
      card.append(heading, snippet);
    }
  }
  for (const paragraph of root.querySelectorAll<HTMLParagraphElement>('p')) {
    const label = paragraph.textContent?.trimStart() ?? '';
    const lead = paragraph.firstElementChild;
    if (label && lead instanceof HTMLImageElement && lead.width <= 64 && lead.width > 0 && !lead.alt) {
      lead.dataset.inlineArt = '';
    }
    if (/^(?:примечани[ея]|совет|запомните)(?:\s|[.!:])/iu.test(label)) paragraph.dataset.note = 'note';
    if (/^(?:внимание|важно|предупреждение)(?:\s|[.!:])/iu.test(label)) paragraph.dataset.note = 'warning';
  }
  for (const details of root.querySelectorAll('details')) details.classList.add('motion-disclosure');
  for (const table of root.querySelectorAll('table')) {
    if (table.closest('.md-table-wrap')) continue;
    const region = document.createElement('div');
    region.className = 'md-table-wrap';
    region.tabIndex = 0;
    region.setAttribute('role', 'region');
    region.setAttribute('aria-label', table.caption?.textContent?.trim() || 'Таблица учебного материала');
    table.before(region);
    region.append(table);
  }
}

export default function LessonMarkup({ html, className = '', ...props }:
  Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'onClick' | 'dangerouslySetInnerHTML'> & { html: string }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (root.current) prepareBlocks(root.current);
  }, [html]);

  return <div {...props} ref={root} className={`md-content ${s.markup} ${className}`}
    onClick={async event => {
      const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button[data-copy-snippet]') : null;
      const pre = button?.closest('.code-block')?.querySelector('pre');
      if (!button || !pre) return;
      try {
        await navigator.clipboard.writeText(pre.textContent ?? '');
        button.textContent = 'Скопировано';
        button.dataset.copyState = 'done';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(pre);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        button.textContent = 'Текст выделен';
      }
    }}
    dangerouslySetInnerHTML={{ __html: html }} />;
}

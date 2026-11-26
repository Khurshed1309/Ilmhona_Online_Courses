'use client';

import React, { useMemo } from 'react';
import Prism from 'prismjs';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';

interface MarkdownViewProps {
  content: string;
  className?: string;
}

function escapeHtml(str: string) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export default function MarkdownView({ content, className = '' }: MarkdownViewProps) {
  const html = useMemo(() => {
    if (!content) return '';

    // Strip raw div wrappers from old seed data
    let text = content.replace(/<div\s+class="[^"]*">([\s\S]*?)<\/div>/gi, (_, inner) =>
      inner.replace(/<strong\s+class="[^"]*">([\s\S]*?)<\/strong>/gi, '**$1**').trim() + '\n\n'
    );

    const lines = text.split('\n');
    let result = '';
    let i = 0;

    const peek = (offset = 0) => lines[i + offset] ?? '';

    while (i < lines.length) {
      const line = lines[i];

      // Fenced code block ```lang
      if (/^```/.test(line)) {
        const lang = line.slice(3).trim().toLowerCase();
        const isPython = ['py', 'python'].includes(lang);
        const isCpp = ['cpp', 'c++', 'c'].includes(lang);
        const isConsole = ['txt', 'text', 'shell', 'bash', 'sh', 'console', 'output'].includes(lang);
        const label = isCpp ? 'C++' : isConsole ? 'Вывод' : isPython ? 'Python' : escapeHtml(lang || 'Код');

        let code = '';
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) {
          code += lines[i] + '\n';
          i++;
        }
        i++; // skip closing ```

        const visibleCode = code.replace(/\n$/, '');
        const language = isPython ? 'python' : isCpp ? (lang === 'c' ? 'c' : 'cpp') : null;
        const highlighted = language ? Prism.highlight(visibleCode, Prism.languages[language], language) : escapeHtml(visibleCode);
        const variant = isConsole ? 'output' : language;
        result += `<div class="code-block${variant ? ' code-block-' + variant : ''}">
  <div class="code-block-header">${label}</div>
  <div class="code-block-body"><pre style="margin:0;white-space:pre;"><code>${highlighted}</code></pre></div>
</div>`;
        continue;
      }

      // Blockquote
      if (/^>/.test(line)) {
        let bqLines = [];
        while (i < lines.length && /^>/.test(lines[i])) {
          bqLines.push(lines[i].replace(/^>\s?/, ''));
          i++;
        }
        const bqText = bqLines.join('\n');
        let cls = 'callout callout-info';
        if (/💡|Совет|TIP/.test(bqText)) cls = 'callout callout-tip';
        if (/⚠️|Внимание|WARNING|Ошибка/.test(bqText)) cls = 'callout callout-warning';
        if (/✅|Правильно|SUCCESS/.test(bqText)) cls = 'callout callout-success';
        result += `<div class="${cls}">${processInline(bqText)}</div>`;
        continue;
      }

      // Heading
      const hMatch = line.match(/^(#{1,4})\s+(.+)/);
      if (hMatch) {
        const level = hMatch[1].length;
        const hText = processInline(hMatch[2]);
        result += `<h${level} class="md-h${level}">${hText}</h${level}>`;
        i++;
        continue;
      }

      // Horizontal rule
      if (/^---+$/.test(line.trim()) || /^\*\*\*+$/.test(line.trim())) {
        result += `<hr class="md-hr" />`;
        i++;
        continue;
      }

      // Unordered list
      if (/^[-*+]\s/.test(line)) {
        result += '<ul class="md-ul">';
        while (i < lines.length && /^[-*+]\s/.test(lines[i])) {
          result += `<li>${processInline(lines[i].replace(/^[-*+]\s/, ''))}</li>`;
          i++;
        }
        result += '</ul>';
        continue;
      }

      // Ordered list
      if (/^\d+\.\s/.test(line)) {
        result += '<ol class="md-ol">';
        while (i < lines.length && /^\d+\.\s/.test(lines[i])) {
          result += `<li>${processInline(lines[i].replace(/^\d+\.\s/, ''))}</li>`;
          i++;
        }
        result += '</ol>';
        continue;
      }

      // Table. A cell may span several source lines (multi-line `code`),
      // so a row keeps collecting lines until it ends with a closing pipe.
      if (/^\s*\|/.test(line) && peek(1) && /^\|[-: |]+\|/.test(peek(1).trim())) {
        const headers = splitRow(line);
        i += 2; // skip header + separator
        const rows: string[][] = [];
        while (i < lines.length && /^\s*\|/.test(lines[i])) {
          let row = lines[i];
          i++;
          while (!/\|\s*$/.test(row) && i < lines.length && lines[i].trim() !== '') {
            row += '\n' + lines[i];
            i++;
          }
          rows.push(splitRow(row));
        }
        result += `<div class="md-table-wrap"><table>
    <thead><tr>${headers.map(h => `<th>${processInline(h)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(row => `<tr>${row.map(c => `<td>${renderCell(c)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
        continue;
      }

      // Empty line
      if (line.trim() === '') {
        i++;
        continue;
      }

      // Paragraph: source line breaks are kept (task texts list output lines one per line)
      const paraLines = [line];
      i++;
      while (i < lines.length && lines[i].trim() !== '' && !BLOCK_START.test(lines[i])) {
        paraLines.push(lines[i]);
        i++;
      }
      result += `<p class="md-p">${paraLines.map(processInline).join('<br>')}</p>`;
    }

    return result;
  }, [content]);

  return (
    <div
      className={`md-content ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

// Lines that start a block of their own and therefore end a paragraph
const BLOCK_START = /^(>|#{1,4}\s|[-*+]\s|\d+\.\s|```|\s*\|)/;

// Split a table row on pipes that are not inside `code`
function splitRow(row: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let inCode = false;
  for (const ch of row.trim().replace(/^\|/, '').replace(/\|\s*$/, '')) {
    if (ch === '`') inCode = !inCode;
    if (ch === '|' && !inCode) {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

// A cell that is one multi-line `code` span is program input/output: show it as a block
function renderCell(cell: string): string {
  const block = cell.match(/^`([^`]*\n[^`]*)`$/);
  if (block) return `<pre class="md-cell-code">${escapeHtml(block[1])}</pre>`;
  return processInline(cell).replace(/\n/g, '<br>');
}

function processInline(text: string): string {
  // Code spans are cut out first so that * or ~ inside code are not treated as formatting
  const codes: string[] = [];
  const withoutCode = text.replace(/`([^`]+)`/g, (_, code) => {
    codes.push(`<code>${escapeHtml(code)}</code>`);
    return `\u0000${codes.length - 1}\u0000`;
  });

  return escapeHtml(withoutCode)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')
    .replace(/\u0000(\d+)\u0000/g, (_, n) => codes[Number(n)]);
}

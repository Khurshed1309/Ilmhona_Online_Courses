'use client';

import React, { useMemo } from 'react';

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
        const isCpp = ['cpp', 'c++', 'c'].includes(lang);
        const isConsole = ['text', 'bash', 'sh', 'console', 'output'].includes(lang);
        const label = isCpp ? 'C++17' : isConsole ? 'Вывод' : (lang || 'Код');
        const dotColor = isCpp ? '#00a8e8' : isConsole ? '#f59e0b' : '#7d8fa8';

        let code = '';
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) {
          code += lines[i] + '\n';
          i++;
        }
        i++; // skip closing ```

        result += `<div class="code-block">
  <div class="code-block-header">
    <span style="display:flex;align-items:center;gap:8px;">
      <span style="width:8px;height:8px;border-radius:50%;background:${dotColor};display:inline-block;"></span>
      <span style="font-weight:600;font-size:11.5px;">${label}</span>
    </span>
  </div>
  <div class="code-block-body"><pre style="margin:0;padding:0;white-space:pre;overflow-x:auto;"><code>${escapeHtml(code.trimEnd())}</code></pre></div>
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

      // Table
      if (/\|/.test(line) && peek(1) && /^\|[-: |]+\|/.test(peek(1).trim())) {
        const headers = line.split('|').slice(1, -1).map(h => h.trim());
        i += 2; // skip header + separator
        let rows: string[][] = [];
        while (i < lines.length && /\|/.test(lines[i])) {
          rows.push(lines[i].split('|').slice(1, -1).map(c => c.trim()));
          i++;
        }
        result += `<div style="overflow-x:auto;margin:1em 0;border-radius:8px;border:1px solid var(--border);">
  <table class="md-table" style="width:100%;border-collapse:collapse;">
    <thead><tr>${headers.map(h => `<th style="padding:8px 12px;text-align:left;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.03em;color:var(--text-2);background:var(--surface-raised);border-bottom:1px solid var(--border);">${processInline(h)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((row, ri) => `<tr style="${ri < rows.length - 1 ? 'border-bottom:1px solid var(--border-subtle);' : ''}">${row.map(c => `<td style="padding:8px 12px;color:var(--text-1);font-size:13.5px;">${processInline(c)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table>
</div>`;
        continue;
      }

      // Empty line
      if (line.trim() === '') {
        i++;
        continue;
      }

      // Paragraph
      let paraLines = [];
      while (i < lines.length && lines[i].trim() !== '' && !/^[>#\-*+\d`]/.test(lines[i])) {
        paraLines.push(lines[i]);
        i++;
      }
      if (paraLines.length > 0) {
        result += `<p class="md-p">${processInline(paraLines.join(' '))}</p>`;
      } else {
        i++;
      }
    }

    return result;
  }, [content]);

  return (
    <div
      className={`md-content ${className}`}
      style={{ fontSize: '14.5px', lineHeight: '1.78', color: 'var(--text-1)' }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function processInline(text: string): string {
  return text
    // Bold
    .replace(/\*\*([^*]+)\*\*/g, '<strong style="font-weight:700;color:var(--text-1);">$1</strong>')
    // Italic
    .replace(/\*([^*]+)\*/g, '<em style="font-style:italic;color:var(--text-2);">$1</em>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code style="font-family:var(--font-mono);font-size:13px;padding:1px 6px;border-radius:5px;background:var(--surface-raised);border:1px solid var(--border);color:var(--accent);">$1</code>')
    // Links
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" style="color:var(--accent);text-decoration:underline;" target="_blank">$1</a>')
    // Strikethrough
    .replace(/~~([^~]+)~~/g, '<del style="opacity:0.6;">$1</del>');
}

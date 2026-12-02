function cell(value: string | number) {
  const text = String(value);
  const literal = typeof value === 'string' && /^[\s\u0000-\u001f]*[=+@-]|^[\t\r\n]/u.test(text) ? "'" + text : text;
  return '"' + literal.replaceAll('"', '""') + '"';
}

export function toCsv(rows: (string | number)[][]) {
  return '\uFEFF' + rows.map(row => row.map(cell).join(',')).join('\r\n') + '\r\n';
}

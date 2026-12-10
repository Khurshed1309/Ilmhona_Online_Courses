// Parse printed Python containers without treating their contents as code.
function canonicalPythonContainer(source) {
  const tokens = source.match(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|[^\s()[\]{},:'"]+|[()[\]{},:]|[^\s]/g) ?? [];
  let index = 0;
  const next = () => tokens[index++];
  function parse(depth) {
    if (depth > 64) throw new Error('Nested output exceeds comparison limit');
    const token = next();
    const close = { '[': ']', '(': ')', '{': '}' }[token];
    if (!close) {
      if (token === 'set' && tokens[index] === '(' && tokens[index+1] === ')') {
        index += 2;
        return ['set',[]];
      }
      if (token === undefined || /^[()[\]{},:]$/.test(token) || token === '"' || token === "'") throw new Error('Expected a literal value');
      return ['atom', token];
    }
    if (tokens[index] === close) {
      index++;
      return [token === '{' ? 'dict' : token, []];
    }
    const entries = [];
    let mapping;
    let comma = false;
    while (index < tokens.length) {
      const value = parse(depth+1);
      const hasValue = token === '{' && tokens[index] === ':';
      if (mapping !== undefined && mapping !== hasValue) throw new Error('Mixed mapping and set output');
      mapping = hasValue;
      if (hasValue) { index++; entries.push([value,parse(depth+1)]); }
      else entries.push(value);
      const separator = next();
      if (separator === close) break;
      if (separator !== ',') throw new Error('Expected a separator');
      comma = true;
      if (tokens[index] === close) { index++; break; }
    }
    if (tokens[index-1] !== close) throw new Error('Unbalanced container');
    if (token === '(' && entries.length === 1 && !comma) throw new Error('Singleton tuple requires a comma');
    if (token === '{') {
      const ordered = entries.map(entry => JSON.stringify(entry)).sort();
      return [mapping ? 'dict' : 'set',ordered];
    }
    return [token,entries];
  }
  const tag = tokens[0];
  if (tag !== '[' && tag !== '{' && tag !== '(' && tag !== 'set') return null;
  try {
    const value = parse(0);
    return index === tokens.length ? JSON.stringify(value) : null;
  } catch {
    return null;
  }
}

module.exports = { canonicalPythonContainer };

const rules = new Set(['coin', 'dice', 'letters', 'lottery', 'ipv4', 'latveria', 'anagram', 'passwords', 'mixed-passwords', 'bingo', 'secret-friend', 'random-line', 'random-name', 'random-file-integers']);
const excluded = /[lI1oO0]/;

/**
 * @param {string} output
 * @param {{outputProperty: string, input: string, isHidden?: boolean, fixtures?: Array<{name: string, content: string}>}} test
 */
function matchesPythonProperties(output, { outputProperty, input, isHidden, fixtures = [] }) {
  const lines = output.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');
  // Some exercises specify a property of one returned string per function call.
  if (outputProperty === 'passwords' || outputProperty === 'mixed-passwords') {
    const [count, length] = input.trim().split(/\s+/).map(Number);
    return Number.isSafeInteger(length) && count === lines.length
      && (!isHidden || count < 8 || new Set(lines).size > 1)
      && lines.every(line => line.length === length && /^[A-Za-z0-9]+$/.test(line) && !excluded.test(line)
        && (outputProperty === 'passwords' || /[A-Z]/.test(line) && /[a-z]/.test(line) && /[0-9]/.test(line)));
  }
  if (outputProperty === 'random-file-integers') {
    const count = Number(input.match(/write_random_numbers\(\s*(\d+)\s*\)/)?.[1]);
    const values = lines.join('\n').trim().split('\n');
    return count === values.length && values.every(line => /^\d{3}$/.test(line) && +line >= 111 && +line <= 777)
      && (!isHidden || count < 8 || new Set(values).size > 1);
  }
  let callText = input.trim();
  let students;
  if (outputProperty === 'secret-friend') {
    const header = callText.match(/^students\s*=\s*\(([\s\S]*?)\)\s*(?=print\(|for )/);
    if (!header) return false;
    students = header[1].match(/['"][^'"]+['"]/g)?.map(name => name.slice(1,-1));
    if (!students?.length) return false;
    callText = callText.slice(header[0].length);
  }
  const calls = [];
  let repeat = 1;
  for (const line of callText.split('\n').map(line => line.trim()).filter(Boolean)) {
    const loop = line.match(/^for _ in range\((\d+)\):$/);
    if (loop) { repeat = Number(loop[1]); continue; }
    if (!line.startsWith('print(') || repeat < 1 || repeat + calls.length > 128) return false;
    calls.push(...Array(repeat).fill(line));
    repeat = 1;
  }
  if (calls.length !== lines.length || !calls.length) return false;
  const varied = new Set(lines).size > 1;
  switch (outputProperty) {
    case 'coin':
      return (!isHidden || varied) && lines.every(line => line === 'Орел' || line === 'Решка');
    case 'dice':
      return (!isHidden || varied) && lines.every(line => /^[1-6]$/.test(line));
    case 'letters':
      return (!isHidden || varied) && lines.every((line, index) => {
        const length = calls[index].match(/\(\s*(\d+)\s*\)\s*\)\s*$/)?.[1];
        return length !== undefined && line.length === Number(length) && /^[A-Za-z]*$/.test(line);
      });
    case 'lottery':
      return (!isHidden || varied) && lines.every(line => {
        if (!/^\d+( \d+){6}$/.test(line)) return false;
        const numbers = line.split(' ').map(Number);
        return numbers[0] >= 1 && numbers.at(-1) <= 49 && numbers.slice(1).every((n, i) => n > numbers[i]);
      });
    case 'ipv4':
      return (!isHidden || varied) && lines.every(line =>
        /^(?:0|[1-9]\d?\d?)(?:\.(?:0|[1-9]\d?\d?)){3}$/.test(line) && line.split('.').every(octet => Number(octet) <= 255));
    case 'latveria':
      return (!isHidden || varied) && lines.every(line => /^[A-Z]{2}\d{1,2}_\d{1,2}[A-Z]{2}$/.test(line));
    case 'anagram':
      return lines.every((line,index) => {
        const match = calls[index].match(/\(\s*(?:'([^']*)'|"([^"]*)")\s*\)\s*\)\s*$/);
        const original = match && (match[1] ?? match[2]);
        return original !== null && line !== original && JSON.stringify([...line].sort()) === JSON.stringify([...original].sort());
      });
    case 'bingo':
      return (!isHidden || varied) && lines.every(line => {
        try {
          const card = JSON.parse(line);
          if (!Array.isArray(card) || card.length !== 5 || !card.every(row => Array.isArray(row) && row.length === 5) || card[2][2] !== 0) return false;
          const picks = card.flat();
          return new Set(picks).size === 25 && picks.every((v,i) => i === 12 ? v === 0 : Number.isInteger(v) && v >= 1 && v <= 75);
        } catch { return false; }
      });
    case 'secret-friend': {
      const keys = [...students].sort();
      const possibilities = new Set();
      const valid = lines.every(line => {
        try {
          const result = JSON.parse(line);
          possibilities.add(JSON.stringify(keys.map(name => result[name])));
          return result && Object.keys(result).length === students.length && students.every(name => Object.hasOwn(result,name) && result[name] !== name)
            && JSON.stringify(Object.values(result).sort()) === JSON.stringify(keys);
        } catch { return false; }
      });
      return valid && (!isHidden || students.length < 3 || possibilities.size > 1);
    }
    case 'random-line':
    case 'random-name': {
      const fixturesByName = new Map(fixtures.map(f => [f.name, f.content.trimEnd().split(/\r?\n/)]));
      return (!isHidden || varied) && lines.every((line,index) => {
        const names = calls[index].match(/['"][^'"]+['"]/g)?.map(s => s.slice(1,-1)) ?? [];
        const first = fixturesByName.get(names[0]);
        if (!first) return false;
        if (outputProperty === 'random-line') return first.includes(line);
        const last = fixturesByName.get(names[1]);
        return Boolean(last?.some(family => first.some(given => line === given+' '+family)));
      });
    }
    default:
      return false;
  }
}

module.exports = { matchesPythonProperties, outputProperties: rules };

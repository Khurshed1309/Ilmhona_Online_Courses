const rules = new Set(['coin', 'dice', 'letters', 'lottery', 'ipv4', 'latveria', 'anagram', 'passwords', 'mixed-passwords']);
const excluded = /[lI1oO0]/;

function matchesPythonProperties(output, { outputProperty, input, isHidden }) {
  const lines = output.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');
  // Some exercises specify a property of one returned string per function call.
  if (outputProperty === 'passwords' || outputProperty === 'mixed-passwords') {
    const [count, length] = input.trim().split(/\s+/).map(Number);
    return Number.isSafeInteger(length) && count === lines.length
      && (!isHidden || count < 8 || new Set(lines).size > 1)
      && lines.every(line => line.length === length && /^[A-Za-z0-9]+$/.test(line) && !excluded.test(line)
        && (outputProperty === 'passwords' || /[A-Z]/.test(line) && /[a-z]/.test(line) && /[0-9]/.test(line)));
  }
  const calls = [];
  let repeat = 1;
  for (const line of input.trim().split('\n').map(line => line.trim()).filter(Boolean)) {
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
    default:
      return false;
  }
}

module.exports = { matchesPythonProperties, outputProperties: rules };

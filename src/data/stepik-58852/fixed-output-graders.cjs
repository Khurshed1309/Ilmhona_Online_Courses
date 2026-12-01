// Original templates plus locally authored completions and expected stdout.
const list = values => '[' + values.map(value => typeof value === 'string' ? "'" + value + "'" : value).join(', ') + ']';
const letters = 'abcdefghijklmnopqrstuvwxyz';
const assignments = {
  1113347: ['print(s[])', 'print(s[7])', ','],
  1113346: ['print(s[])', 'print(s[39])', 'w'],
  1122186: ['print()', 'print(len(s))', '13'],
  1122187: ['print()', 'print(s[3])', 'h'],
  1122190: ['print()', 'print(s[1:5])', 'ytho'],
  1122189: ['print()', 'print(s.strip("#"))', 'Python rocks!'],
  1122191: ['print()', 'print(s.upper())', 'PYTHON ROCKS!'],
  1122185: ['print()', 'print(s.replace("o", "@"))', 'Pyth@n r@cks!'],
  1167241: ['print()', 'print(primes[16])', '59'],
  1167244: ['print()', 'print(primes[-1])', '71'],
  1167240: ['print()', 'print(primes[:6])', '[2, 3, 5, 7, 11, 13]'],
  1167238: ['print()', 'print(min(numbers) + max(numbers))', '13.6618'],
  1167243: ['average = ', 'average = sum(evens) / len(evens)', '11.0'],
  1167242: ['print()', 'rainbow[3] = "Зеленый"\nrainbow[-1] = "Фиолетовый"\nprint(rainbow)', "['Red', 'Orange', 'Yellow', 'Зеленый', 'Blue', 'Indigo', 'Фиолетовый']"],
  1167239: ['', '\nprint(languages[::-1])', "['Lahnda', 'Japanese', 'Russian', 'Portuguese', 'Bengali', 'Arabic', 'Hindi', 'English', 'Spanish', 'Chinese']"],
  1167290: ['print()', 'print(numbers1 * 2 + numbers2 * 9 + numbers3)', '[1, 2, 3, 1, 2, 3, 6, 6, 6, 6, 6, 6, 6, 6, 6, 7, 8, 9, 10, 11, 12, 13]'],
  1183956: ['', 'print([chr(i) * (i - 96) for i in range(97, 123)])', list([...letters].map((letter, index) => letter.repeat(index + 1)))],
  1191497: ['', '\nnumbers[1] = 17\nnumbers.extend([4, 5, 6])\ndel numbers[0]\nnumbers *= 2\nnumbers.insert(3, 25)\nprint(numbers)', '[17, 10, 11, 25, 4, 5, 6, 17, 10, 11, 4, 5, 6]'],
  1191505: ['palindromes = ', 'palindromes = [n for n in range(100, 1001) if str(n) == str(n)[::-1]]',
    list(Array.from({ length: 90 }, (_, i) => (Math.floor(i / 10) + 1) * 101 + (i % 10) * 10))],
  1213959: ['    pass', '    for row in range(8):\n        print(" " * (7 - row) + "*" * (2 * row + 1))',
    '       *\n      ***\n     *****\n    *******\n   *********\n  ***********\n *************\n***************'],
};
const sortSolutions = {
  1158109: ['for i in range(n - 1):\n    for j', 'for i in range(n - 1):\n    swapped = False\n    for j',
    '            a[j], a[j + 1] = a[j + 1], a[j]',
    '            a[j], a[j + 1] = a[j + 1], a[j]\n            swapped = True\n    if not swapped:\n        break'],
  1184864: ['# реализация алгоритма сортировки выбором', 'for i in range(n - 1):\n    smallest = i\n    for j in range(i + 1, n):\n        if a[j] < a[smallest]:\n            smallest = j\n    a[i], a[smallest] = a[smallest], a[i]'],
};

module.exports = function fixedOutputGrader(id, template) {
  let parts = assignments[id];
  if (!parts && [1179322, 1209205, 1191507, 1191506, 1191504, 1158109, 1184864].includes(id)) {
    const [, raw] = template.match(/^[^=]+= \[(.*)\]/) ?? [];
    if (!raw) throw new Error('Не найден оригинальный список задачи ' + id);
    const items = raw.split(', ').map(value => /^'.*'$/.test(value) ? value.slice(1, -1) : Number(value));
    if (sortSolutions[id]) {
      const [from, to, nextFrom, nextTo] = sortSolutions[id];
      const code = template.replace(from, to);
      return [nextFrom ? code.replace(nextFrom, nextTo) : code, [['', list(items.sort((a, b) => a - b))]]];
    }
    if (id === 1179322) parts = ['', '\nprint(len(numbers), numbers[-1], numbers[::-1], "YES" if 5 in numbers and 17 in numbers else "NO", numbers[1:-1], sep="\\n")',
      [items.length, items.at(-1), list(items.toReversed()), items.includes(5) && items.includes(17) ? 'YES' : 'NO', list(items.slice(1, -1))].join('\n')];
    if (id === 1209205) parts = ['', '\nprint(sum(n ** 2 for n in numbers))', String(items.reduce((total, n) => total + n * n, 0))];
    if (id === 1191507) parts = ['new_keywords = ', 'new_keywords = [word[1:] for word in keywords]', list(items.map(word => word.slice(1)))];
    if (id === 1191506) parts = ['lengths = ', 'lengths = [len(word) for word in keywords]', list(items.map(word => word.length))];
    if (id === 1191504) parts = ['new_keywords = ', 'new_keywords = [word for word in keywords if len(word) >= 5]', list(items.filter(word => word.length >= 5))];
  }
  if (!parts) return null;
  const [from, to, output] = parts;
  if (from && !template.includes(from)) throw new Error('Оригинальный шаблон изменился: ' + id);
  return [from ? template.replace(from, to) : template + "\n" + to, [['', output]]];
};

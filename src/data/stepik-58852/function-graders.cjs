// Retain the original main program and complete its function body.
const functions = {
  1210468: ['return km * 0.6214', [['0', '0.0'], ['5', '3.107']]],
  1223214: ['return (x1 + x2) / 2, (y1 + y2) / 2', [['-3\n2\n2\n-5', '-0.5 -1.5']]],
};

module.exports = function functionGrader(id, template) {
  const entry = functions[id];
  if (!entry) return null;
  if (!template.includes('    pass')) throw new Error('Оригинальный шаблон функции изменился: ' + id);
  const [body, tests] = entry;
  return [template.replace('    pass', '    ' + body), tests];
};

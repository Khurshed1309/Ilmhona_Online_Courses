const { parseDocument } = require('htmlparser2');
const serialize = require('dom-serializer').default;

// Keep equivalent example values throughout the prompt, runner inputs and answer bank.
const originalToken = /stepi[ck]|ст[еэ]пик(?:ами|ах|ом|ам|ов|а|у|е|и)?/giu;
function renameExample(text, stepId) {
  // The replacement uses the same letters and length for the set and string exercises.
  const renamed = text.replace(/stepik\.org/gi, 'spiket.example').replace(originalToken, token =>
    token === token.toUpperCase() ? 'SPIKET'
      : token[0] === token[0].toUpperCase() ? 'Spiket' : 'spiket');
  return stepId === 1941129
    ? renamed.replace(/(['"]spiket['"]\s*:\s*\[)115,\s*116,\s*101,\s*112,\s*105,\s*107(\])/g,
      (_, start, end) => start + '115, 112, 105, 107, 101, 116' + end)
    : renamed;
}

function adaptLesson(html, stepId) {
  const editorial = html
    .replace(/Победитель Stepik Awards (20\d\d)/g, 'Лауреат образовательной премии $1 года')
    .replace(/Stepik Awards (20\d\d)/g, 'образовательная премия $1 года')
    .replace('на Stepik и проверенные учебные материалы', 'на проверенные учебные материалы')
    .replace('занимающие первые места на Stepik', 'получающие высокие оценки учащихся')
    .replace('На платформе Stepik им создано', 'Он создал')
    .replace('наша ❤️ платформа Stepik', 'учебная платформа Ilmhona');
  if (stepId === 11054702) {
    return editorial.replace('https://stepik.org/api/courses/68343', 'https://jsonplaceholder.typicode.com/todos/1');
  }
  if (stepId === 11054786) {
    return editorial.replace(
      /https:\/\/stepik\.org\/api\/courses\/68343([\s\S]*?<\/code><\/pre>)[\s\S]*?<\/details>/,
      'https://jsonplaceholder.typicode.com/todos/1$1\n' +
      '<p>Тестовый API возвращает одну запись. Метод <code>json()</code> преобразует её в словарь Python:</p>\n' +
      '<pre><code class="language-python">{\'userId\': 1, \'id\': 1, \'title\': \'delectus aut autem\', \'completed\': False}</code></pre>',
    ).replaceAll('https://stepik.org/lesson/444816/step/16', 'https://jsonplaceholder.typicode.com/todos')
      .replaceAll('discussion=13007048', 'userId=1').replaceAll('thread=solutions', 'completed=false')
      .replace("'discussion': 13007048, 'thread': 'solutions'", "'userId': 1, 'completed': 'false'");
  }
  // Rewrite displayed text and literals without changing source URLs used to resolve media.
  if (!/stepi[ck]|ст[еэ]пик/iu.test(editorial)) return editorial;
  const document = parseDocument(editorial, { decodeEntities: true });
  function visit(node) {
    if (node.type === 'text') node.data = renameExample(node.data, stepId);
    for (const attr of ['alt', 'title']) {
      if (node.attribs?.[attr]) node.attribs[attr] = renameExample(node.attribs[attr], stepId);
    }
    node.children?.forEach(visit);
  }
  visit(document);
  return serialize(document, { encodeEntities: 'utf8' });
}

function adaptValues(value, stepId) {
  if (typeof value === 'string') return renameExample(value, stepId);
  if (Array.isArray(value)) return value.map(item => adaptValues(item, stepId));
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, val]) => [key, adaptValues(val, stepId)]));
}

function adaptRevision(revision) {
  for (const step of revision.steps) {
    const meta = JSON.parse(step.quizData);
    const { sourceId } = meta;
    step.title = renameExample(step.title, sourceId);
    if (meta.interaction) meta.interaction = adaptValues(meta.interaction, sourceId);
    if (meta.accepted) meta.accepted = adaptValues(meta.accepted, sourceId);
    step.quizData = JSON.stringify(meta);
    for (const field of ['starterCode', 'solutionCode']) step[field] = adaptValues(step[field], sourceId);
    if (step.testCases !== null) {
      const cases = JSON.parse(step.testCases);
      for (const test of cases.filter(test => !test.isHidden)) {
        for (const field of ['input', 'expectedOutput', 'fixtures', 'sampleAssignments']) {
          if (Object.hasOwn(test, field)) test[field] = adaptValues(test[field], sourceId);
        }
      }
      step.testCases = JSON.stringify(cases);
    }
  }
  return revision;
}

module.exports = { adaptLesson, adaptRevision };

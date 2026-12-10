const { parseDocument } = require('htmlparser2');
const { findAll, textContent } = require('domutils');

function publicTextFixtures(html) {
  const directory = new Map();
  const nodes = findAll(node => node.name === 'details', parseDocument(html).children);
  for (const node of nodes) {
    const summary = node.children.find(child => child.name === 'summary');
    const pre = node.children.find(child => child.name === 'pre');
    const name = summary && textContent(summary).trim();
    if (!pre || !name || !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,59}\.(?:txt|csv)$/.test(name)) continue;
    const content = textContent(pre);
    if (directory.has(name) && directory.get(name) !== content) throw new Error('Неоднозначный открытый файл урока');
    directory.set(name, content);
  }
  return directory;
}

module.exports = { publicTextFixtures };

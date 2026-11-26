const { cpSync, mkdirSync, existsSync, rmSync } = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const monacoDir = path.join(root, 'node_modules', 'monaco-editor');
const source = path.join(monacoDir, 'min', 'vs');
const target = path.join(root, 'public', 'monaco', 'vs');
if (!existsSync(path.join(source, 'loader.js'))) throw new Error('Monaco loader asset is missing.');
mkdirSync(path.dirname(target), { recursive: true });
rmSync(target, { recursive: true, force: true });
cpSync(source, target, { recursive: true });
const license = path.join(monacoDir, 'LICENSE');
if (existsSync(license)) cpSync(license, path.join(root, 'public', 'monaco', 'LICENSE'));

const notices = path.join(monacoDir, 'ThirdPartyNotices.txt');
if (existsSync(notices)) cpSync(notices, path.join(root, 'public', 'monaco', 'ThirdPartyNotices.txt'));

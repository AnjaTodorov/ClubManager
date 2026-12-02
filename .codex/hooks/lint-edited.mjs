import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
let input = '';
for await (const chunk of process.stdin.setEncoding('utf8')) input += chunk;

const { cwd = root, tool_input: { command = '' } = {} } = JSON.parse(input);
const files = new Set();
for (const match of command.matchAll(/^\*\*\* (?:Add File|Update File|Move to): (.+)\r?$/gm)) {
  const path = resolve(cwd, match[1].trim());
  const file = relative(root, path).split(sep).join('/');
  if (/^(backend|frontend)\/src\/.+\.tsx?$/.test(file) && existsSync(path)) files.add(file);
}

if (files.size > 0) {
  const eslint = resolve(root, 'node_modules/eslint/bin/eslint.js');
  const result = spawnSync(process.execPath, [eslint, '--max-warnings', '0', '--', ...files], {
    cwd: root,
    encoding: 'utf8',
  });
  const status = result.status === 0 ? 'passed' : 'failed';
  const output = [result.error?.message, result.stdout?.trim(), result.stderr?.trim()].filter(Boolean);
  const message = [`ESLint ${status} for ${[...files].join(', ')}`, ...output].join('\n');
  process.stdout.write(JSON.stringify({ systemMessage: message }));
}

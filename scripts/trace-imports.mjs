// 沿 import 图走一遍：从给定的入口模块出发，能到达哪些源码模块。用来回答"摇树为什么没摇掉 X"——
// 打印可达模块的数量、到达某个子串的第一条引用链。
// 用法：node scripts/trace-imports.mjs <入口 文件…> [--find <路径子串>]
//   入口相对仓库根目录，例如 src/base/buttons/mei-button.vue。只解析库源码里的 @/ 别名和相对路径。
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import ts from 'typescript';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const argv = process.argv.slice(2);
const findIndex = argv.indexOf('--find');
const FIND = findIndex >= 0 ? argv[findIndex + 1] : null;
const entries = argv.filter((arg, index) => !arg.startsWith('--') && index !== findIndex + 1).map((entry) => resolve(ROOT, entry));
if (entries.length === 0) {
  console.error('用法：node scripts/trace-imports.mjs <入口 文件…> [--find <路径子串>]');
  process.exit(2);
}

const EXTS = ['', '.ts', '.vue', '/index.ts'];
function resolveSpec(from, spec) {
  if (spec.startsWith('@/')) {
    const base = join(ROOT, 'src', spec.slice(2));
    for (const ext of EXTS) if (existsSync(base + ext)) return base + ext;
  } else if (spec.startsWith('.')) {
    const base = resolve(dirname(from), spec);
    for (const ext of EXTS) {
      const candidate = base + ext;
      if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
    }
  }
  return null;
}

function importsOf(file) {
  const code = readFileSync(file, 'utf8');
  if (!file.endsWith('.ts')) {
    // .vue：只看两个 script 块里的静态 import
    return [...code.matchAll(/^import\s+(?:type\s+)?[^;]*?from\s+['"]([^'"]+)['"]/gm)].map((match) => match[1]);
  }
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
  const specs = [];
  const visit = (node) => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      // `import type` 在运行时不存在，不算
      const isTypeOnly = (ts.isImportDeclaration(node) && node.importClause?.isTypeOnly) || (ts.isExportDeclaration(node) && node.isTypeOnly);
      if (!isTypeOnly) specs.push(node.moduleSpecifier.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return specs;
}

const seen = new Set();
const parent = new Map();
const queue = [...entries];
for (const entry of entries) parent.set(entry, null);
while (queue.length > 0) {
  const file = queue.shift();
  if (seen.has(file)) continue;
  seen.add(file);
  for (const spec of importsOf(file)) {
    const next = resolveSpec(file, spec);
    if (next && !seen.has(next) && !parent.has(next)) {
      parent.set(next, file);
      queue.push(next);
    }
  }
}

const shown = (file) => file.replace(`${ROOT}/`, '');
console.log(`可达的源码模块：${seen.size} 个`);
for (const entry of entries) console.log(`  入口 ${shown(entry)}`);
if (FIND) {
  const hit = [...seen].find((file) => file.includes(FIND));
  if (!hit) {
    console.log(`没有到达包含"${FIND}"的模块`);
  } else {
    const chain = [];
    for (let cursor = hit; cursor; cursor = parent.get(cursor)) chain.push(shown(cursor));
    console.log(`到达 ${shown(hit)} 的引用链：`);
    console.log(chain.reverse().map((line, index) => `${index === 0 ? '' : '  '.repeat(index)}${index === 0 ? '' : '└─ '}${line}`).join('\n'));
  }
}

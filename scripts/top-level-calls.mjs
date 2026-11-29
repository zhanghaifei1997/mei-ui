// 源码级的顶层副作用扫描：列出 src 下每个模块（.ts 的顶层、.vue 两个 script 块的顶层）里"在模块加载时就会执行的调用"。
//
// 模块顶层的调用（`const PEOPLE = [person('p1', …)]`、`const map = new Map()`、`createIcon(…)`）如果没有
// `/* @__PURE__ */` 标注、被调函数也没有 `#__NO_SIDE_EFFECTS__`，使用方的打包器就必须保留这条语句和它引用的一切。
// 一个按钮带进来几十 KB 的演示数据，通常就是这类语句造成的。摇树失效时先跑这个，再给对应的辅助函数加标注。
//
// 用法：node scripts/side-effects.mjs --src [目录…] [--callee <名字>] [--list]
//   不给目录时扫 src。按被调函数汇总（哪些函数在顶层被调用了多少次、在哪些文件）。
//   --list 逐条列出调用点。
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'vue/compiler-sfc';
import ts from 'typescript';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const LIST = argv.includes('--list');
const calleeIndex = argv.indexOf('--callee');
const CALLEE = calleeIndex >= 0 ? argv[calleeIndex + 1] : null;
const targets = argv.filter((arg, index) => !arg.startsWith('--') && index !== calleeIndex + 1);
if (targets.length === 0) targets.push('src');

/** 文件头到函数声明之间有 NO_SIDE_EFFECTS 标注：它的所有调用都没有副作用 */
const noSideEffectsFunctions = new Set();

function walk(dir, found = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, found);
    else if (/\.(ts|vue)$/.test(name) && !name.endsWith('.d.ts')) found.push(path);
  }
  return found;
}

/** 收集一个脚本块里的 NO_SIDE_EFFECTS 函数和 PURE 调用 */
function collectAnnotations(code) {
  for (const match of code.matchAll(/#\s*__NO_SIDE_EFFECTS__\s*\*\/\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/g)) noSideEffectsFunctions.add(match[1]);
  // 被标注的调用本身不需要记录位置：判断时看调用前面紧挨着的文本
}

/** 顶层语句里的调用（不进入函数体） */
function topLevelCalls(sourceFile, code, blockOffset, report) {
  const lineOf = (node) => sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1 + blockOffset;
  const isAnnotated = (node) => {
    const start = node.getStart(sourceFile);
    const before = code.slice(Math.max(0, start - 60), start);
    return before.endsWith('*/') && /@__PURE__\s*\*$/.test(before.slice(0, -2));  };
  const visit = (node, topLevel) => {
    if (ts.isArrowFunction(node) || ts.isFunctionExpression(node) || ts.isFunctionDeclaration(node)) return;
    if ((ts.isCallExpression(node) || ts.isNewExpression(node)) && topLevel) {
      const callee = node.expression.getText(sourceFile);
      const name = callee.split('.')[0];
      const known = /^(Symbol|Object\.freeze|Object\.create|defineComponent|shallowRef|ref|reactive|computed|readonly)$/;
      if (!isAnnotated(node) && !noSideEffectsFunctions.has(name) && !known.test(callee)) {
        report.push({ file: null, line: lineOf(node), callee, kind: ts.isNewExpression(node) ? 'new' : 'call' });
      }
      // 调用的参数里再找（数组字面量里的辅助函数调用：`[person('p1', …)]`）
      if (node.arguments) for (const argument of node.arguments) visit(argument, true);
      return;
    }
    // 顶层语句里除了函数体，其它都算顶层（数组、对象字面量、属性访问器之外）
    if (ts.isPropertyAssignment(node) && node.initializer) {
      visit(node.initializer, topLevel);
      return;
    }
    ts.forEachChild(node, (child) => visit(child, topLevel));
  };
  for (const statement of sourceFile.statements) {
    if (ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement) || ts.isTypeAliasDeclaration(statement) || ts.isInterfaceDeclaration(statement)) continue;
    visit(statement, true);
  }
}

const findings = [];
const files = [...new Set(targets.flatMap((target) => walk(resolve(ROOT, target))))].sort();
for (const file of files) {
  const shown = relative(ROOT, file);
  const code = readFileSync(file, 'utf8');
  if (file.endsWith('.vue')) {
    const { descriptor } = parse(code, { filename: file });
    // 只看普通的 <script> 块：<script setup> 的顶层代码在编译后位于 setup() 里，只在组件实例化时执行，不是模块加载时的副作用
    for (const block of [descriptor.script]) {
      if (!block) continue;
      collectAnnotations(block.content);
      const sourceFile = ts.createSourceFile(file + '.ts', block.content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
      topLevelCalls(sourceFile, block.content, block.loc.start.line - 1, findings);
    }
  } else {
    collectAnnotations(code);
    const sourceFile = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    topLevelCalls(sourceFile, code, 0, findings);
  }
  for (const finding of findings) if (finding.file === null) finding.file = shown;
}

const filtered = CALLEE ? findings.filter((finding) => finding.callee === CALLEE || finding.callee.split('.')[0] === CALLEE) : findings;
const byCallee = new Map();
for (const finding of filtered) {
  const entry = byCallee.get(finding.callee) ?? { count: 0, files: new Set() };
  entry.count += 1;
  entry.files.add(finding.file);
  byCallee.set(finding.callee, entry);
}
console.log(`顶层调用：${files.length} 个文件，${filtered.length} 处（未标注 PURE，被调函数也没有 #__NO_SIDE_EFFECTS__）`);
for (const [callee, entry] of [...byCallee.entries()].sort((a, b) => b[1].count - a[1].count)) {
  console.log(`  ${String(entry.count).padStart(4)}  ${callee}()  在 ${entry.files.size} 个文件`);
}
if (LIST) for (const finding of filtered.slice(0, 200)) console.log(`    ${finding.file}:${finding.line}  ${finding.kind} ${finding.callee}(…)`);

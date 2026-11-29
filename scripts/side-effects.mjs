// 列出 dist/index.js 顶层的副作用语句：它们决定使用方的打包器能不能摇掉没用到的东西。
// 顶层的函数调用、new、属性赋值……只要没有 `/* @__PURE__ */` 标注，使用方就必须保留它和它引用的一切；
// 一个模块顶层有副作用，这个模块就摇不掉。摇树失效时先跑这个。
// 用法：node scripts/side-effects.mjs [dist/index.js]
//   --check  有任何一条顶层副作用就退出码 1（给 pnpm check 用；库自己的顶层副作用应当是 0）
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import ts from 'typescript';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const file = process.argv.slice(2).find((arg) => !arg.startsWith('--')) ?? 'dist/index.js';
const CHECK = process.argv.includes('--check');
const code = readFileSync(resolve(ROOT, file), 'utf8');
const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);

/** 这段文本前面紧挨着的是不是 PURE 标注 */
const isPure = (node) => /\/\*\s*@__PURE__\s*\*\/\s*$/.test(code.slice(Math.max(0, node.getStart(source) - 40), node.getStart(source)));
const KNOWN_PURE = /^(Symbol|Object\.freeze|Object\.create)$/;

/** 表达式里有没有"没标注PURE的调用" */
function impureCalls(expr, found) {
  if (!expr) return;
  const visit = (node) => {
    // 函数体内部的调用不算：函数不调用就不执行
    if (ts.isArrowFunction(node) || ts.isFunctionExpression(node) || ts.isFunctionDeclaration(node)) return;
    if ((ts.isCallExpression(node) || ts.isNewExpression(node)) && !isPure(node)) {
      const callee = node.expression.getText(source);
      if (!KNOWN_PURE.test(callee)) found.push(`${callee}(…)`);
    }
    ts.forEachChild(node, visit);
  };
  visit(expr);
}

const effects = [];
for (const statement of source.statements) {
  if (ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement)) continue;
  if (ts.isImportDeclaration(statement) || ts.isImportEqualsDeclaration(statement)) continue;
  if (ts.isExportDeclaration(statement) || ts.isExportAssignment(statement)) continue;
  if (ts.isVariableStatement(statement)) {
    for (const declaration of statement.declarationList.declarations) {
      const found = [];
      impureCalls(declaration.initializer, found);
      // 数组/对象字面量里的每一项也要看：`[{ icon: createIcon(…) }]`
      if (found.length > 0) effects.push(`第 ${source.getLineAndCharacterOfPosition(statement.getStart(source)).line + 1} 行  ${declaration.name.getText(source).slice(0, 40)} = ${found[0]}${found.length > 1 ? `  …（共 ${found.length} 处）` : ''}`);
    }
    continue;
  }
  if (ts.isTypeAliasDeclaration(statement) || ts.isInterfaceDeclaration(statement) || ts.isEnumDeclaration(statement) || ts.isModuleDeclaration(statement)) continue;
  effects.push(`第 ${source.getLineAndCharacterOfPosition(statement.getStart(source)).line + 1} 行  ${statement.getText(source).slice(0, 100)}`);
}

if (effects.length === 0) {
  console.log(`${file}：顶层没有副作用语句`);
} else {
  console.log(`${file}：${effects.length} 条顶层副作用语句（使用方的打包器会保留它们及它们引用的模块）`);
  for (const line of effects.slice(0, 60)) console.log(`  - ${line}`);
  if (effects.length > 60) console.log(`  … 还有 ${effects.length - 60} 条`);
}
if (CHECK && effects.length > 0) process.exit(1);

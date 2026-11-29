// 把类型产物（dist/types）里的 `@/` 路径别名改写成相对路径。build:types 的最后一步。
//
// vue-tsc 生成 .d.ts 时会原样保留源码里的路径别名。别名只在库自己的 tsconfig 的 paths 里有效，
// 使用方解析不了——于是 '@mei/ui' 的每个导出在库外都是 any（运行时正常，类型全丢）。
// 改写后每条引用都能从 .d.ts 文件自身的位置解析到 dist/types 里的另一个文件。
//
// 用法：node scripts/fix-type-paths.mjs
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';

const OUT = join(process.cwd(), 'dist', 'types');
// 引号紧跟 @/：import / export … from / import() 里的模块说明符都是这个形状
const ALIAS = /(['"])@\//g;

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const file = join(dir, name);
    if (statSync(file).isDirectory()) walk(file);
    else if (name.endsWith('.d.ts')) files.push(file);
  }
})(OUT);

let changed = 0;
const left = [];
for (const file of files) {
  const source = readFileSync(file, 'utf8');
  if (!source.includes('@/')) continue;
  // 从当前文件所在目录走到 dist/types：''（就在根下）→ './'，'../..' → '../../'
  const up = relative(dirname(file), OUT).split(sep).join('/');
  const prefix = up === '' ? './' : `${up}/`;
  const next = source.replace(ALIAS, (_match, quote) => `${quote}${prefix}`);
  if (next === source) {
    // 有 @/ 但不是模块说明符（注释里的路径之类），不用管
    continue;
  }
  writeFileSync(file, next);
  changed += 1;
  if (ALIAS.test(next)) left.push(file);
  ALIAS.lastIndex = 0;
}

console.log(`类型产物别名改写：${changed} / ${files.length} 个 .d.ts`);
if (left.length) {
  console.error(`仍有 ${left.length} 个文件残留 '@/'：`);
  for (const file of left.slice(0, 10)) console.error(`  ${relative(OUT, file)}`);
  process.exit(1);
}

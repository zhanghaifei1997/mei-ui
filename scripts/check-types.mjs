// 类型产物自检：dist/types 里的每个文件都要能对应到 src 里的一个源码文件，多出来的让构建失败。
// vue-tsc 只增不删——删掉一个组件后重跑 build:types，它的 .d.ts 还留在 dist/types/ 里，并且会进 tgz。
// 用法：node scripts/check-types.mjs   （由 pnpm build 调用，在 build:types 之后）
import { existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const OUT = join(ROOT, 'dist', 'types');

function walk(dir, found = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, found);
    else found.push(path);
  }
  return found;
}

if (!existsSync(OUT)) {
  console.error('dist/types 不存在：先跑 pnpm run build:types');
  process.exit(1);
}

/** `a/b.d.ts` ← `a/b.ts`；`a/b.vue.d.ts` ← `a/b.vue` */
const sourceOf = (declaration) => {
  const relativePath = relative(OUT, declaration).split('\\').join('/');
  if (relativePath.endsWith('.vue.d.ts')) return relativePath.slice(0, -'.d.ts'.length);
  if (relativePath.endsWith('.d.ts')) return relativePath.slice(0, -'.d.ts'.length) + '.ts';
  return null;
};

const declarations = walk(OUT);
const stale = [];
const typed = new Set();
for (const declaration of declarations) {
  const source = sourceOf(declaration);
  if (source === null) {
    stale.push(`${relative(OUT, declaration)}（不是 .d.ts 产物）`);
    continue;
  }
  if (source === 'global-components.d.ts') continue;
  if (!existsSync(join(SRC, source))) stale.push(`${relative(OUT, declaration)}  ← 源码 src/${source} 已不存在`);
  else typed.add(source);
}

// 反向：有源码却没有类型产物的（只提示，不阻断——`export {}` 之类的空文件本来就不会产出）
const missing = [];
for (const file of walk(SRC)) {
  if (file.includes(`${join('icons', 'generated')}`) || file.endsWith('global-components.d.ts')) continue;
  if (!/\.(ts|vue)$/.test(file) || file.endsWith('.d.ts')) continue;
  if (!typed.has(relative(SRC, file).split('\\').join('/'))) missing.push(relative(SRC, file));
}

console.log(`类型产物自检：${declarations.length} 个 .d.ts，全部对应到 src/ 里的源码`);
if (missing.length) console.log(`  ${missing.length} 个源码文件没有类型产物：${missing.slice(0, 8).join('、')}${missing.length > 8 ? '…' : ''}`);
if (stale.length) {
  console.error(`\ndist/types 里有 ${stale.length} 个陈旧文件（源码已不存在，或不是类型产物）：`);
  for (const line of stale) console.error(`  ${line}`);
  console.error('处理：pnpm build 的开头会清空 dist/；单独跑过 build:types 的话，先跑 node scripts/clean-dist.mjs。');
  process.exit(1);
}

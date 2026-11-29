// 生成全局组件类型声明 src/types/global-components.d.ts：把每个 Mei* 组件登记为 Vue 模板里的全局组件，
// 这样演示站（以及任何全局注册 MeiUI 的项目）不 import 也能拿到 <MeiButton> 的类型检查。
// 用法：node scripts/build-global-types.mjs   （由 typecheck / build 自动调用）
import { readdirSync, mkdirSync, writeFileSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const OUT = join(SRC, 'types', 'global-components.d.ts');

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      if (entry !== 'generated' && entry !== 'types') files.push(...walk(path));
    } else if (entry.endsWith('.vue')) files.push(path);
  }
  return files;
}

const entries = [];
for (const file of walk(SRC).sort()) {
  const text = readFileSync(file, 'utf8');
  const name = /defineOptions\(\{\s*name:\s*'(Mei[A-Za-z0-9]+)'/.exec(text)?.[1];
  if (!name) continue;
  entries.push({ name, path: `@/${relative(SRC, file).split(sep).join('/')}` });
}

const body = `/* 由 scripts/build-global-types.mjs 生成，请勿手改：全部 Mei* 组件的全局注册类型。 */
declare module 'vue' {
  export interface GlobalComponents {
${entries.map(({ name, path }) => `    ${name}: typeof import('${path}')['default'];`).join('\n')}
  }
}

export {};
`;
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, body);
console.log(`全局组件类型 ${entries.length} 个 → ${relative(ROOT, OUT)}`);

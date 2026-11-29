// MeiUI 图标：上游用 @remixicon/react 的图标组件引用（leadingIcon={RiAddLine}）。Vue 版不依赖 React，
// 而是把用到的 Remix Icon 生成为独立的模块：每个图标一个 Vue 组件，渲染 <svg><use href="#mei-ri-*">，
// 首次挂载时把图标路径放进一张按需注入的雪碧图。逐个模块生成是为了能按需 tree-shaking。
//
// 用法：node scripts/build-icons.mjs   （扫描 src/ 与 dev/src 里出现的所有 Ri* 标识符，写入 src/icons/generated/）
// 生成是原子的：先写进临时目录，再整体替换，避免并发构建时读到半成品。
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync, renameSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const DEV_SRC = join(ROOT, 'dev', 'src');
const ICONS = join(ROOT, 'node_modules', 'remixicon', 'icons');
const OUT = join(SRC, 'icons', 'generated');
const STAGING = join(SRC, 'icons', 'generated.next');

/** 扫描目录下 .vue / .ts 文件里引用的图标组件名（跳过生成目录） */
function collectUsed(dir, found = new Set()) {
  if (!existsSync(dir)) return found;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'generated' && entry.name !== 'generated.next') collectUsed(path, found);
    } else if (/\.(vue|ts)$/.test(entry.name)) {
      const text = readFileSync(path, 'utf8');
      for (const match of text.matchAll(/\bRi([A-Z0-9][A-Za-z0-9]*)\b/g)) found.add(`Ri${match[1]}`);
    }
  }
  return found;
}

/** RiDeleteBin6Line → delete-bin-6-line；Ri24HoursLine → 24-hours-line */
const toKebab = (pascal) =>
  pascal
    .slice(2)
    .split(/(?=[A-Z])/)
    .flatMap((part) => part.split(/(?<=\d)(?=\D)|(?<=\D)(?=\d)/))
    .map((part) => part.toLowerCase())
    .join('-');

const toPascal = (kebab) =>
  kebab
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

/** 索引 remixicon 包里的全部图标文件 */
const available = new Map();
for (const category of readdirSync(ICONS)) {
  const dir = join(ICONS, category);
  for (const file of readdirSync(dir)) {
    if (file.endsWith('.svg')) available.set(file.slice(0, -4), join(dir, file));
  }
}

const used = [...new Set([...collectUsed(SRC), ...collectUsed(DEV_SRC)])].sort();
const missing = [];
const modules = [];
for (const name of used) {
  const kebab = toKebab(name);
  const file = available.get(kebab);
  if (!file) {
    missing.push(name);
    continue;
  }
  const svg = readFileSync(file, 'utf8').trim();
  const inner = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  modules.push({ name, kebab, inner });
}

rmSync(STAGING, { recursive: true, force: true });
mkdirSync(STAGING, { recursive: true });
const HEADER = '/* 由 scripts/build-icons.mjs 生成，请勿手改。图标来自 Remix Icon（Remix Design，Remix Icon License v1.0）。 */\n';
// `/* @__PURE__ */`：每个图标模块顶层都调用一次 createIcon()。不标注的话，使用方的打包器分不清它有没有副作用，
// 只要可达就整段保留——而图标桶文件（index.ts）可达就等于 223 个图标全部进产物。
for (const { name, kebab, inner } of modules) {
  writeFileSync(STAGING + `/${kebab}.ts`, `${HEADER}import { createIcon } from '../create-icon';\n\nexport const ${name} = /* @__PURE__ */ createIcon('${name}', '${inner}');\n`);
}
writeFileSync(
  STAGING + '/index.ts',
  '/* 由 scripts/build-icons.mjs 生成，请勿手改。 */\n' +
    modules.map(({ kebab }) => `export { Ri${toPascal(kebab)} } from './${kebab}';`).join('\n') +
    '\n',
);
rmSync(OUT, { recursive: true, force: true });
renameSync(STAGING, OUT);

console.log(`图标 ${modules.length} 个（remixicon ${available.size} 个可选）${missing.length ? `；未找到：${missing.join(', ')}` : ''}`);
if (missing.length) process.exitCode = 1;

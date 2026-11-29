// 生成分层出口文件：src/base/index.ts、src/blocks/index.ts、src/charts/index.ts、src/templates/index.ts。
// 每个家族目录（如 src/base/avatar/）自带一个 index.ts；这里只是把"磁盘上存在哪些家族"汇总成 export *。
// 每次都从磁盘状态整体重新生成，所以多个移植者并行新增家族时互不覆盖。
// 用法：node scripts/build-barrels.mjs
import { readdirSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const LAYERS = ['base', 'blocks', 'charts', 'templates'];

for (const layer of LAYERS) {
  const dir = join(SRC, layer);
  if (!existsSync(dir)) continue;
  const families = readdirSync(dir)
    .filter((name) => statSync(join(dir, name)).isDirectory() && existsSync(join(dir, name, 'index.ts')))
    .sort((a, b) => a.localeCompare(b));
  const header = `/* MeiUI ${layer} 层出口。由 scripts/build-barrels.mjs 生成，请勿手改：新增家族目录并在其中放 index.ts 后重新生成。 */\n`;
  writeFileSync(join(dir, 'index.ts'), header + families.map((name) => `export * from './${name}';`).join('\n') + '\n');
  console.log(`src/${layer}/index.ts  ${families.length} 个家族`);
}

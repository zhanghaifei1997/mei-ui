// 移植过程中每次都要跑的准备步骤，按顺序一次做完：
//   1. 扫描源码里用到的 Remix 图标并生成图标模块
//   2. 汇总各层出口（src/base/index.ts 等）
//   3. 生成全局组件类型声明
// 用法：node scripts/prepare.mjs   （然后跑 npx vue-tsc --noEmit -p tsconfig.json）
import { spawnSync } from 'node:child_process';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPTS = resolve(dirname(fileURLToPath(import.meta.url)));
for (const script of ['build-icons.mjs', 'build-barrels.mjs', 'build-global-types.mjs']) {
  const result = spawnSync(process.execPath, [join(SCRIPTS, script)], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

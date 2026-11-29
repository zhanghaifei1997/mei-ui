// 发布构建的第一步：清空 dist/。
// vite.config.ts 里 emptyOutDir 是关着的（样式先于 JS 写进 dist/，不能被 JS 构建清掉），
// 所以由这里负责：不清理的话，删掉的源码文件会在 dist/types/ 里留下陈旧的 .d.ts，并被 pnpm pack 打进包里。
// 用法：node scripts/clean-dist.mjs   （由 pnpm build 调用）
import { existsSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');

if (existsSync(DIST)) {
  const removed = readdirSync(DIST);
  for (const name of removed) {
    const path = join(DIST, name);
    rmSync(path, { recursive: statSync(path).isDirectory(), force: true });
  }
  console.log(`已清空 dist/（${removed.length} 项）`);
} else {
  console.log('dist/ 不存在，无需清理');
}

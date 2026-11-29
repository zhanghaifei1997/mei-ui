// 给演示站的页面截图，用来和 BoardUI 原站逐项做视觉对照。
// 用法：node scripts/shots.mjs [<playwright-core 目录> "<Chrome>"] <slug[,slug2…]|all> [--dark] [--rtl] [--out 目录] [--full]
//   前两个参数可以省略：省略时按环境变量 / verify/local.config.json / 自动探测取（见 scripts/browser-tooling.mjs）。
// 只访问本机演示站（http://127.0.0.1:5180），不访问任何外部地址。
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveBrowserTooling } from './browser-tooling.mjs';

// 第一个参数是 playwright-core 的目录时，按旧写法 positional 取；否则交给 resolveBrowserTooling
const argv = process.argv.slice(2);
const toolingArgs = existsSync(join(argv[0] ?? '', 'package.json')) ? [argv.shift(), argv.shift()] : [];
const tooling = resolveBrowserTooling(toolingArgs);
if (!tooling) process.exit(2);
const [slugsArg, ...flags] = argv;
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://127.0.0.1:5180';
const DARK = flags.includes('--dark');
const RTL = flags.includes('--rtl');
const FULL = flags.includes('--full');
const outIndex = flags.indexOf('--out');
const OUT = outIndex >= 0 ? flags[outIndex + 1] : join(ROOT, 'shots');
const require = createRequire(join(tooling.playwrightCoreDir, 'package.json'));
const { chromium } = require('playwright-core');

// 演示站目录里的全部 slug（与 dev/src/catalog.ts 保持同步：直接扫描文件名）
const slugs = slugsArg === 'all' ? allSlugs() : slugsArg.split(',').filter(Boolean);
function allSlugs() {
  const dir = join(ROOT, 'dev/src/demos');
  return readdirSyncSafe(dir)
    .filter((name) => name.endsWith('.vue'))
    .map((name) => name.slice(0, -4));
}
function readdirSyncSafe(dir) {
  return readdirSync(dir);
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: tooling.chrome, headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 2,
  locale: 'zh-CN',
});
const page = await context.newPage();
const errors = [];
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});
page.on('pageerror', (error) => errors.push(String(error.message || error)));

for (const slug of slugs) {
  await page.goto(`${BASE}/#/${slug}`, { waitUntil: 'load' });
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  if (DARK) await page.evaluate(() => document.documentElement.classList.add('dark'));
  else await page.evaluate(() => document.documentElement.classList.remove('dark'));
  if (RTL) await page.evaluate(() => (document.documentElement.dir = 'rtl'));
  // 等字体和入场过渡稳定
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(450);
  // 把视口拉到整页高：定位引擎会在触发器滚出视口时隐藏浮层，截图时让所有演示都留在视口内
  const fullHeight = await page.evaluate(() => Math.min(6000, Math.max(1000, document.documentElement.scrollHeight)));
  await page.setViewportSize({ width: 1440, height: fullHeight });
  await page.waitForTimeout(350);
  // 演示里的交互钩子：给带 data-shot-contextmenu 的元素派发右键事件，带 data-shot-hover 的派发指针移入
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('[data-shot-contextmenu]')) {
      const r = el.getBoundingClientRect();
      el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
    }
  });
  await page.waitForTimeout(450);
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('[data-shot-hover]')) {
      const r = el.getBoundingClientRect();
      el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerType: 'mouse' }));
    }
  });
  await page.waitForTimeout(450);
  const file = join(OUT, `${slug}${DARK ? '-dark' : ''}${RTL ? '-rtl' : ''}.png`);
  // 视口已经是整页高，直接截视口：截某个元素会先滚动页面，而右键菜单这类组件一滚动就会关闭
  const target = page;
  await target.screenshot({ path: file });
  console.log(`${slug}${DARK ? ' (dark)' : ''}${RTL ? ' (rtl)' : ''} → ${file}`);
}
await browser.close();
if (errors.length) {
  console.log(`\n页面控制台报错 ${errors.length} 条：`);
  for (const error of [...new Set(errors)].slice(0, 12)) console.log('  -', error.slice(0, 300));
}

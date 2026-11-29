// 给演示站的页面做 DOM / 控制台核对：打印控制台报错、失败请求，以及匹配选择器的第一个元素的外层 HTML。
// 用来和 BoardUI 原站的 DOM 逐项对照（角色、aria-*、data-*）。
// 用法：node scripts/probe.mjs [<playwright-core 目录> "<Chrome>"] <slug> [css 选择器] [--html 全文] [--dark] [--rtl] [--count]
//   前两个参数可以省略：省略时按环境变量 / verify/local.config.json / 自动探测取（见 scripts/browser-tooling.mjs）。
//   不给选择器时只打印控制台与失败请求；--count 打印匹配数量而不是 HTML。
// 只访问本机演示站（http://127.0.0.1:5180），不访问任何外部地址。
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { resolveBrowserTooling } from './browser-tooling.mjs';

const argv = process.argv.slice(2);
const toolingArgs = existsSync(join(argv[0] ?? '', 'package.json')) ? [argv.shift(), argv.shift()] : [];
const tooling = resolveBrowserTooling(toolingArgs);
if (!tooling) process.exit(2);
const [slug, selector, ...flags] = argv;
const BASE = 'http://127.0.0.1:5180';
const require = createRequire(join(tooling.playwrightCoreDir, 'package.json'));
const { chromium } = require('playwright-core');

const browser = await chromium.launch({ executablePath: tooling.chrome, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, locale: 'zh-CN' });
const issues = [];
// 控制台的 warn / error 带上组件栈（"at <MeiX>"）和来源地址，方便定位到是哪个组件
page.on('console', async (message) => {
  if (message.type() !== 'error' && message.type() !== 'warning') return;
  const parts = [];
  for (const arg of message.args()) {
    const text = await arg.jsonValue().catch(() => '');
    const type = await arg.evaluate((value) => typeof value).catch(() => 'unknown');
    if (type === 'string') parts.push(text);
    else {
      // Vue 的 warn 会把组件栈当作额外参数传入：取出每个组件实例的名字
      const trace = await arg
        .evaluate((value) => {
          if (!value || typeof value !== 'object') return '';
          const nameOf = (instance) => instance?.$options?.name ?? instance?.type?.name ?? instance?.name ?? '';
          const names = [];
          let current = nameOf(value) ? value : null;
          while (current && names.length < 8) {
            names.push(nameOf(current));
            current = current.$.parent ?? current.parent ?? null;
          }
          return names.join(' › ');
        })
        .catch(() => '');
      if (trace) parts.push(`[${trace}]`);
    }
  }
  const where = message.location()?.url ?? '';
  issues.push(`${message.type()}: ${parts.join(' ')}${where ? `  (${where})` : ''}`);
});
page.on('pageerror', (error) => issues.push(`pageerror: ${error.message}`));
page.on('response', (response) => {
  if (response.status() >= 400) issues.push(`HTTP ${response.status()} ${response.url()}`);
});

await page.goto(`${BASE}/#/${slug}`, { waitUntil: 'load' });
await page.waitForTimeout(1500);
if (flags.includes('--dark')) await page.evaluate(() => document.documentElement.classList.add('dark'));
if (flags.includes('--rtl')) await page.evaluate(() => (document.documentElement.dir = 'rtl'));

if (selector) {
  if (flags.includes('--count')) {
    console.log('匹配数量:', await page.locator(selector).count());
  } else {
    const html = await page.evaluate(
      ({ selector, all }) => {
        const strip = (node) => node.outerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '<svg/>');
        const nodes = Array.from(document.querySelectorAll(selector));
        return nodes.length ? (all ? nodes.map(strip).join('\n') : strip(nodes[0])) : `未找到：${selector}`;
      },
      { selector, all: flags.includes('--all') },
    );
    console.log(html);
  }
}
console.log('控制台与请求问题：');
console.log(issues.length ? [...new Set(issues)].map((line) => `  - ${line}`).join('\n') : '  （无）');
await browser.close();

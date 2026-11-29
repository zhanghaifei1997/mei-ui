// 演示站全站巡检：目录里的每一页 × 浅色（可选深色 / RTL），逐页检查
//   - 控制台的报错与警告（Vue / Reka 的警告也算）、页面异常、失败请求
//   - 横向溢出（文档宽度超过视口）：中文的断行、截断和英文不同，改完文案要整体看一遍
//   - 渲染出来的英文界面文案：可见文字、aria-label / title / placeholder（品牌名、缩写、按键名不算）
// 用法：node scripts/sweep.mjs [<slug[,slug…]>|all] [--dark] [--rtl] [--start] [--verbose]
//   不给 slug 时巡检全部演示页。演示站需要已经在 http://127.0.0.1:5180 跑着；--start 会自己起一个（跑完关掉）。
//   --verbose 逐页列出溢出的元素和英文文案；--dark / --rtl 在深色 / RTL 下再巡检一遍。
// 只访问本机演示站，不访问任何外部地址。有任何问题退出码为 1。
import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveBrowserTooling } from './browser-tooling.mjs';
import { ALLOWED, englishWords } from './lib/copy-words.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://127.0.0.1:5180';
const argv = process.argv.slice(2);
const flags = argv.filter((arg) => arg.startsWith('--'));
const VERBOSE = flags.includes('--verbose');
const THEMES = flags.includes('--dark') ? ['light', 'dark'] : ['light'];
const DIRS = flags.includes('--rtl') ? ['ltr', 'rtl'] : ['ltr'];
const slugs = argv.filter((arg) => !arg.startsWith('--'));
const ALL = slugs.length === 0 || slugs[0] === 'all';
const pages = ALL ? readdirSync(join(ROOT, 'dev/src/demos')).filter((name) => name.endsWith('.vue')).map((name) => name.slice(0, -4)).sort() : slugs.join(',').split(',');

/** 浏览器里的检查：溢出的元素、英文文案。`englishWords` 在页面里由源码重建（和 check-copy 同一套判定）。 */
function auditInPage({ verbose, source, allowed }) {
  const englishWords = new Function('ALLOWED', `return ${source}`)(new Set(allowed));
  const width = document.documentElement.clientWidth;
  const overflowing = [];
  if (document.documentElement.scrollWidth > width + 1) {
    for (const element of document.querySelectorAll('body *')) {
      const rect = element.getBoundingClientRect();
      if (rect.right > width + 1 && rect.width > 0) {
        overflowing.push(`${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}${element.className && typeof element.className === 'string' ? `.${element.className.split(/\s+/).slice(0, 2).join('.')}` : ''} 右缘 ${Math.round(rect.right)}px`);
        if (overflowing.length >= (verbose ? 12 : 3)) break;
      }
    }
  }
  // 只看演示区：左侧目录的标题有意写成"英文组件名 中文"
  const scope = document.querySelector('[data-testid="demo-preview"]') ?? document.querySelector('main');
  const english = new Set();
  const collect = (text, kind) => {
    for (const word of englishWords(text)) {
      if (word.length < 3) continue;
      english.add(`${word}（${kind}）`);
    }
  };
  if (scope) {
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement?.closest('code, pre, [aria-hidden="true"], input, textarea, svg, script, style, iframe')) continue;
      collect(node.textContent ?? '', '文字');
    }
    for (const element of scope.querySelectorAll('[aria-label], [title], [placeholder], [alt]')) {
      // 行内代码上的 title 是代码的全名（令牌名、类名），不算
      if (element.closest('code, pre')) continue;
      for (const attribute of ['aria-label', 'title', 'placeholder', 'alt']) collect(element.getAttribute(attribute) ?? '', attribute);
    }
  }
  return {
    overflow: document.documentElement.scrollWidth - width,
    overflowing,
    english: [...english].filter((entry) => !/meiui|boardui/i.test(entry)).slice(0, verbose ? 30 : 6),
    mounted: Boolean(scope) && (scope.textContent ?? '').trim().length > 0,
  };
}

async function sweep(theme, dir, tooling) {
  const { chromium } = createRequire(join(tooling.playwrightCoreDir, 'package.json'))('playwright-core');
  const browser = await chromium.launch({ executablePath: tooling.chrome, headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'zh-CN' });
  const page = await context.newPage();
  const problems = [];
  const label = `${theme === 'dark' ? '深色' : '浅色'}${dir === 'rtl' ? ' RTL' : ''}`;
  let current = '';
  page.on('console', (message) => {
    if (message.type() !== 'error' && message.type() !== 'warning') return;
    if (/favicon\.ico/.test(message.text())) return;
    problems.push(`${current}  ${message.type()}: ${message.text().replace(/\s+/g, ' ').slice(0, 240)}`);
  });
  page.on('pageerror', (error) => problems.push(`${current}  pageerror: ${error.message.replace(/\s+/g, ' ').slice(0, 240)}`));
  page.on('response', (response) => {
    if (response.status() >= 400 && !/favicon\.ico/.test(response.url())) problems.push(`${current}  HTTP ${response.status()} ${response.url()}`);
  });
  page.on('requestfailed', (request) => {
    if (!/favicon\.ico/.test(request.url())) problems.push(`${current}  请求失败 ${request.url()}`);
  });

  for (const slug of pages) {
    current = `${label} #/${slug}`;
    await page.goto(`${BASE}/#/${slug}`, { waitUntil: 'load' });
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    await page.evaluate(
      ({ theme, dir }) => {
        document.documentElement.classList.toggle('dark', theme === 'dark');
        document.documentElement.dir = dir;
      },
      { theme, dir },
    );
    // 等字体和入场过渡稳定；iframe（平板 / 手机）不巡检，它们的视口是固定的
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(900);
    const audit = await page.evaluate(auditInPage, { verbose: VERBOSE, source: englishWords.toString(), allowed: [...ALLOWED] });
    if (!audit.mounted) problems.push(`${current}  演示区没有渲染出内容`);
    if (audit.overflow > 1) problems.push(`${current}  横向溢出 ${audit.overflow}px${VERBOSE ? `：${audit.overflowing.join('；')}` : ''}`);
    if (audit.english.length > 0) problems.push(`${current}  英文文案：${audit.english.join('、')}`);
    if (VERBOSE) console.log(`${current}  ${audit.overflow > 1 ? `溢出 ${audit.overflow}px` : '无溢出'}  ${audit.english.length ? `英文 ${audit.english.length}` : '无英文'}`);
  }
  await browser.close();
  return problems;
}

let server = null;
if (flags.includes('--start')) {
  // pnpm run dev：准备 → 演示站样式 → 样式 watcher → Vite，都在这一个进程组里，跑完整组关掉
  server = spawn('pnpm', ['run', 'dev'], { cwd: ROOT, stdio: 'ignore', detached: true });
  server.unref();
  const stop = () => {
    if (server?.pid === undefined) return;
    try {
      process.kill(-server.pid);
    } catch {
      server?.kill();
    }
  };
  process.on('exit', stop);
  process.on('SIGINT', () => process.exit(130));
} else if (!existsSync(join(ROOT, 'dev/.vite/mei-ui.dev.css'))) {
  console.error('演示站的样式还没有编译（dev/.vite/mei-ui.dev.css 不存在）。用 pnpm dev 起演示站，或加 --start 让巡检自己起一个。');
  process.exit(2);
}

async function waitForServer() {
  for (let attempt = 0; attempt < 120; attempt++) {
    const ok = await fetch(BASE, { signal: AbortSignal.timeout(1500) })
      .then((response) => response.ok)
      .catch(() => false);
    if (ok) return true;
    await new Promise((done) => setTimeout(done, 500));
  }
  return false;
}

if (!(await waitForServer())) {
  console.error(`演示站没有在 ${BASE} 跑起来。`);
  process.exit(2);
}

const tooling = resolveBrowserTooling([]);
if (!tooling) process.exit(2);

const all = [];
for (const theme of THEMES) {
  for (const dir of DIRS) all.push(...(await sweep(theme, dir, tooling)));
}
const unique = [...new Set(all)];
console.log(`\n巡检 ${pages.length} 页 × ${THEMES.length * DIRS.length} 种主题/方向：${unique.length === 0 ? '全部通过' : `${unique.length} 个问题`}`);
for (const line of unique) console.log(`  - ${line}`);
process.exit(unique.length === 0 ? 0 : 1);

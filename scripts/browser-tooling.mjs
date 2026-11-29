// 浏览器实测要用的两样东西：playwright-core 的目录和 Chrome 的可执行文件。三处脚本共用（库外验证、演示站截图、DOM 核对、打包）。
//
// 取值顺序：命令行参数 → 环境变量 → 本机配置文件 → 自动探测。
//   环境变量：MEI_PLAYWRIGHT_CORE_DIR、MEI_CHROME
//   配置文件：verify/local.config.json（已在 .gitignore 里，写法 {"playwrightCoreDir": "…", "chrome": "…"}）
//   自动探测：Chrome 取 macOS 的默认安装位置，或 playwright 下载过的 Chromium；playwright-core 取本仓库装得上的那份。
// 本机路径只应出现在配置文件里，不要写进脚本和文档。
//
// 用法：import { resolveBrowserTooling } from './browser-tooling.mjs';
//   const { playwrightCoreDir, chrome } = resolveBrowserTooling([参数1, 参数2]);
//   传了参数就用参数；凑不齐两样时返回 null，并打印缺什么、怎么补。
import { createRequire } from 'node:module';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG = join(ROOT, 'verify', 'local.config.json');

const DEFAULT_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

function readConfig() {
  try {
    return /** @type {{ playwrightCoreDir?: string; chrome?: string }} */ (JSON.parse(readFileSync(CONFIG, 'utf8')));
  } catch {
    return {};
  }
}

/** playwright 下载过的 Chromium（~/Library/Caches/ms-playwright 下版本最新的那一个）。 */
function findPlaywrightChromium() {
  const cache = join(homedir(), 'Library', 'Caches', 'ms-playwright');
  if (!existsSync(cache)) return undefined;
  const dirs = readdirSync(cache)
    .filter((name) => /^chromium-\d+$/.test(name))
    .sort((a, b) => Number(b.slice(9)) - Number(a.slice(9)));
  for (const dir of dirs) {
    const candidate = join(cache, dir, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium');
    if (existsSync(candidate)) return candidate;
  }
  return undefined;
}

function findPlaywrightCore() {
  try {
    // 本仓库（或其依赖）装了 playwright-core 的话，从 node_modules 里解析
    return dirname(createRequire(import.meta.url).resolve('playwright-core/package.json'));
  } catch {
    return undefined;
  }
}

export function resolveBrowserTooling(args = []) {
  const config = readConfig();
  const playwrightCoreDir =
    args[0] || process.env.MEI_PLAYWRIGHT_CORE_DIR || config.playwrightCoreDir || findPlaywrightCore() || undefined;
  const chrome = args[1] || process.env.MEI_CHROME || config.chrome || (existsSync(DEFAULT_CHROME) ? DEFAULT_CHROME : findPlaywrightChromium());
  if (playwrightCoreDir && chrome && existsSync(join(playwrightCoreDir, 'package.json')) && existsSync(chrome)) {
    return { playwrightCoreDir, chrome };
  }
  console.error('找不到浏览器实测要用的工具，缺的是：');
  if (!playwrightCoreDir || !existsSync(join(playwrightCoreDir, 'package.json'))) {
    console.error('  - playwright-core 的目录（里面要有 package.json）');
  }
  if (!chrome || !existsSync(chrome)) console.error('  - Chrome 的可执行文件');
  console.error('补法（任选其一）：');
  console.error('  1) 命令行参数：<playwright-core 目录> "<Chrome>"');
  console.error('  2) 环境变量：MEI_PLAYWRIGHT_CORE_DIR=… MEI_CHROME=…');
  console.error(`  3) 配置文件：verify/local.config.json，写 {"playwrightCoreDir": "…", "chrome": "…"}`);
  return null;
}

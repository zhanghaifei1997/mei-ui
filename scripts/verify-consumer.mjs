// 库外验证：构建 → 打包 → 装进 verify/ 这个独立的 Vite + Vue 工程 → 类型检查 → 生产构建 → 体积预算 → 预览 + 浏览器实测。
//
// 演示站直接吃源码、样式带 dev 类名、页面上没有宿主样式，看不出打包问题；改过 scripts/build-css.mjs、
// vite.config.ts、tsconfig.src.json、任何传送浮层或对话框之后跑一次（见 docs/PORTING.md §15）。
//
// 用法：node scripts/verify-consumer.mjs [<playwright-core 目录> "<Chrome>"] [--skip-build] [--skip-browser]
//   前两个参数可以省略：省略时按环境变量 / verify/local.config.json / 自动探测取（见 scripts/browser-tooling.mjs）。
//   --skip-build 复用现有的 dist/（默认先跑完整的 pnpm build，验证的就是要交付的那份产物）。
//   --skip-browser 只做到体积预算为止，不起预览、不开浏览器。
//   只访问本机预览服务（http://127.0.0.1:4180/）。
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveBrowserTooling } from './browser-tooling.mjs';

const argv = process.argv.slice(2);
const toolingArgs = existsSync(join(argv[0] ?? '', 'package.json')) ? [argv.shift(), argv.shift()] : [];
const flags = argv.filter((arg) => arg.startsWith('--'));
const SKIP_BUILD = flags.includes('--skip-build');
const SKIP_BROWSER = flags.includes('--skip-browser');
// 浏览器实测要用到的工具：到那一步才要求齐全
const tooling = SKIP_BROWSER ? null : resolveBrowserTooling(toolingArgs);
if (!SKIP_BROWSER && !tooling) process.exit(2);

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const VERIFY = join(ROOT, 'verify');
const VENDOR = join(VERIFY, 'vendor');
const PREVIEW_URL = 'http://127.0.0.1:4180/';

/** 跑一条命令，非零退出就终止整个验证 */
function run(command, commandArgs, cwd) {
  console.log(`\n$ ${command} ${commandArgs.join(' ')}`);
  const result = spawnSync(command, commandArgs, { cwd, stdio: 'inherit' });
  if (result.error) {
    console.error(`\n库外验证失败：无法执行 ${command}（${result.error.message}）`);
    process.exit(1);
  }
  if (result.status !== 0) {
    console.error(`\n库外验证失败：「${command} ${commandArgs.join(' ')}」退出码 ${result.status}`);
    process.exit(result.status ?? 1);
  }
}

// 1. 发布构建：清空 dist/ → 样式（只收集 src/** 的类名）→ JS → 类型（带一一对应自检）
if (SKIP_BUILD) {
  if (!existsSync(join(ROOT, 'dist/index.js')) || !existsSync(join(ROOT, 'dist/mei-ui.css')) || !existsSync(join(ROOT, 'dist/types/index.d.ts'))) {
    console.error('dist/ 不完整，不能 --skip-build。去掉这个参数，或者先跑 pnpm build。');
    process.exit(1);
  }
  console.log('复用现有的 dist/（--skip-build）');
} else {
  run('pnpm', ['build'], ROOT);
}

// 2. 打包到 verify/vendor/（清掉旧包，目录里只留这一个）
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const tarball = `${pkg.name.replace('@', '').replace('/', '-')}-${pkg.version}.tgz`;
mkdirSync(VENDOR, { recursive: true });
for (const file of readdirSync(VENDOR)) rmSync(join(VENDOR, file));
run('pnpm', ['pack', '--pack-destination', VENDOR], ROOT);

// 3. 装进独立的工程（首次需要先 install 它自己的构建工具）
// verify/package.json 里写着上一次验证时的包名。版本号一变，旧包已经不在 vendor/ 里（上面刚清空），
// pnpm add 会先把整个工程重新解析一遍、因找不到旧包而失败——所以先把说明符换成这次的包。
// 就地改写那一行，保留文件原有的缩进和键序；验证跑完后这个文件应当随版本一起提交。
const manifestPath = join(VERIFY, 'package.json');
const manifest = readFileSync(manifestPath, 'utf8');
const linePattern = new RegExp(`("${pkg.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"\\s*:\\s*)"[^"]*"`);
if (!linePattern.test(manifest)) {
  console.error(`\n库外验证失败：${manifestPath} 里没有 ${pkg.name} 这一项依赖。`);
  process.exit(1);
}
const synced = manifest.replace(linePattern, `$1${JSON.stringify(`file:vendor/${tarball}`)}`);
if (synced !== manifest) writeFileSync(manifestPath, synced);
if (!existsSync(join(VERIFY, 'node_modules'))) run('pnpm', ['install'], VERIFY);
run('pnpm', ['add', `./vendor/${tarball}`], VERIFY);

// 4. 类型 + 生产构建
run('pnpm', ['typecheck'], VERIFY);
run('pnpm', ['build'], VERIFY);

// 5. 体积预算：只引按钮的入口不许带进聊天代码，只引聊天的入口不许带进模型 SDK
run('node', [join(VERIFY, 'size-budget.mjs')], VERIFY);

if (SKIP_BROWSER) {
  console.log(`\n库外验证通过（未做浏览器实测）。安装包：${join(VENDOR, tarball)}`);
  process.exit(0);
}

// 6. 预览 + 浏览器实测
const preview = spawn('pnpm', ['preview'], { cwd: VERIFY, stdio: 'ignore', detached: true });
// 不让预览服务的句柄撑住本进程：否则跑完最后一步脚本也不退出
preview.unref();
const stopPreview = () => {
  if (preview.pid === undefined) return;
  try {
    // 负数 pid = 结束整个进程组（pnpm 会再拉起 vite）
    process.kill(-preview.pid);
  } catch {
    preview.kill();
  }
};
process.on('exit', stopPreview);
process.on('SIGINT', () => process.exit(130));

let ready = false;
for (let attempt = 0; attempt < 60 && !ready; attempt++) {
  if (preview.exitCode !== null) {
    console.error(`\n库外验证失败：预览服务没能启动（${PREVIEW_URL} 的端口是否被占用？）。`);
    process.exit(1);
  }
  ready = await fetch(PREVIEW_URL, { signal: AbortSignal.timeout(1500) })
    .then((response) => response.ok)
    .catch(() => false);
  if (!ready) await new Promise((done) => setTimeout(done, 500));
}
if (!ready) {
  console.error(`\n库外验证失败：等不到预览服务（${PREVIEW_URL}）。`);
  process.exit(1);
}

console.log('\n==== 浏览器实测');
run('node', [join(VERIFY, 'probe.mjs'), tooling.playwrightCoreDir, tooling.chrome], VERIFY);
stopPreview();
console.log(`\n库外验证通过。安装包：${join(VENDOR, tarball)}`);

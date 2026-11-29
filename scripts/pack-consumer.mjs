// 给消费方打包：构建 → 库外验证 → pnpm pack → 把 tgz 复制进消费方的 vendor/ 目录（清掉旧版本）。
//
// MeiUI 发布在 npm 上；离线、内网，或者要把某个构建锁死在仓库里时，改用 tgz 入库的方式接入消费方
// （见 README「安装」）：消费方的 package.json 写
//   "@mei/ui": "file:./vendor/mei-ui-<版本>.tgz"
// 这个包提交在消费方的仓库里，所以干净克隆 + pnpm install --frozen-lockfile 不依赖任何本机路径。
//
// 用法：pnpm pack:consumer -- <消费方目录> [--write] [--skip-verify] [--skip-browser]
//   <消费方目录>：含 package.json 的目录（例如 <prototype>/apps/<app>）。
//   --write        同时改写消费方 package.json 里 "@mei/ui" 的说明符（没有这一项时新增）。
//   --skip-verify  跳过库外验证（只构建、打包、复制）。赶时间用，交付前应当完整跑一次。
//   --skip-browser 库外验证不做浏览器实测。
//
// 升级流程：MeiUI 改完 → 改 package.json 的 version → 跑这条命令 → 在消费方里 pnpm install、提交 lockfile。
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const flags = argv.filter((arg) => arg.startsWith('--'));
const WRITE = flags.includes('--write');
const SKIP_VERIFY = flags.includes('--skip-verify');
const SKIP_BROWSER = flags.includes('--skip-browser');
const consumer = argv.find((arg) => !arg.startsWith('--'));

if (!consumer || !existsSync(join(resolve(consumer), 'package.json'))) {
  console.error('用法：pnpm pack:consumer -- <消费方目录> [--write] [--skip-verify] [--skip-browser]');
  console.error('  <消费方目录> 是含有 package.json 的目录。');
  process.exit(2);
}
const CONSUMER = resolve(consumer);

function run(command, args, cwd) {
  console.log(`\n$ ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (result.error || result.status !== 0) {
    console.error(`\n打包失败：「${command} ${args.join(' ')}」${result.error ? result.error.message : `退出码 ${result.status}`}。消费方目录没有被改动。`);
    process.exit(result.status ?? 1);
  }
}

const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const tarball = `${pkg.name.replace('@', '').replace('/', '-')}-${pkg.version}.tgz`;
const STAGING = join(ROOT, 'verify/vendor');

/** pnpm pack 到暂存目录，目录里只留这一个 tgz。 */
function packToStaging() {
  mkdirSync(STAGING, { recursive: true });
  for (const file of readdirSync(STAGING)) rmSync(join(STAGING, file));
  run('pnpm', ['pack', '--pack-destination', STAGING], ROOT);
}

// 1. 构建并验证。库外验证自己会构建并打包到 verify/vendor/；跳过验证时只构建、打包。
if (SKIP_VERIFY) {
  run('pnpm', ['build'], ROOT);
  packToStaging();
} else {
  const verifyArgs = ['scripts/verify-consumer.mjs'];
  if (SKIP_BROWSER) verifyArgs.push('--skip-browser');
  run('node', verifyArgs, ROOT);
}

const packed = join(STAGING, tarball);
if (!existsSync(packed)) {
  console.error(`\n打包失败：verify/vendor 里没有 ${tarball}。消费方目录没有被改动。`);
  process.exit(1);
}

// 2. 复制进消费方的 vendor/，目录里只留这一个 tgz
const vendor = join(CONSUMER, 'vendor');
mkdirSync(vendor, { recursive: true });
const removed = [];
for (const file of readdirSync(vendor)) {
  if (/^mei-ui-.*\.tgz$/.test(file) && file !== tarball) {
    rmSync(join(vendor, file));
    removed.push(file);
  }
}
copyFileSync(packed, join(vendor, tarball));
console.log(`\n已复制到 ${join(vendor, tarball)}${removed.length ? `（清掉旧版本：${removed.join('、')}）` : ''}`);

// 3. 改写消费方的说明符
const manifestPath = join(CONSUMER, 'package.json');
const manifest = readFileSync(manifestPath, 'utf8');
const specifier = `file:./vendor/${tarball}`;
if (WRITE) {
  const name = pkg.name;
  // 就地改写那一行，保留文件原有的缩进、键序和注释；没有这一项时才解析整个文件再写回
  const linePattern = new RegExp(`("${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"\\s*:\\s*)"[^"]*"`);
  let next = manifest;
  if (linePattern.test(manifest)) {
    next = manifest.replace(linePattern, `$1${JSON.stringify(specifier)}`);
  } else {
    const parsed = JSON.parse(manifest);
    const indent = /^([ \t]+)"/.exec(manifest)?.[1] ?? '  ';
    parsed.dependencies = { ...(parsed.dependencies ?? {}), [name]: specifier };
    next = `${JSON.stringify(parsed, null, indent)}\n`;
  }
  writeFileSync(manifestPath, next);
  console.log(`已改写 ${manifestPath}：${JSON.stringify(pkg.name)} → ${JSON.stringify(specifier)}`);
  console.log('接下来在消费方里跑 pnpm install，并把 package.json 和 lockfile 放在同一个提交里。');
} else {
  const current = JSON.parse(manifest).dependencies?.[pkg.name];
  console.log(`消费方 package.json 里 ${pkg.name} 现在是 ${JSON.stringify(current)}；要改成 ${JSON.stringify(specifier)} 请加 --write。`);
}

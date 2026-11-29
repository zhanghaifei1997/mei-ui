// 体积预算：库外验证的生产构建做完之后跑（由 scripts/verify-consumer.mjs 调起）。
//
// 多个入口共用代码时，打包器会把公共模块并进同一个 chunk，入口文件自己只有几百字节，量不出"引了什么要付多少"。
// 所以这里用 Vite 的 JS API 在内存里把两个入口各自单独构建一遍（不写盘），量的是摇树之后真正带进来的代码：
//
//   size    只引 MeiButton + MeiUIRoot —— 摇树的下限；不许带进聊天模板，也不许带进模型 SDK
//   chat    只引 MeiAgentChat —— 聊天模板的增量（chat − size）；不许带进模型 SDK（MeiUI 自己有流式契约，不依赖 ai）
//   CSS     整份 MeiUI 样式表（不参与摇树），从 verify/dist 里取
//
// 两个入口都把 Vue 运行时打进来（和 PORTING.md §15 的参考数字同口径）。预算写在 verify/size-budget.json。
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const VERIFY = dirname(fileURLToPath(import.meta.url));
const DIST = join(VERIFY, 'dist');
const ASSETS = join(DIST, 'assets');
const budget = JSON.parse(readFileSync(join(VERIFY, 'size-budget.json'), 'utf8'));

const results = [];
const check = (name, ok, detail = '') => {
  results.push(ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`);
};
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

/** 在内存里把一个入口单独构建成 ESM（不设 external：Vue 运行时一起打进来，和使用方产物同口径）。 */
async function measure(entry) {
  const require = createRequire(join(VERIFY, 'package.json'));
  const { build } = await import(pathToFileURL(require.resolve('vite')).href);
  const vue = (await import(pathToFileURL(require.resolve('@vitejs/plugin-vue')).href)).default;
  // 库源码里有 .vue 文件经 dist/index.js 之外的路径进来吗？没有：dist/index.js 是编译好的 JS，只需要处理 verify 自己的 .vue
  const output = await build({
    configFile: false,
    envFile: false,
    logLevel: 'silent',
    root: VERIFY,
    plugins: [vue()],
    resolve: { alias: { '@mei/ui/styles.css': join(VERIFY, 'src', 'empty.css') } },
    build: {
      write: false,
      minify: true,
      target: 'es2015',
      lib: { entry: join(VERIFY, 'src', entry), formats: ['es'], fileName: () => 'bundle.js' },
      rollupOptions: { output: { codeSplitting: false } },
    },
  });
  const chunks = (Array.isArray(output) ? output : [output]).flatMap((result) => result.output);
  const js = chunks.filter((chunk) => chunk.type === 'chunk');
  if (js.length !== 1) throw new Error(`单独构建 ${entry} 时得到了 ${js.length} 个 chunk，预期 1 个`);
  const code = js[0].code;
  return { code, bytes: Buffer.byteLength(code), gzip: gzipSync(code).length };
}

// 入口里不引样式：样式表不参与摇树，单独从 verify/dist 里量。size-main.ts / chat-main.ts 里的 `import '@mei/ui/styles.css'`
// 用 alias 指到一个空文件
const emptyCss = join(VERIFY, 'src', 'empty.css');
if (!existsSync(emptyCss)) {
  mkdirSync(join(VERIFY, 'src'), { recursive: true });
  writeFileSync(emptyCss, '/* 体积预算用：把 @mei/ui/styles.css 指到这里，量 JS 时不带样式 */\n');
}

const size = await measure('size-main.ts');
const chat = await measure('chat-main.ts');

check(`只引按钮的入口不超过 ${budget.sizeEntry.maxKb} KB`, size.bytes <= budget.sizeEntry.maxKb * 1024, `${kb(size.bytes)}（gzip ${kb(size.gzip)}）`);
check(`只引聊天的入口不超过 ${budget.chatEntry.maxKb} KB`, chat.bytes <= budget.chatEntry.maxKb * 1024, `${kb(chat.bytes)}（gzip ${kb(chat.gzip)}），聊天模板的增量 ${kb(chat.bytes - size.bytes)}`);

// 模型 SDK 的痕迹：任何一个入口里都不该有
const SDK_MARKERS = ['ZodError', 'tool-invocation', 'ai-sdk', 'streamText', '@ai-sdk'];
for (const [label, source] of [['size', size.code], ['chat', chat.code]]) {
  const found = SDK_MARKERS.filter((marker) => source.includes(marker));
  check(`${label} 入口里没有模型 SDK`, found.length === 0, found.join('、'));
}
// 聊天模板的痕迹不许出现在只引按钮的入口里；反过来聊天入口里必须有
const CHAT_MARKERS = ['思考过程', '停止生成', 'mei-chat-caret'];
const leaked = CHAT_MARKERS.filter((marker) => size.code.includes(marker));
check('只引按钮的入口里没有聊天模板（摇树有效）', leaked.length === 0, leaked.join('、'));
check('聊天入口里有聊天模板', CHAT_MARKERS.some((marker) => chat.code.includes(marker)));

// MeiUI 的样式表：verify 的生产构建把它并进了一个 css 文件（和宿主的 2KB 样式在一起，差值可以忽略），压缩后的大小
const cssFiles = existsSync(ASSETS) ? readdirSync(ASSETS).filter((file) => file.endsWith('.css')) : [];
const cssSource = cssFiles.map((file) => readFileSync(join(ASSETS, file)));
const cssBytes = cssSource.reduce((sum, buffer) => sum + buffer.length, 0);
const cssGzip = cssSource.reduce((sum, buffer) => sum + gzipSync(buffer).length, 0);
const css = cssSource.join('\n');
check(`样式表不超过 ${budget.meiCss.maxKb} KB（gzip ${budget.meiCss.maxGzipKb} KB）`, cssBytes > 0 && cssBytes <= budget.meiCss.maxKb * 1024 && cssGzip <= budget.meiCss.maxGzipKb * 1024, `${kb(cssBytes)}，gzip ${kb(cssGzip)}（含宿主样式）`);

// 经 Lightning CSS 按老目标压缩之后，MeiUI 依赖的几样东西必须还在
const propertyCount = (css.match(/@property\s+--mei-/g) ?? []).length;
check(`压缩后的样式表保留了 @property 注册（Tailwind 的 83 条 --mei-tw-* 注册）`, propertyCount >= 80, `${propertyCount} 条`);
for (const [feature, pattern] of [
  ['color-mix()', /color-mix\(/],
  ['oklch 颜色', /oklch\(/],
  ['命名空间根 .mei-ui', /\.mei-ui[\s{,.\[:]/],
  ['浅色退出条件', /\[data-mei-theme=light\]/],
  ['层级变量', /--mei-z-index-base/],
  ['容器查询', /@container/],
]) {
  check(`压缩后的样式表保留了${feature}`, pattern.test(css));
}
// MeiUI 的规则不分层（层里的规则一律输给宿主不分层的样式）；宿主自己的 `@layer base` 可以在
const postcss = createRequire(join(VERIFY, '..', 'package.json'))('postcss');
const layered = [];
postcss.parse(css).walkRules((rule) => {
  if (!/\.mei-ui/.test(rule.selector)) return;
  for (let parent = rule.parent; parent; parent = parent.parent) {
    if (parent.type === 'atrule' && parent.name === 'layer') {
      layered.push(rule.selector.slice(0, 80));
      break;
    }
  }
});
check('压缩后的样式表里 MeiUI 的规则没有进 @layer', layered.length === 0, layered.slice(0, 3).join(' | '));

console.log(`\n体积预算：${results.filter(Boolean).length}/${results.length} 项通过`);
process.exit(results.every(Boolean) ? 0 : 1);

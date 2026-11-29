// MeiUI 样式构建：用 Tailwind v4 在构建期编译 src/styles/index.css，再把结果做命名空间隔离，
// 输出 dist/mei-ui.css。使用方拿到的是普通 CSS，不需要安装 Tailwind。
//
//   1. 编译：Tailwind 扫描 src/ 里的类名，只生成用到的工具类。
//   2. 隔离：
//      - 每条选择器都限定在 `.mei-ui` 子树内（`.h-9` → `.mei-ui .h-9`）；
//      - 每个自定义属性加 `--mei-` 前缀（`--color-text-primary` → `--mei-color-text-primary`）；
//      - 令牌只落在 `.mei-ui` 上，暗色令牌落在任意暗色宿主内的 `.mei-ui` 上——除非那座岛被强制成浅色；
//      - 关键帧改名为 `mei-*`，页面级规则（html / body / view-transition）丢弃。
//
// 用法：node scripts/build-css.mjs [--watch] [--with-dev]
//   默认（发布用）只收集库源码 src/ 里的类名，写 dist/mei-ui.css，并更新 dist/tailwind/ 那条源码路线。
//   --with-dev 额外收集演示站 dev/src 里用到的类名，写 dev/.vite/mei-ui.dev.css（--watch 隐含它）。
//   带演示站类名的样式永远不写 dist/：发布产物里不会混进演示页专用的工具类，
//   演示站开着的时候也能跑 pnpm build。
import { compile, optimize } from '@tailwindcss/node';
import { Scanner } from '@tailwindcss/oxide';
import postcss from 'postcss';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ENTRY = join(ROOT, 'src/styles/index.css');
const WATCH = process.argv.includes('--watch');
const WITH_DEV = WATCH || process.argv.includes('--with-dev');
const DEV_SOURCE = '@source "../../dev/src/**/*.{vue,ts}";\n';

/** 发布产物：只有不带 --watch 的运行才写。 */
const OUT_DIR = join(ROOT, 'dist');
const OUT = join(OUT_DIR, 'mei-ui.css');
/** 演示站用的样式：含 dev/src 的类名，写在演示站自己的目录里。 */
const DEV_OUT_DIR = join(ROOT, 'dev/.vite');
const DEV_OUT = join(DEV_OUT_DIR, 'mei-ui.dev.css');

const SCOPE = '.mei-ui';
const PREFIX = '--mei-';
/** 暗色宿主：html 或任意祖先上的 .dark / data-mei-theme，或 .mei-ui 自己带上的 .dark */
const DARK_HOST = '.dark, [data-mei-theme="dark"]';
/** 被强制成浅色的岛（`<MeiUIRoot theme="light">`）：从所有暗色路径里退出来，暗色宿主里的浅色岛靠它成立。
 *  两种写法分别用在 `.dark …` 起头的规则（退出条件修饰岛根）和 `dark:` 变体（修饰变体所在的元素）。 */
const LIGHT_OPT_OUT = ':not([data-mei-theme="light"])';
const ELEMENT_OPT_OUT = ':not(:where([data-mei-theme="light"], [data-mei-theme="light"] *))';
const nsVar = (name) => (name.startsWith(PREFIX) ? name : PREFIX + name.replace(/^--/, ''));
/** 自定义属性记号：前面是行首、空白、左括号或逗号，且尚未加前缀 */
const VAR_TOKEN = /(^|[\s(,])--(?!mei-)([a-zA-Z_][a-zA-Z0-9_-]*)/g;
const nsValue = (value) => value.replace(VAR_TOKEN, (m, lead, name) => `${lead}${PREFIX}${name}`);

async function compileCss() {
  const input = readFileSync(ENTRY, 'utf8').replace(WITH_DEV ? '' : DEV_SOURCE, '');
  const compiler = await compile(input, { base: dirname(ENTRY), onDependency() {} });
  // The Node compiler only registers the `@source` entries; scanning them for class
  // candidates is the caller's job (the PostCSS and Vite plugins do the same).
  const candidates = new Scanner({ sources: compiler.sources }).scan();
  const raw = compiler.build(candidates);
  return optimize(raw, { file: ENTRY, minify: true }).code;
}

/** 页面级选择器：作用在 html / body / 视图转场上的规则不属于组件库 */
function isPageLevel(selector) {
  return /(^|[\s>+~])(html|body)(?![\w-])|::view-transition|:host\b/.test(selector);
}

const startsWithScope = (selector) =>
  selector === SCOPE || [':', ' ', '.', '[', '>'].some((ch) => selector.startsWith(SCOPE + ch));

/**
 * 暗色的第三条路径：主题变量在 `.dark { … }` 里被改写时（theme.css 的阴影那一组），Tailwind 给用到它的
 * 工具类再生成一份副本，选择器写成 `.shadow-xs:where(.dark .shadow-xs)`。这条路径既不经过 `dark:` 变体，
 * 也不以 `.dark` 起头，所以要在这里把它换成完整的暗色宿主条件加浅色退出条件。
 */
const OVERRIDDEN_IN_DARK = /:where\(\.dark ([^)]+)\)/g;
const normalizeOverriddenInDark = (selector) =>
  selector.replace(OVERRIDDEN_IN_DARK, `:where(${DARK_HOST} *)${ELEMENT_OPT_OUT}`);

/** 把一条选择器改写为作用域内的选择器；返回空数组表示丢弃 */
function scopeSelector(selector) {
  const trimmed = normalizeOverriddenInDark(selector.trim());
  if (trimmed === ':root' || trimmed === ':root, :host' || trimmed === ':host') return [SCOPE];
  if (isPageLevel(trimmed)) return [];
  if (startsWithScope(trimmed)) return [trimmed];
  // 以 .dark 开头的规则：.dark 可能挂在外面（html 上），所以把“在暗色宿主内”写成显式条件。
  // 只在 `.dark` 是一个完整的类名时才走这里：它后面必须紧跟"不可能出现在类名里"的字符
  // （空白、组合符、伪类、属性选择器），或者到此为止。`\` 不算——`.dark\:bg-x` 是一个类
  // `dark:bg-x`（Tailwind 的 dark: 变体），把它当成 ".dark 加尾巴" 会切出一条非法选择器。
  if (trimmed.startsWith('.dark') && (trimmed.length === 5 || /[\s>+~:\[]/.test(trimmed[5]))) {
    const rest = trimmed.slice(5);
    const split = rest.search(/\s|[>+~]/);
    const compound = split === -1 ? rest : rest.slice(0, split);
    const remainder = (split === -1 ? '' : rest.slice(split)).trim();
    // 宿主在外面的岛上，或岛自己就是宿主。两处都带浅色退出条件：被强制成浅色的岛
    // 既不当暗色宿主，也不吃暗色令牌——暗色宿主里的浅色岛因此保持浅色。
    const host = [
      `:is(${DARK_HOST})${LIGHT_OPT_OUT}${compound} ${SCOPE}${LIGHT_OPT_OUT}`,
      `${SCOPE}:is(${DARK_HOST})${LIGHT_OPT_OUT}${compound}`,
    ];
    return remainder ? host.map((selector) => `${selector} ${remainder}`) : host;
  }
  // 两种形式：岛的后代，以及（对以类名开头的复合选择器）岛根自己——岛根也可以带工具类，
  // 传送到 body 的浮层就是自己的岛根：mei-ui 和 rounded-2xl 落在同一个元素上。
  const descendant = `${SCOPE} ${trimmed}`;
  if (trimmed.startsWith('.') || trimmed.startsWith('[')) return [descendant, `${SCOPE}${trimmed}`];
  return [descendant];
}

/**
 * 把 Tailwind 输出里的 `@layer properties / theme / base / components / utilities` 拍平，
 * 各层内容原位留在样式表里（先后顺序不变）。
 *
 * 层叠层的规则一律输给"没有分层"的规则，与优先级、先后都无关。宿主项目的全局 CSS 几乎
 * 都是不分层的（一条 `button { … }` 就够），MeiUI 若保留在层里，就会在真实项目里整批失效：
 * 岛内的按钮变成宿主的按钮，工具类一条都不生效——而演示站没有宿主样式，看不出这个问题。
 * 拍平之后回到正常的"优先级 + 先后"比较：`.mei-ui button`（0,1,1）压得住宿主的 `button`（0,0,1）。
 */
function flattenLayers(root) {
  let unwrapped = 0;
  // 拍平一层会改变树，所以每拍一层就重新遍历
  for (let again = true; again; ) {
    again = false;
    root.walkAtRules('layer', (layer) => {
      const parent = layer.parent;
      if (!parent) return;
      // `@layer theme, base, …;` 这种只声明顺序、没有块的语句（postcss 里它没有 nodes）
      if (!layer.nodes || layer.nodes.length === 0) {
        layer.remove();
      } else {
        const index = parent.nodes.indexOf(layer);
        for (const child of layer.nodes) child.parent = parent;
        parent.nodes.splice(index, 1, ...layer.nodes);
        layer.nodes = [];
        unwrapped += 1;
      }
      again = true;
      return false;
    });
  }
  return unwrapped;
}

function namespace(css) {
  const root = postcss.parse(css);
  flattenLayers(root);

  // 关键帧统一改名，避免与宿主应用的同名动画互相覆盖
  const keyframes = new Set();
  root.walkAtRules('keyframes', (rule) => {
    const name = rule.params.trim();
    keyframes.add(name);
    rule.params = `mei-${name}`;
  });

  /** animation 简写与 --animate-* 令牌里的关键帧名字（括号外、以空白或逗号分隔的记号） */
  const renameAnimationTokens = (value) => {
    let depth = 0;
    let out = '';
    let token = '';
    const flush = () => {
      if (!token) return;
      out += keyframes.has(token) ? `mei-${token}` : token;
      token = '';
    };
    for (const ch of value) {
      if (ch === '(') depth += 1;
      if (ch === ')') depth -= 1;
      if (depth === 0 && /[\s,]/.test(ch)) {
        flush();
        out += ch;
      } else {
        token += ch;
      }
    }
    flush();
    return out;
  };

  root.walk((node) => {
    if (node.type === 'atrule') {
      if (node.name === 'property') node.params = nsVar(node.params.trim());
      return;
    }
    if (node.type !== 'decl') return;
    if (node.prop.startsWith('--')) node.prop = nsVar(node.prop);
    node.value = nsValue(node.value);
    if (node.prop === 'animation' || node.prop === 'animation-name' || node.prop.startsWith(`${PREFIX}animate`)) {
      node.value = renameAnimationTokens(node.value);
    }
  });

  const drop = [];
  root.walkRules((rule) => {
    // 关键帧内部的 from / to / 百分比选择器不改写
    let parent = rule.parent;
    let inKeyframes = false;
    while (parent) {
      if (parent.type === 'atrule' && parent.name === 'keyframes') inKeyframes = true;
      parent = parent.parent;
    }
    if (inKeyframes) return;
    const selectors = [];
    for (const selector of rule.selectors) selectors.push(...scopeSelector(selector));
    if (selectors.length === 0) drop.push(rule);
    else rule.selectors = [...new Set(selectors)];
  });
  for (const rule of drop) rule.remove();

  // 暗色宿主内的岛：表单控件与滚动条也走暗色配色。被强制成浅色的岛不在这条里，保持 color-scheme: light。
  root.walkRules((rule) => {
    if (rule.selector !== SCOPE) return;
    rule.parent.insertAfter(
      rule,
      postcss.rule({
        selector: [
          `${SCOPE}:is(${DARK_HOST})${LIGHT_OPT_OUT}`,
          `:is(${DARK_HOST})${LIGHT_OPT_OUT} ${SCOPE}${LIGHT_OPT_OUT}`,
        ].join(', '),
        nodes: [postcss.decl({ prop: 'color-scheme', value: 'dark' })],
      }),
    );
    return false;
  });
  return root.toString();
}

/** 自检：拍平之后不允许再有层叠层（见 flattenLayers）；Tailwind 升级后输出形状变了的话在这里拦住 */
function assertNoLayers(css) {
  if (/(^|[{};])\s*@layer\b/.test(css)) {
    console.error('mei-ui.css 里仍有 @layer：层里的规则会输给宿主不分层的全局样式，必须拍平（见 flattenLayers）。');
    process.exit(1);
  }
}

/**
 * 自检：暗色的三条路径（暗色令牌、color-scheme、`dark:` 变体）都必须带浅色退出条件，
 * 少了任何一条，暗色宿主里的浅色岛就会漏出一块暗色。
 */
function assertLightOptOut(css) {
  const root = postcss.parse(css);
  const missing = [];
  root.walkRules((rule) => {
    for (const raw of rule.selectors) {
      // lightningcss 压缩时会去掉属性值上的引号，比较前先统一
      const selector = raw.replace(/"/g, '');
      // 以 `.dark` 类名（不是 `.dark\:` 变体类名）或 data-mei-theme=dark 起头的暗色条件
      const condition = selector.search(/(^|[\s>+~(])\.dark(?![\w\\])|\[data-mei-theme=dark\]/);
      if (condition === -1) continue;
      // 退出条件 `[data-mei-theme=light]` 必须出现在暗色条件之后（修饰的是岛或岛内的元素）
      if (selector.indexOf('[data-mei-theme=light]', condition) === -1) missing.push(raw);
    }
  });
  if (missing.length) {
    console.error(`mei-ui.css 里有 ${missing.length} 条暗色规则没带浅色退出条件（暗色宿主里的浅色岛会漏出暗色）：`);
    for (const selector of missing.slice(0, 5)) console.error(`  ${selector.slice(0, 160)}`);
    process.exit(1);
  }
}

/** Tailwind 在 CSS 里写类名的方式：除字母、数字、`-`、`_` 外的字符都加反斜杠。 */
const escapeClass = (name) => name.replace(/[^a-zA-Z0-9_-]/g, (ch) => `\\${ch}`);

/**
 * 自检：产出必须能被 lightningcss 解析。Vite 的生产构建默认用它压缩 CSS，解析不了就
 * 直接让使用方的 `vite build` 失败；而开发模式下浏览器只是悄悄丢掉那条规则，看不出来。
 * lightningcss 经 @tailwindcss/node 解析（本包没有直接依赖它）。
 */
function assertParsable(css) {
  const tailwindNode = createRequire(import.meta.url).resolve('@tailwindcss/node');
  const lightningcss = createRequire(tailwindNode)('lightningcss');
  try {
    lightningcss.transform({ filename: 'mei-ui.css', code: Buffer.from(css), minify: false });
  } catch (error) {
    console.error(`mei-ui.css 里有 lightningcss 解析不了的选择器（使用方的生产构建会失败）：\n  ${String(error.message).split('\n').slice(0, 3).join('\n  ')}`);
    process.exit(1);
  }
}

/**
 * 自检：发布样式里不许出现只在演示站（dev/src）里出现、库里没用的类名。
 * 演示站的 watcher 以前和发布构建写同一个文件，发布包里就混进过演示页专用的工具类；
 * 现在两边写不同的文件，这条断言保证以后也不会混。
 */
function assertNoDevClasses(css) {
  if (WITH_DEV) return;
  const candidates = (base) =>
    new Scanner({ sources: [{ base, pattern: '**/*.{vue,ts}', negated: false }] }).scan();
  const library = new Set(candidates(join(ROOT, 'src')));
  const devOnly = candidates(join(ROOT, 'dev/src')).filter((candidate) => !library.has(candidate));
  // Whole class names only: `re` must not be satisfied by `.relative`, nor `min-h-6` by `.min-h-60`
  const leaked = devOnly.filter((candidate) => new RegExp(`\\.${escapeClass(candidate)}(?![a-zA-Z0-9_-])`).test(css));
  if (leaked.length) {
    console.error(`dist/mei-ui.css 里混进了 ${leaked.length} 个只在演示站里用的类名（发布构建只应收集 src/ 的类名）：`);
    for (const name of leaked.slice(0, 10)) console.error(`  ${name}`);
    process.exit(1);
  }
}

async function build() {
  const css = namespace(await compileCss());
  assertParsable(css);
  assertNoLayers(css);
  assertLightOptOut(css);
  if (!WITH_DEV) assertNoDevClasses(css);
  const outDir = WITH_DEV ? DEV_OUT_DIR : OUT_DIR;
  if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
  writeFileSync(WITH_DEV ? DEV_OUT : OUT, css);
  const rules = (css.match(/\{/g) || []).length;
  const scoped = (css.match(/\.mei-ui[ ,:.{\[]/g) || []).length;
  console.log(
    `${WITH_DEV ? 'dev/.vite/mei-ui.dev.css' : 'dist/mei-ui.css'}  ${(css.length / 1024).toFixed(1)} KB  ${rules} 个规则块  ${scoped} 处作用域选择器${WITH_DEV ? '（含演示站类名）' : ''}`,
  );
  if (!WITH_DEV) publishTailwindEntry();
}

/**
 * 给已经在用 Tailwind v4 的项目准备另一条路：不经编译、不加前缀的样式源码
 * （dist/tailwind.css + dist/tailwind/*.css）。使用方在自己的 Tailwind 入口里
 * `@import "@mei/ui/tailwind.css"`，再 `@source` 指向本包的 dist，由使用方自己的
 * Tailwind 生成工具类。这条路上令牌名不带 --mei- 前缀，定义在 :root 上。
 */
function publishTailwindEntry() {
  const target = join(OUT_DIR, 'tailwind');
  mkdirSync(target, { recursive: true });
  for (const name of ['theme.css', 'typography.css', 'globals.css']) {
    writeFileSync(join(target, name), readFileSync(join(dirname(ENTRY), name)));
  }
  writeFileSync(
    join(OUT_DIR, 'mei-ui.tailwind.css'),
    [
      '/* MeiUI for Tailwind v4 projects. Import this AFTER your own `@import "tailwindcss";`, and add',
      '   `@source "../node_modules/@mei/ui/dist";` (path as appropriate) so your build generates the',
      '   utilities the components use. Tokens here keep their upstream names (--color-…) on :root. */',
      '@import "./tailwind/theme.css";',
      '@import "./tailwind/typography.css";',
      '@import "./tailwind/globals.css";',
      '',
    ].join('\n'),
  );
}

await build();

if (WATCH) {
  const { watch } = await import('node:fs');
  let timer = null;
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(() => build().catch((error) => console.error(error.message)), 150);
  };
  watch(join(ROOT, 'src'), { recursive: true }, schedule);
  watch(join(ROOT, 'dev/src'), { recursive: true }, schedule);
  console.log('正在监听 src/ 与 dev/src 下样式和类名的变化…');
}

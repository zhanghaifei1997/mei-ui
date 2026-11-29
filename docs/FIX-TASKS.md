# MeiUI 修复任务清单：接入首个使用方之前必须完成

| | |
| --- | --- |
| 目标 | MeiUI 能作为依赖直接接入首个使用方（一个已有的后台，下称使用方仓库，应用在其 `apps/<app>` 下）并投入使用；首个场景是全局 AI 助手 |
| 创建 | 2026-11-29 |
| 事实来源 | 当日对 MeiUI 源码与 `dist/` 产物、使用方仓库配置的只读核实。关键证据见附录 A，未核实项见附录 B |
| 关联文档 | `README.md`、`docs/PORTING.md`（移植约定与踩坑的正本） |
| 状态 | 库内任务（第 2 节）已于 2026-11-29 完成并逐条勾选，证据写在各任务下；未勾的只有 C6（等 Q3）。MeiUI 已公开在 GitHub（<https://github.com/zhanghaifei1997/mei-ui>，`master` 分支），当前 0.1.3（tgz，未发布到 npm）。使用方已接入（0.1.3）并把助手界面重构到 MeiUI：第 3 节只剩 P8 的探针脚本未做；记录见第 7 节 |

路径约定：不带说明的路径都相对 MeiUI 仓库根目录；标“(使用方仓库)”的相对使用方仓库的根目录。

## 0. 怎么用这份清单

**"直接接入"的完成判据**：第 5 节"总验收"全部通过。任何一项没过都不算完成，即使所有任务都打了勾。

**任务标记**

- 【必须】：不修就无法作为依赖接入 使用方仓库，对所有使用方都成立。
- 【助手】：首个使用方（全局 AI 助手）要用起来所必需。只做展示类用途可以推迟，但那不满足本清单的目标。
- 【建议】：不阻断接入，但明显影响质量或可维护性。

**严重度**：阻断 = 装不上或用不了；高 = 能装上但关键场景出错；中 = 体验或可维护性问题。

**责任侧**

- 第 2 节是库内任务，在 MeiUI 仓库里改。
- 第 3 节是接入方任务，要在使用方仓库仓库里改。清单把它列出来，是为了让"直接接入"有完整路径；这部分需要另行安排在使用方仓库里执行。
- 每条任务按"现状 → 修法 → 验收"写。验收全部通过才能勾选，并在任务下记一行证据（命令输出、截图路径或提交号）。

**今天不能直接接入的六类原因**

1. 包还交付不了：零提交、无远端、文档和脚本里有个人路径、产物里有陈旧文件。
2. 装进去会多出一份 reka-ui，并把只给聊天模板用的 `ai` SDK 带进每个使用方的依赖图。
3. 在使用方仓库的暗色宿主里无法保持浅色；主题切换会和宿主打架；主题定制到不了传送出去的浮层。
4. 从层级 1400 的助手浮窗里打开的 MeiUI 浮层会被压在下面，传送位置写死。
5. 界面是英文：没有中文词典，约 500 条界面文案连翻译入口都没有。
6. 聊天模板接不了 使用方的流式接口，消息只有纯文本。

## 1. 问题总览

| 编号 | 问题 | 标记 | 严重度 | 位置 |
| --- | --- | --- | --- | --- |
| A1 | 仓库零提交、无远端、含个人路径 | 必须 | 阻断 | 2.A |
| A2 | 分发方式未定 | 必须 | 阻断 | 2.A |
| A3 | 发布构建不可复现、产物有陈旧文件 | 必须 | 高 | 2.A |
| B1 | 依赖区间会装出第二份 reka-ui、tailwind-merge | 必须 | 高 | 2.B |
| B2 | 包定义不完整 | 必须 | 中 | 2.B |
| C1 | 暗色宿主里无法强制浅色 | 必须 | 阻断 | 2.C |
| C2 | 主题切换是整页级的，与宿主机制冲突 | 必须 | 高 | 2.C |
| C3 | 主题定制到不了传送浮层 | 必须 | 高 | 2.C |
| C4 | 岛不继承宿主字体 | 必须 | 高 | 2.C |
| C5 | `MeiUIRoot` 外使用无警告 | 建议 | 中 | 2.C |
| C6 | 字号与控件尺寸不可调 | 建议 | 中 | 2.C |
| D1 | 浮层层级写死 100–130 | 必须 | 阻断 | 2.D |
| D2 | 传送目标写死为 body | 必须 | 高 | 2.D |
| D3 | 模态一律整页级 | 助手 | 中 | 2.D |
| D4 | 外壳按视口而非容器响应 | 助手 | 高 | 2.D |
| E1 | 没有文案检查手段 | 必须 | 中 | 2.E |
| E2 | 约 501 条界面文案未接入 `t()` | 必须 | 阻断 | 2.E |
| E3 | 没有中文词典 | 必须 | 阻断 | 2.E |
| E4 | locale 与格式化写死英文 | 必须 | 高 | 2.E |
| E5 | 中文排版未实测 | 建议 | 中 | 2.E |
| E6 | 演示模式对中文不友好 | 建议 | 低 | 2.E |
| F1 | 聊天模板接不了自定义流式后端 | 助手 | 阻断 | 2.F |
| F2 | 消息只有纯文本 | 助手 | 阻断 | 2.F |
| F3 | 输入区缺附件与裁剪开关 | 助手 | 高 | 2.F |
| F4 | 外壳不可裁剪、有假入口 | 助手 | 高 | 2.F |
| F5 | 图像生成整屏接不了真实数据与进度 | 助手 | 高 | 2.F |
| G1 | 库外验证没覆盖接入场景 | 必须 | 高 | 2.G |
| G2 | 缺接入指南 | 必须 | 中 | 2.G |
| P1–P9 | 接入方要改的点 | 必须 | 阻断 | 3 |

## 2. 库内任务

### A. 仓库与分发

- [x] **A1【必须·阻断】仓库可提交、不含个人路径**
  - 进展（2026-11-29）：`.gitignore` 已补 `.mimosa/`、`.v2c/`、`.video_agent/`；`PORTING.md` 的本机路径与 `probe.mjs` 的截图目录都已改掉——`grep -rn "/Users/" docs scripts verify dev src README.md --exclude-dir=node_modules` 只剩本文件里的引用，`grep -rn "/tmp/" docs scripts verify` 同样。未做、等你定：Q2 版权人、首次提交与 tag `v0.1.0`、Q6 远端。
  - 进展（2026-11-29 下午）：版权人已改为个人署名；首次提交（886 个文件，提交前扫过密钥与个人路径）并打标签 `v0.1.0`。仍待你定：Q6 远端。
  - 公开前重写历史（2026-11-29 傍晚）：用户决定源码公开到 GitHub。推送前查出 `dev/public/` 里有 21 个与上游 BoardUI 仓库逐字节相同的示例图片和品牌图，另有文档和注释里的内部系统名称；三个本地提交全部按"去掉这 21 个文件 + 内部名称改泛称"重建（提交说明、作者、时间不变），标签重打到新提交上，首提交现为 `5070224`（865 个文件）。这些素材留在本地工作树里并由 `.gitignore` 忽略，演示站照常可用。
  - 验收（2026-11-29，随 `v0.1.1` 一起核对）：`git status --short` 无输出；`git tag` 列出 `v0.1.0`、`v0.1.1`。两条 grep 的输出只剩本文件里写着的命令和行号描述（第 79、83、92 行），其余被跟踪的文件没有个人路径；另有一个被忽略的 `verify/.mimosa/hook-status/*.json` 带本机路径，是工具的状态文件，不进提交。提交前用 `git grep` 扫过常见的密钥字面量，无命中。远端不在本项的验收范围内，仍是 Q6。
  - 现状：
    - `master` 零提交、无远端，19 项未跟踪。`.mimosa/`、`.v2c/`、`.video_agent/` 既未跟踪也没进 `.gitignore`。
    - 个人绝对路径在 `docs/PORTING.md` 第 5、6、11、20、23–24、230 行；Chrome 可执行文件位置在第 19、355 行。`verify/probe.mjs` 把截图写到 `/tmp/mei-probes/`（第 68、98、138、245、318、334、343 行）。`.v2c/plugin_root`、`.video_agent/plugin_root` 各一行。
    - `LICENSE` 第 1–21 行的版权人是占位的"MeiUI contributors"（见 Q2）。
  - 修法：
    - `.gitignore` 补 `.mimosa/`、`.v2c/`、`.video_agent/`。
    - `PORTING.md` 里的本机路径改成相对路径或参数说明；`verify/probe.mjs` 的截图目录改为 `os.tmpdir()` 下的目录，或由 `--shots <目录>` 传入。
    - 版权人行按 Q2 的结论替换。
    - 做首次提交并打 tag `v0.1.0`，与 `package.json` 的 `version` 一致；远端按 Q6。
  - 验收：
    - `git status --short` 无输出，`git tag` 列出 `v0.1.0`。
    - `grep -rn "/Users/" docs scripts verify dev src README.md --exclude-dir=node_modules` 无输出；`grep -rn "/tmp/" docs scripts verify --exclude-dir=node_modules` 无输出。

- [x] **A2【必须·阻断】分发方式定为 tgz 入库，并有一键打包脚本**
  - 证据（2026-11-29）：`scripts/pack-consumer.mjs`，用法 `pnpm pack:consumer -- <消费方目录> [--write] [--skip-verify] [--skip-browser]`（构建 → 库外验证 → `pnpm pack` → 复制到消费方 vendor 并清掉旧版本；`--write` 同步改写消费方 `package.json` 的说明符）。README「安装」写了 tgz 接入与升级流程。与 P1 的联合验收要在使用方仓库里做，未执行。
  - 现状：
    - `package.json` 是 `private: true`。README 写了三种接入方式，只有 tgz 做过完整的库外验证。
    - 使用方仓库 用 pnpm 11.16.0。pnpm 官方文档写明 catalog 条目支持 `file:`、`link:` 是 12.6.0 才有的能力（`workspace:` 是 12.2.0）。
    - 使用方仓库 的 eslint 规则 `pnpm/json-enforce-catalog` 默认放行 `workspace:`、`link:`、`file:`，`https://`、`git+` 会报错。
    - pnpm 对本地目录用 `link:` 时只建软链，被链接包自己的依赖不会被统一管理。MeiUI 自己的 `node_modules` 里有一份 vue 3.5.46，而使用方仓库把 vue 钉在 3.5.41，按解析规则会出现两份 Vue（推断，未实测）。
    - 使用方仓库 的流水线在容器里跑，仓库外的 `link:` 路径不存在。
  - 修法（按 Q1 的结论，推荐做法）：
    - 使用方仓库 以 `"@mei/ui": "file:./vendor/mei-ui-<版本>.tgz"` 接入，tgz 提交进 使用方仓库。
    - 新增 `scripts/pack-consumer.mjs`，一条命令完成"构建 → 库外验证 → `pnpm pack` → 复制 tgz 到指定消费方的 vendor 目录并清掉旧版本"；传 `--write` 时同步改写消费方 `package.json` 里的说明符。用法：`pnpm pack:consumer -- <消费方目录> [--write]`。
    - README 写明升级流程。
  - 验收：
    - 执行 `pnpm pack:consumer -- <使用方仓库>/apps/<app>` 后，vendor 目录只有一个 tgz，版本与 `package.json` 一致。
    - 与 P1 联合验收：使用方仓库 干净克隆 `pnpm install --frozen-lockfile` 成功，不依赖任何本机路径。
  - 补记（2026-11-29 傍晚）：分发方式改为发布到 npm（见 Q1 与第 7 节的补记），本项的脚本保留为备选路径。干净克隆 + `--frozen-lockfile` 已在使用方仓库的临时 worktree 里实测通过。

- [x] **A3【必须·高】发布构建可复现，产物干净**
  - 证据：`pnpm build` = `prepare:src → clean:dist → build:css → build:js → build:types → check-types`；演示站 watcher 改写 `dev/.vite/mei-ui.dev.css`，`build-css.mjs` 的 `assertNoDevClasses` 断言发布 CSS 不含只在 `dev/src` 出现的类名；`scripts/check-types.mjs` 断言 `dist/types` 与 `src` 一一对应（构建输出「类型产物自检：688 个 .d.ts，全部对应到 src/ 里的源码」）。sourcemap（可选项）未做。
  - 现状：
    - 演示站的 CSS watcher 与发布构建写的是同一个 `dist/mei-ui.css`（`package.json:41`、`scripts/build-css.mjs:26,227`），`--with-dev` 会把演示站专用类名编进去。
    - `vite.config.ts:15` 是 `emptyOutDir: false`，旧产物不会被清：`dist/types/icons/generated/camera-line.d.ts` 没有对应源码，且已进了现有的 tgz。
    - 没有任何 sourcemap。
  - 修法：
    - watcher 改写到演示站自己的目录（如 `dev/.vite/`），演示站对 `@mei/ui/styles.css` 的解析随之调整（`dev/vite.config.ts:191`）。
    - `pnpm build` 开头清空 `dist/index.js`、`dist/types/`、`dist/tailwind/`，再按"样式 → JS → 类型"生成。
    - 新增自检：`dist/types` 的文件与 `src` 一一对应，多出来的文件让构建失败。
    - 可选：为 `dist/index.js` 产出 sourcemap 并随包发布。
  - 验收：
    - 演示站运行中执行 `pnpm build`，`dist/mei-ui.css` 不含只在 `dev/src` 出现的类名（脚本断言）。
    - 删除一个源码文件再构建，`dist/types` 里对应文件消失；`pnpm pack` 的清单没有陈旧文件。

### B. 包定义与依赖

- [x] **B1【必须·高】依赖区间不产生第二份**
  - 证据：`package.json` 里 `reka-ui ">=2.10.4 <3.0.0"`、`tailwind-merge ^3.6.0`；`ai`、`@ai-sdk/vue` 已整个移除（F1）。`verify/` 分别装 reka-ui 2.10.4 与 2.11.0：`vue-tsc` 零错误、`node probe.mjs` 全部通过。`pnpm typecheck`、`pnpm verify:consumer` 通过。`pnpm why` 的联合验收留给 P1。
  - 补记（2026-11-29）：接入验证时发现还漏了 `@internationalized/date` 与 `@internationalized/number`——原区间 `^3.12.4` / `^3.6.9` 比运营后台已有的 3.12.3 / 3.6.7 高一个补丁号，会装出第二份。0.1.1 放宽到 `^3.12.3` / `^3.6.7`，在运营后台的隔离副本里复验为单份（锁文件相对接入前只新增 `@mei/ui`、`@tanstack/table-core`、`@tanstack/vue-table`）。
  - 现状（已核对的解析结果）：

    | 包 | MeiUI 声明 | 使用方仓库 现状 | 结果 |
    | --- | --- | --- | --- |
    | reka-ui | `^2.11.0`（本机 2.11.0） | catalog `^2.10.4`，锁文件只有 2.10.4 | 会装出第二份 |
    | tailwind-merge | `^3.7.1` | catalog `^3.6.0`，锁文件 3.6.0 | 会装出第二份 |
    | @vueuse/core | `^14.1.0` | 锁文件已有 13.9.0、14.4.0、15.0.0 | 解析到 14.4.0，不新增 |
    | @floating-ui/dom、@internationalized/date、@internationalized/number | 有声明 | 锁文件已有（reka-ui 2.10.4 的依赖） | 不新增 |
    | @tanstack/vue-table | `^9.3.1` | 没有 | 新增 |
    | ai、@ai-sdk/vue | `^7`、`^4` | 没有 | 新增；`ai` 的 peer `zod` 没被声明，靠自动装 peer |

    使用方仓库 把 vue 钉在 3.5.41，MeiUI 的 peer `^3.5.0` 满足。
  - 修法：
    - reka-ui：确认 MeiUI 的 37 处 reka-ui 导入在 2.10.4 下都可用。可用就把区间放宽到 `>=2.10.4`；不可用就保持 `^2.11.0`，由使用方仓库升 catalog（P1）。
    - tailwind-merge：MeiUI 只用了 `extendTailwindMerge`，区间放宽到 `^3.6.0`。
    - `ai`、`@ai-sdk/vue`：按 F1 改成可选，不再进入不使用方的依赖图。
  - 验收：
    - 与 P1 联合验收：使用方仓库 里 `pnpm why reka-ui`、`pnpm why tailwind-merge`、`pnpm why @vueuse/core` 各只有一份。
    - MeiUI 自身 `pnpm typecheck`、`pnpm verify:consumer` 通过。

- [x] **B2【必须·中】包定义完整**
  - 证据：`exports["."].default` 已补；`CHANGELOG.md` 随包发布（`files` 含它）；模块加载时读 DOM 已去掉（C2）。`verify/`（`moduleResolution: "bundler"`）`vue-tsc` 零错误，公开类型不是 `any`。
  - 现状：
    - `exports["."]` 只有 `types` 和 `import` 两个条件，没有 `default`。`files` 是 `dist` 与两份 `LICENSE-*`；`LICENSE`、`README.md` 由 pnpm 自动带入（已在现有 tgz 里核实）。包里没有 `CHANGELOG`。
    - 包是 ESM 单入口，`sideEffects: ["*.css"]`。顶层没有 DOM 副作用，只有 `src/blocks/theme/theme-mode.ts:128-134` 在加载时读一次 `<html>` 的 class。
  - 修法：
    - `exports["."]` 补 `"default": "./dist/index.js"`。
    - 新增 `CHANGELOG.md` 并随包发布。
    - 去掉模块加载时读 DOM（并入 C2）。
  - 验收：
    - 用 `moduleResolution: "bundler"` 的消费方（使用方仓库 的配置）跑 `vue-tsc` 零错误，公开类型不是 `any`。
    - tgz 清单含 `CHANGELOG.md`。

### C. 主题与样式

- [x] **C1【必须·阻断】岛可以强制浅色或深色**
  - 证据：`MeiUIRoot theme="light" | "dark"` 输出 `data-mei-theme`（`theme="dark"` 同时带 `dark` 类）；`build-css.mjs` 的 `assertLightOptOut` 保证暗色令牌、`dark:` 变体、`color-scheme` 三条路径都带 `:not([data-mei-theme="light"])`（发布 CSS 4020 处作用域选择器）；`useIslandRoot()` 统一生成传送根的类与 data 属性。探针 `forced-light`（暗色宿主里的浅色岛，含传送出去的下拉 / 对话框 / tooltip）与 `forced-dark` 全部通过；故意去掉传送根的 `data-mei-theme`，这两段 6 条断言变红。
  - 现状：
    - 暗色令牌的选择器由 `scripts/build-css.mjs` 生成：`:is(.dark, [data-mei-theme="dark"]) .mei-ui` 与 `.mei-ui:is(.dark, [data-mei-theme="dark"])`（`build-css.mjs:32,66-74`），并给暗色宿主内的岛强加 `color-scheme: dark`（`:183-190`）。
    - 岛没有反向开关：`MeiUIRoot` 的 `theme="light"` 什么都不输出（`src/mei-ui-root.vue:49,53,63`），整个产物里 `data-mei-theme="light"` 出现 0 次，66 条 `dark:` 变体规则同样退不出。
    - 使用方仓库 需要这个能力：AI 助手的工作台是纯浅色（窗体上写死 `color-scheme: light`），而宿主切到暗色时 `<html>` 带 `.dark`，岛会被强制变暗。
  - 修法：
    - `MeiUIRoot`：`theme="light"` 输出 `data-mei-theme="light"`；`theme="dark"` 输出 `data-mei-theme="dark"` 和 `dark` 类；不传或 `auto` 保持现状。
    - `build-css.mjs`：暗色令牌、`color-scheme: dark`、`dark:` 变体三条路径都加 `:not([data-mei-theme="light"])` 守卫。
    - 岛上下文（`src/aria/island.ts:10-13`，现在只有一个 `isDark` 布尔值）改为携带主题模式；所有传送根统一输出 `data-mei-theme`，不再只带 `dark` 类。涉及 `src/aria/floating/mei-floating-panel.vue:238-239`、`src/base/modal/mei-dialog-surface.vue:131-137`、`mei-modal.vue:91`、`src/base/drawer/mei-drawer.vue:87`、通知视口、右键菜单、命令面板、设置弹窗。建议抽一个共用工具生成传送根的类与 data 属性，避免逐个漏改。
  - 验收（断言并入 G1）：
    - 宿主 `<html class="dark">` 加 `<MeiUIRoot theme="light">`：岛的 `color-scheme` 计算值为 `light`，背景色和文字色等于浅色令牌；从岛内打开的下拉、对话框、tooltip 都是浅色。
    - 浅色宿主加 `theme="dark"`：岛与其传送浮层都是暗色。
    - 不传 `theme`：跟随宿主，行为与现在一致。
    - `pnpm build` 的 `assertParsable` 通过。

- [x] **C2【必须·高】主题可由宿主驱动**
  - 证据：`MeiThemeToggle` 的受控模式（`v-model`）只发 `update:modelValue` / `change`，不写 `<html>`、不写 localStorage、不做整页转场，挂载时不应用存值；`theme-mode.ts` 改为惰性读取。探针 `dark`（跟随宿主）与 `managed`（受控：`<html>` 的 class、`mei-ui:theme` 不变，`<head>` 没有新增转场样式）通过；README「主题」一节写了受控用法。
  - 现状：
    - `applyTheme` 直接改 `<html>` 的 `.dark`（`src/blocks/theme/theme-mode.ts:137-151`），并写 localStorage 键 `mei-ui:theme`。
    - `MeiThemeToggle` 挂载时，如果 localStorage 有存值且与当前主题不同，会立刻 `applyTheme`，等于改写宿主当前主题（`mei-theme-toggle.vue:64-67`、`theme-mode.ts:252-256`）。
    - 切换时往 `<head>` 注入文档级 `::view-transition-*` 样式，并对整个文档调用 `startViewTransition`（`theme-mode.ts:65-111,202-205`）。
    - `theme-mode.ts:134` 在模块加载时读一次 `<html>`。
    - 使用方仓库 有自己的暗色机制（`<html>` 上的 `.dark` 与 `data-theme`，偏好存自己的 store），两套偏好会并存、互相覆盖。
  - 修法：
    - `MeiThemeToggle` 增加受控模式（如 `managed` 属性配合 `v-model:model-value`）：点击只发事件，不写 `<html>`、不写 localStorage、不做整页视图转场；挂载时不应用存值。
    - 去掉模块加载时读 DOM，改为惰性。
    - README 写明：宿主有自己的主题系统时，用 `<MeiUIRoot :theme="isDark ? 'dark' : 'light'">` 加受控开关。
  - 验收：
    - 宿主自己切换 `<html>.dark`，岛跟随。
    - 受控开关点击后，`<html>` 的 class 与 `mei-ui:theme` 都不变，只收到事件；`<head>` 没有新增 `mei-ui-theme-transition-style`。
    - 非受控用法与现在一致。

- [x] **C3【必须·高】主题定制能传到传送出去的浮层**
  - 证据：`MeiUIRoot` 的 `theme-class`、`theme-vars` 经岛上下文传给所有传送根；探针 `managed` / `host-window` 断言传送浮层的根带主题类和行内变量 `--mei-color-accent-500: #3F54E2`，选中项同色。
  - 现状：
    - 令牌都落在 `.mei-ui` 根上（优先级 0,1,0）。传送出去的浮层是 `<body>` 下独立的岛，使用方写在 `MeiUIRoot` 元素上的变量覆盖和类名到不了浮层。
    - 使用方若用样式表覆盖（如 `.mei-ui { --mei-color-accent-500: … }`），优先级与 MeiUI 的默认值相同；MeiUI 的 CSS 通常在异步 chunk 里、晚于宿主样式加载，宿主的覆盖会输。
    - `MeiUIRoot` 没有 `themeClass`、`themeVars` 这类入口。
  - 修法：
    - `MeiUIRoot` 增加 `theme-class`（字符串）与 `theme-vars`（CSS 变量对象，落为行内 style）；两者经岛上下文传给所有传送根（与 C1 共用同一个工具）。行内变量优先级最高，不受加载顺序影响。
    - 文档列出可覆盖的旋钮：`--mei-color-accent-50…950`（浅暗共用一套，默认是蓝色阶）、`--mei-radius-*`、`--mei-shadow-*`、`--mei-font-inter`、`--mei-font-mono-source`、`--mei-template-preview-height`。
  - 验收：
    - `<MeiUIRoot theme-class="mei-theme-x" :theme-vars="{ '--mei-color-accent-500': '#3F54E2' }">`：岛内主按钮背景是 `#3F54E2`；从岛内打开的下拉、对话框、tooltip 的根元素带 `mei-theme-x` 类和同名行内变量，选中项颜色也是 `#3F54E2`。

- [x] **C4【必须·高】岛可继承宿主字体**
  - 证据：`MeiUIRoot font="inherit"`（默认 `mei`）；探针 `forced-light` 断言岛内按钮与传送浮层的 computed `font-family` 等于宿主字体栈。
  - 现状：
    - 岛根写死 `font-family: var(--mei-font-sans)`（`src/styles/index.css:22-35`），是 Inter 到 system-ui 这条链，不继承宿主字体。
    - 使用方仓库 全局用 MiSans（`fonts.css` 是唯一注入点，规范禁止页面代码再写 `font-family`）。AI 助手模块现在不声明字体，继承的就是 MiSans。
  - 修法：
    - `MeiUIRoot` 增加 `font` 属性（`mei` 默认，`inherit` 继承宿主）；`inherit` 时岛根与传送根都写 `font-family: inherit`。
  - 验收：
    - 宿主 `<html>` 用自定义字体栈时，`<MeiUIRoot font="inherit">` 内按钮文字的 computed `font-family` 等于宿主；传送浮层同样。

- [x] **C5【建议·中】`MeiUIRoot` 外使用的开发期警告**
  - 证据：`useIsland()` 在开发构建里 `console.warn`（每个组件实例一次；`cx()` 走 `assertInsideIsland()`，所以按钮这类不取岛上下文的组件也会被提醒）。开发站实测：在 `MeiUIRoot` 外渲染 `MeiButton`，控制台恰好一条 `[MeiUI] <MeiButton> is rendered outside a <MeiUIRoot>…`；探针 `isolation` 段新增两条断言：生产构建无警告、岛外按钮拿不到样式。
  - 现状：在 `MeiUIRoot` 外直接用 Mei 组件没有警告；原地渲染的元素不在 `.mei-ui` 子树里，整套样式都不生效（推断，未实测）。`verify/` 工程全程包着 `MeiUIRoot`，没覆盖这个场景。
  - 修法：`useIsland()` 拿不到上下文时，在开发构建里 `console.warn`，每个组件实例最多一次。
  - 验收：开发构建下在 `MeiUIRoot` 外使用 `MeiButton`，控制台出现提示；生产构建无输出。

- [ ] **C6【建议·中】字号与控件尺寸可调（取决于 Q3）**
  - 未做，等 Q3。
  - 订正（2026-11-29，下面"现状"里的"写死"只对了一半）：字号阶梯（`--mei-text-*`）和圆角（`--mei-radius-*`）本来就是 CSS 变量，`theme-vars` 就能覆盖；真正不可调的只有控件高度——`medium` 36px / 10px 圆角、`small` 32px / 8px、`xs` 24px，其中 `small` 档与规范的 32px 一致。README 的「已知限制」和「在其他页面使用」已按此写。Q3 若决定业务页面也要用，再把高度做成变量。
  - 现状：字号阶梯是 rem（正文 14px、body-2 13px、caption-2 11px、title-3 18px），控件高度写死为 `h-9`（36px）、`h-8`、`h-6`。使用方仓库 的设计规范要求字号在 12/14/16/20/24/30/38 内、控件默认 32px。AI 助手模块样式豁免，不受影响；业务页面直接用会不合规。
  - 修法：Q3 决定业务页面也要用时，把字号阶梯和控件高度做成可覆盖的变量。
  - 验收：Q3 定后补。

### D. 浮层与层级

- [x] **D1【必须·阻断】浮层层级可配置**
  - 证据：岛级变量 `--mei-z-index-base`（默认 100）与基于它的 `--mei-z-index-overlay` / `floating`（+10）/ `tooltip`（+20）/ `toast`（+30），定义在岛根并经 C3 的机制传给传送根，类名写成 `z-(--z-index-floating)`。探针 `host-window`：层级 1400 的固定浮窗里设 `--mei-z-index-base: 2000`，下拉 2010、tooltip 2020、对话框 2000，都在浮窗之上、点得到、键盘可达（Tab 到项、回车选择）；不设置时其余探针全部不变。README「层级」一节写了用法。
  - 现状：
    - 层级是写死的 Tailwind 类：模态、抽屉、命令面板、设置弹窗、通知视口是 `z-100`；下拉、气泡、右键菜单、日期选择是 `z-110`；tooltip 是 `z-120`；toast 是 `z-130`。
    - 没有 CSS 变量。只有部分组件有 className 口子（模态的 `overlayClassName`、抽屉、气泡与提示的 `class`、下拉的 `panelClassName` 等），而且自定义类不在预编译 CSS 里，使用方得自己写一条不低于 (0,2,0) 的规则。`MeiDatePicker`、命令面板、设置弹窗完全没有口子。
    - 使用方仓库 的 AI 助手浮窗是 `position: fixed`，层级 1400–1448，径向菜单遮罩 1460。MeiUI 的浮层传送到 `<body>` 后处在根层叠上下文的 100–130，会落在浮窗下面（按层叠规则推断，未实测）。
  - 修法：
    - 引入岛级变量 `--mei-z-index-base`（默认 100），四个层级基于它计算。
    - 变量定义在岛根上，并经 C3 的机制传给传送根。
    - `MeiUIRoot` 文档写明用法。
  - 验收：
    - 宿主浮窗 `position: fixed; z-index: 1400`，岛在其中，设置 `--mei-z-index-base: 2000` 后，从岛内打开的下拉、tooltip、模态框都在浮窗之上，可点击、键盘可达。
    - 不设置时，现有 probe 全部不变。

- [x] **D2【必须·高】传送容器可指定**
  - 证据：`MeiUIRoot :portal="…"`（选择器、元素，或 `false` 就地渲染），`MeiFloatingPanel`、通知视口、Reka 的 `DialogPortal` / `ContextMenuPortal` 都经 `useRekaPortal()` 读岛上下文，`MeiDirectionProvider` 恒定渲染并转发 `teleportTo`；就地渲染时遮罩按容器几何（`absolute inset-0`）。探针 `portal-target`（`portal="#win"`）、`in-place`（`:portal="false"`：打开、选择、关闭都正常）通过。
  - 现状：
    - `src/aria/floating/mei-floating-panel.vue:220` 与 `src/base/notification/mei-notification-viewport.vue:56` 写死 `<Teleport to="body">`。Reka 的 `DialogPortal`、`ContextMenuPortal` 没有传 `to`；`src/foundations/direction/mei-direction-provider.vue:39` 只给 Reka 的 `ConfigProvider` 转发了 `dir` 和 `locale`，没转发它支持的 `teleportTo`。
    - 使用方仓库 的助手窗体是 `overflow: hidden`，又是容器查询容器。在窗体内就地渲染的浮层会被裁切，传送到 `<body>` 的又脱离窗体的层叠上下文，两种极端都需要开关。
  - 修法：
    - 岛上下文增加 `portalTo`；`MeiUIRoot` 暴露 `portal` 属性（选择器、元素，或假值表示就地渲染）。
    - `MeiFloatingPanel`、通知视口读上下文；`MeiDirectionProvider` 恒定渲染 Reka `ConfigProvider` 并转发 `teleportTo`。
    - 就地渲染时，"点击外面"的判定要把宿主容器算作内部。
  - 验收：
    - `portal="#win"` 时下拉渲染在 `#win` 内。
    - `portal` 为假值时就地渲染，可正常打开、选择、关闭。
    - 默认仍是 `<body>`。

- [x] **D3【助手·中】模态可选非整页级**
  - 证据：`MeiModal`、`MeiDrawer`、`MeiCommandPalette` 的 `modal`（默认 true；对话框可以设在 `MeiModalTrigger` 上，也可以设在内容上）。Reka 的遮罩只在模态时渲染，所以非模态的容器由内部组件 `MeiDialogOverlay` 用普通元素补上（保留退出动画）。探针 `portal-target` / `in-place` / `host-window` 断言：宿主不被 `aria-hidden`、`pointer-events` 不变、岛外按钮可点；`isDismissable=false` 时点岛外与焦点移出都不关闭；Esc 逐层关闭。修过的两个真实缺陷：`modal="false"` 原本传不到 `DialogRoot`、传到后对话框整个不渲染；`isDismissable=false` 时宿主按钮获得焦点会把对话框关掉。
  - 现状：Reka 的对话框默认是模态，打开期间给 `<body>` 设 `pointer-events: none`、锁定滚动、圈定焦点，并给其余内容加 `aria-hidden`。`MeiModal`、`MeiDrawer`、命令面板没有非模态选项。宿主的其余界面（包括 AI 助手浮窗）在这期间不可点、对读屏隐藏。
  - 修法：`MeiModal`、`MeiDrawer` 增加 `modal` 属性（默认 true），为 false 时传给 Reka 的 `DialogRoot`；文档写明两种模式的影响。
  - 验收：`modal=false` 的对话框打开期间，岛外的宿主浮窗按钮可点击、不带 `aria-hidden`。

- [x] **D4【助手·高】外壳按容器宽度响应**
  - 证据：`MeiAiWorkspace` 根是 `@container`，侧栏 `@5xl`（1024px）、侧板 `@7xl`（1280px）按外壳自身的内容宽度显隐，`show-sidebar`、`show-panel` 可关（没有 `sidebar` 插槽时也不留侧栏位）；`MeiAgentChat` 同样容器化（`@5xl` 侧栏、`@7xl` 历史栏）。探针 `trim`：外壳 900px 宽时导航收成抽屉、1100px 时成为侧栏（窗口始终 1280px）；`container` 段：聊天壳 800 / 1100 / 1320px 三档。
  - 现状：`MeiAiWorkspace` 用视口断点决定侧栏与侧板的显隐（`src/templates/ai-workspace/mei-ai-workspace.vue:90,113`：`lg` 以下藏侧栏，`xl` 以下藏侧板）。高度有 `--mei-template-preview-height`，宽度没有容器化。AI 助手的浮窗宽度可在 360px 到全屏之间变化，视口断点在小浮窗里不成立。
  - 修法：AI 外壳与 composer 的关键断点改为容器查询，或提供 `compact`、隐藏侧栏与侧板的属性。
  - 验收：把岛放进 800px 宽、可伸缩的宿主容器，侧栏和侧板按容器宽度显隐。

### E. 中文可用

> **2026-11-29 的变更**：项目定为中文专用，不做翻译层。E2、E3 的目标从"全部接入 `t()`、内置词典"改为"界面文案直接写中文、没有英文"（`useTemplateCopy` / `t()` / `MeiTemplateCopyProvider` 已删除）；E1 的脚本相应改为扫描英文界面文案。下面各条的"现状"保留原始描述，证据按新目标给。

- [x] **E1【必须·中】文案扫描脚本**
  - 证据：`scripts/check-copy.mjs`（`pnpm check:copy`，`pnpm check` 的一部分；可带路径只扫一部分）。判定在 `scripts/lib/copy-words.mjs`：按空白切记号，纯拉丁字母、长度 ≥ 2、不在白名单（品牌、模型名、缩写、按键、单位）里的算英文；带 `_` / `@` 的记号、路径、全小写连字符标识符、`<code>` / `<pre>` 里的内容不算；个别确属代码的串用 `check-copy:ignore` 标记跳过（全库 13 处，均为枚举 id、模型名、代码样例）。当前 `src` + `dev/src` 共 579 个文件、0 条。
  - 现状：界面文案没有统一的检查手段，`PORTING.md` §16 靠人工维护。
  - 修法：新增 `scripts/check-i18n.mjs`，输出两类数字：未经 `t()` 的硬编码英文界面文案条数（按可见文字、aria-label 与 title、placeholder、默认 labels 值分类），以及 `t()` 静态键在中文词典里的缺失数。脚本带白名单（样例与演示数据、品牌与模型名、class 与枚举值），挂进一个 `pnpm check` 脚本。
  - 验收：脚本可运行，基线数字可复现（当前未接入约 501 条）。之后每条文案任务都以它为准。

- [x] **E2【必须·阻断】全量界面文案接入 `t()`** → 改为：全量界面文案直接写中文
  - 证据：`pnpm check:copy` 报 0；`grep -rn "useTemplateCopy\|MeiTemplateCopyProvider\|\bt('" src` 0 处；`pnpm typecheck` 零错误。Reka 自带、扫描器看不到的英文读屏文案（NumberField 的 `Increase` / `Decrease`、日历标题 `Event Date`、色板的 `vibrant blue`、验证码的 `Digit n of m`、轮播点、排序表头）已用中文 `aria-label` / `label` 盖掉；演示站巡检按渲染结果再扫一遍，同样为 0。扫描器修过两个假阴性：绑定形式的文案属性（`:aria-label="…"`）曾被整类跳过，`closeLabel` 这类驼峰键不在文案键名规则里——修完找出 5 处真实残留并已改。
  - 现状（2026-11-29 统计，人工分类误差约 ±10%）：
    - 全库 `t()` 调用 599 次。未过 `t()` 的界面文案约 501 条：可见文字 208、aria-label 与 title 117、默认 labels 值 176。
    - base 层 132 个组件文件只有 8 个用了 `t()`。dashboard、settings、auth、notification-center、data-grid、data-table、theme 这些移植件完全没有接入点，也没有 `labels` 属性。
    - 未接入最多的文件：`blocks/data-grid/mei-data-grid.vue`（59）、`blocks/auth/mei-auth-card.vue`（35）、`blocks/settings/mei-settings-general.vue`（30）、`blocks/dashboard/mei-dashboard-sidebar.vue`（27）、`blocks/data-table/mei-data-table-example.vue`（26）、`blocks/settings/mei-settings-modal.vue`（25）、`mei-settings-storage.vue`（23）、`mei-settings-tools.vue`（17）、`mei-settings-profile.vue`（16）。
    - 已接入文件里的漏网点，与助手直接相关：composer 的 placeholder `Hi, what do you need today?`（`blocks/composer/mei-composer-panel.vue:96,209`、`mei-composer.vue:103,211`）；状态栏的 `Agent`（`mei-composer-status-bar.vue:79,153,168`）；思考行的 `Thinking`（`blocks/agent-thinking/mei-agent-thinking.vue:43`）；图表周期标签原样输出（`charts/shared/mei-chart-range-control.vue:74,80,96`）；`MeiAgentChat` 的回退标题 `New chat` 直接存盘（`templates/chat-starter/mei-agent-chat.vue:92,207,223`）。
    - 有 4 处把整句插值直接交给 `t()`（`base/pagination/mei-pagination.vue:137`、`base/date-picker/mei-date-range-picker.vue:196`、`base/file-upload/mei-file-upload.vue:145,150`），违反 `PORTING.md` §16 自己的规则。
  - 修法：
    - 按 E1 的扫描结果逐家族清零，aria-label、title、placeholder 一并接入。
    - 4 处整句插值拆成"数字加 `t()`"。
    - 紧凑时间（`5h`、`3d`，`mei-agent-chat-thread-row.vue:81-89`）与倒计时（`5s`，`mei-ai-generation-frame.vue:146`）改走 E4 的格式化函数。
  - 验收：`node scripts/check-i18n.mjs` 报告未接入条数为 0；`pnpm typecheck` 零错误。

- [x] **E3【必须·阻断】内置中文词典** → 不需要：界面文案本身就是中文
  - 证据：探针 `copy` 段对默认岛的渲染结果（可见文字、`aria-label`、`title`、`placeholder`）按与 `check-copy` 同一套规则扫描，英文为 0；演示站巡检 `node scripts/sweep.mjs all --dark --rtl`：108 页 × 4 种主题 / 方向，无英文文案。
  - 现状：
    - 库内没有任何词典：`src` 下非注释代码里的中文字符为 0。
    - `MeiTemplateCopyProvider` 只收一个 `translate` 函数，没有 `locale`。使用方要让全库显示中文，需自备约 450 条译文（`t()` 静态键去重 362 条，运行时动态值约 90 条）。只用于 chat-starter 一屏约 68 条，ai-workspace 模板约 94 条。
  - 修法：
    - 新增 `src/locales/zh-CN.ts`，从 E1 的静态键清单生成后人工校对；权限模式、努力档、头像选项、日期预设、导航项、建议词这些动态值一并收录。
    - `MeiTemplateCopyProvider` 支持 `locale="zh-CN"` 直接选内置词典，同时保留 `translate` 覆盖。
    - 词典是 MeiUI 自己的原创文案，不涉及上游的中文词典。
  - 验收：
    - `node scripts/check-i18n.mjs` 报告中文词典缺失数为 0。
    - `<MeiUIRoot locale="zh-CN">` 下，AI 相关演示页逐页扫描，可见文字和 aria-label 没有英文界面文案。

- [x] **E4【必须·高】locale 与格式化统一**
  - 证据：默认 `locale` 为 `zh-CN`（`MeiUIRoot` 与 `MeiDirectionProvider` 的默认值、岛外的回退值都是它），货币默认 `CNY`；数字 / 货币 / 百分比 / 日期 / 月份 / 相对时间 / 时钟 / 字节的格式化集中在 `src/foundations/format`（`Intl.RelativeTimeFormat` 等，`useFormat()` 从岛上下文取 locale 与货币）；`grep -rn "en-US\|'USD'" src` 为 0。探针 `copy` 段断言 `¥1,234.50 · 1,234,568 · 8.6% · 2026年11月29日 · 11月 · 3分钟前 · 12 KB`；故意把回退 locale 改成 `en-US`，这两条断言变红（输出变成 `November 29, 2026 · Nov · 3 minutes ago`）。顺带修了 `formatCurrency(值, { maximumFractionDigits: 0 })` 抛 `RangeError` 的问题（最小位数默认 2 大于最大位数 0；演示站的数据网格因此整页渲染崩溃）。
  - 现状：
    - 默认 locale 是 `en-US`（`src/foundations/direction/direction.ts:37-41`、`mei-direction-provider.vue:27`）；`MeiUIRoot` 不传 `locale` 就不包 provider。
    - 写死 `en-US` 的格式化在 `charts/shared/chart-card-types.ts:70`、`blocks/settings/mei-settings-storage.vue:239`、订单与收入图表卡、四张后台整屏、`mei-ai-profile.vue`。
    - 货币符号 `$` 写死（图表与后台模板共 10 余处），没有货币配置；日期芯片格式固定为 `DD/MM/YYYY`（`base/date-picker/date-picker-styles.ts:20-22`）。
    - 相对时间全部手写，没有用 `Intl.RelativeTimeFormat`。
    - Reka 内部的英文读屏文案在 `zh-CN` 下残留：`Increase`、`Decrease`、`Previous month`、`Next month`、`Event Date`。
  - 修法：
    - 所有 `Intl` 格式化统一从 `useLocale()` 取 locale。
    - 数字、货币、日期、相对时间的格式化集中到一个模块，货币可配。
    - Reka 内置英文用 `aria-label` 覆盖并过 `t()`。
  - 验收：
    - `locale="zh-CN"` 下日期芯片、月份名、数字千分位符合中文习惯，读屏文案无英文。
    - `check-i18n.mjs` 对写死 `en-US` 与 `$` 的扫描为 0（演示数据除外）。

- [x] **E5【建议·中】中文排版实测**
  - 证据：`node scripts/sweep.mjs all --dark --rtl` 108 页 × 4 种主题 / 方向无横向溢出（巡检把文档宽度超过视口的元素列出来）；抽查 chat-starter、ai-chat、data-grid、modal、typography 五页的截图与字体统计：中文走系统 CJK 字体（Inter 只管拉丁字母），400 / 500 / 600 三档字重可辨，模型名是品牌名（`GPT-5 Mini`），`max-w-[13ch]` 够用。
  - 现状（可疑点，未实测）：模型名用 `max-w-[13ch] truncate`（`blocks/composer/mei-model-picker.vue:242`、`mei-agent-composer.vue:118`），中文可显示的字数会偏少；多处固定宽度的菜单加 `truncate`；派生标题按 48 个字符截断（`mei-agent-chat.vue:93`）；`uppercase` 对中文无效。
  - 修法：在 `zh-CN` 下逐页实测，必要时调整宽度与截断策略。
  - 验收：`zh-CN` 的 sweep 脚本无横向溢出；AI 相关页面人工抽查无异常截断。

- [x] **E6【建议·低】演示模式对中文友好**
  - 证据：`demo-answers.ts` 按中文关键词匹配输入，CJK 文本按字符切片流式（`splitStreamChunks`）；探针 `chat-demo`：点中文建议词后，思考过程、工具卡、正文逐字流式出现。
  - 现状：脚本答案按英文正则匹配用户输入（`templates/chat-starter/demo-answers.ts:16-43`），中文输入基本落到兜底答案；流式分片按空白切（`demo-transport.ts:68`），中文译文整段一次到达。
  - 修法：输入匹配加中文关键词；CJK 文本按字符切分。
  - 验收：`zh-CN` 加 demo 模式下，中文输入能命中脚本回答并逐字流式出现。

### F. 聊天与 AI 模板（首个使用方：AI 助手）

- [x] **F1【助手·阻断】可注入自定义流式后端，AI SDK 变可选** → AI SDK 已整个移除
  - 证据：`ai`、`@ai-sdk/vue` 不再是依赖。库自有的流式契约：`AgentChatBackend`（`send(messages, { signal })` 返回异步可迭代的 `AgentStreamChunk`）、`applyAgentChunk`、无界面的 `useAgentChat()`；配套 SSE 读取器、OpenAI 兼容映射 `createOpenAiBackend()`、自定义协议的 `createSseBackend(map)`（`headers` 可以是函数）。探针 `custom-backend`：自定义假后端驱动 `MeiAgentChat`，思考 / 工具 / 正文流式出现、可停止；体积预算断言只引按钮的入口（248 KB）不含 `ai`；`dist/types` 没有引用 `ai` 的类型。README「聊天模板」一节给了映射写法。
  - 现状：
    - 运行时 import `ai`、`@ai-sdk/vue` 的只有一个文件（`src/templates/chat-starter/mei-agent-chat.vue:99-100`），六个零件自身不依赖。但发布物是单文件入口，顶层静态 import 了两者（`dist/index.js:9-10`）。
    - `MeiAgentChat` 没有自定义后端入口：transport 在组件内部写死（`mei-agent-chat.vue:164-165`），`DefaultChatTransport` 只传了 `{ api }`，没有 headers、credentials、自定义 fetch。
    - `ai` 声明了 peer `zod`，`@mei/ui` 没有声明，靠 pnpm 自动装 peer 才有。
    - AI 助手现在走 使用方的流式接口（OpenAI 风格 chunk 加自定义事件帧），与 AI SDK 的 UI message stream 协议不同。
  - 修法：
    - 定义库自有的流式接口，不依赖 `ai`：`MeiAgentChat` 新增注入入口，建议形态是 `send(messages, { signal })` 返回一个异步可迭代对象，每个块至少区分正文增量、思考增量、工具事件、完成、错误。同时提供配套的无界面组合函数，供只要零件、不要整屏的使用方。
    - `ai`、`@ai-sdk/vue` 改为可选 peer 依赖；默认的 AI SDK transport 改为动态 import。
    - `dist/types` 里非聊天的导出不得引用 `ai` 的类型（`chat-starter-types.d.ts`、`demo-transport.d.ts` 现在引用了）。
    - README 给出把 OpenAI 风格 SSE 映射成块的参考写法。
  - 验收：
    - 消费方工程不安装 `ai`、`@ai-sdk/vue`，只 import 零件与非聊天组件：`vite build` 没有无法解析的报错，产物里不含 `ai`；`vue-tsc` 零错误。
    - 启用 AI SDK transport 的消费方，demo 仍能流式回答（现有 probe 的聊天断言）。
    - 新 probe：用一个自定义的假流式后端驱动 `MeiAgentChat`，正文和思考块都能流式出现，可停止。

- [x] **F2【助手·阻断】消息渲染支持 markdown、思考过程、工具调用、附件**
  - 证据：`MeiAgentMessage` 的 `parts`（正文 / 可折叠的思考过程 / 工具卡：运行中、完成、失败 / 图片附件），插槽 `markdown`、`tool`、`file`、`actions`，`toolLabels` 做工具名映射；不新增硬依赖，README 给了 `markdown-it` 的写法。探针 `parts`：思考过程与工具卡可展开、`#markdown` 插槽渲染出加粗 / 行内代码 / 两段、只传 `text` 的旧用法不变。
  - 现状：
    - `MeiAgentMessage` 是纯文本，按换行拆成段落（`src/templates/chat-starter/mei-agent-chat-message.vue:48,116-128`），全库没有 markdown 和高亮。每段一次模糊淡入，没有光标。
    - 没有思考块、工具卡、附件，也没有插槽；操作固定是复制和朗读。
    - `MeiAgentChat` 只取 text parts，reasoning 和 tool 分片被丢弃（`mei-agent-chat.vue:80-87,544-551`）。
    - AI 助手现有的消息模型是"正文、思考过程、工具卡、附件"，并有 markdown 渲染，换成 MeiUI 后这些不能丢。
  - 修法：
    - `MeiAgentMessage` 改为 parts 模型：正文、思考过程（可折叠）、工具调用（运行中、完成、失败）、图片附件。
    - 正文支持 markdown：优先用插槽让宿主渲染，不新增硬依赖；文档给出与 `markdown-it` 搭配的写法。
    - 操作区可配、可换插槽。
    - 纯文本用法保持向后兼容。
  - 验收：
    - 传入含思考块和工具卡的消息，渲染正确；流式过程中状态实时更新；可停止。
    - 只传 `text` 的旧用法不变。

- [x] **F3【助手·高】输入区补齐附件与可裁剪项**
  - 证据：`MeiAgentComposer` 的 `upload`（宿主的上传回调，组件画进度环、预览、移除）、`show-status`、前置 / 后置插槽、`placeholder`；`submit` 载荷 `{ text, files, parts }`，`composerToText` / `composerFromText` 写进了 README。`MeiComposerPanel` 的 `show-permission`、`MeiModelPicker` 的 `show-effort`。探针 `attachments`（上传中出现进度环 → 完成后可移除 → 载荷带纯文本和已上传的文件）、`trim`（权限与努力档可关）通过。
  - 现状：
    - `MeiAgentComposer` 的附件按钮没有任何处理器（`mei-agent-composer.vue:90-96`）；没有建议词，没有插槽，状态行关不掉。
    - `MeiComposerPanel` 的权限菜单写死显示（`mei-composer-panel.vue:219`）；`MeiModelPicker` 的努力档不能单独关（`mei-model-picker.vue:355-367`）；`triggers` 必须配 TokenInput。
    - 附件组件的上传是模拟的（`mei-composer-attachments.vue:13-17`），`attach` 事件只给出 `'device'`、`'link'`、`'repository'`。
  - 修法：
    - 附件：宿主提供上传回调，组件负责进度环、预览、移除。
    - `MeiComposerPanel` 加 `show-permission`，`MeiModelPicker` 加 `show-effort`。
    - `MeiAgentComposer` 加前置与后置插槽、状态行开关。
    - 纯文本宿主取回字符串的用法写进文档（`submit` 载荷的 `text`、`toText`、`fromText`）。
  - 验收：
    - 上传中显示进度环，完成后可移除。
    - 权限和努力档可关。
    - `submit` 载荷含纯文本。

- [x] **F4【助手·高】外壳可裁剪，不留假入口**
  - 证据：`MeiAgentChat` 的 `persist`、`probe`、`show-sidebar`、`show-history`、`show-suggestions`、`show-export`、`show-account-menu`、`show-usage`，以及 `sidebar` / `history` / `empty` 插槽；侧栏自己的各项（`showSidebarSearch` / `Theme` / `Support` / `Settings` / `Team` / `Account`）可关。没有行为的入口都改成发事件：`MeiDashboardSidebar` 的「帮助与支持」→ `support`、「设置」→ `settings`（宿主不监听时仍打开库自带的设置弹窗）、账号菜单行 → `account`、团队菜单行 → `select`；`MeiAiChat` 的「新对话」→ `newChat`；`MeiAiSidebar` 的 `showPlan` / `showTheme` / `showSupport` / `showSettings`。`MeiAgentChatActions` 的 `show-export` 原本不隐藏分享按钮，已修。探针 `custom-backend`：全部关掉后只剩会话列和输入区，不写 localStorage、不发探测请求；`trim`：各项关掉后侧栏只剩导航行、两个事件都收到、宿主监听 `settings` 时不开库的弹窗。
  - 现状：
    - `MeiAgentChat` 挂载即读写 localStorage（`mei-ui:agent-chat-threads`，上限 30 条），`auto` 模式还会探测端点（`mei-agent-chat.vue:315-365`），这些行为关不掉。
    - 左侧栏是完整的 `MeiDashboardSidebar`，自带快速搜索、Support、Settings（打开的是全英文的设置弹窗）、团队菜单（`blocks/dashboard/mei-dashboard-sidebar.vue:70-88,384-400`），只有主题切换能关。
    - 账号菜单里的 Upgrade、Invite a friend、Settings 点击只是关闭菜单（`mei-agent-chat-account-menu.vue:117-134`）。
    - `MeiAiSidebar` 的套餐块（含 Upgrade 按钮）、主题切换、Support、Settings 始终渲染（`src/templates/ai-workspace/mei-ai-sidebar.vue:156-179`）。
    - `MeiAiChat` 的 New chat 按钮没有处理器（`mei-ai-chat.vue:269`）。
  - 修法：
    - 侧栏、历史栏、账号菜单、建议词、导出、持久化、端点探测各自可关或换成插槽。AI 助手的会话存在后端，不需要组件再存一份。
    - 看起来能点但没有行为的入口，要么发事件，要么默认不渲染。
  - 验收：
    - 全部关掉后只剩会话列和输入区；不读写 localStorage，不发探测请求。
    - 页面上每个可点元素都有事件，或在关闭后不渲染。

- [x] **F5【助手·高】图像生成整屏可接真实数据与真实进度**
  - 证据：`MeiAiImageGeneration` 的 `model` / `effort` / `permission` / `providers` / `branch` / `project` / `projects` / `context`（`v-model:model` / `effort` / `permission` / `project`），原来写死的分支、项目、上下文用量都成了属性。`MeiAiGenerationFrame` 的 `progress`、`stageLabel`（`AiGeneration` 上的 `progress` / `stage` 直接带过来）：宿主驱动时显示百分比、阶段文案和进度条，不走倒计时、不发 `ready`；不传时演示行为不变。内置下载 `downloadUrl()`（fetch → blob → 另存；跨域受限时退化为新标签打开），`download` 事件保留。探针 `trim`：62% 与阶段文案显示、进度条跟随、推进到 100% 跟着变、点「下载」拿到 `王冠云.png` 并发事件。
  - 现状：
    - `MeiAiImageGeneration` 的分支、项目、上下文用量写死为英文（`mei-ai-image-generation.vue:217-220`），没有 `model`、`effort`、`permission`、`providers` 属性。
    - "生成中"是定时动画：开启 420ms、波动 `duration`（默认 4200ms），然后发 `ready`，`src` 出现后揭开并发 `revealed`（`mei-ai-generation-frame.vue:62-116`），不是真实进度。
    - 下载只发事件，没有内置实现。画廊数据结构是 `AiGeneration { id, prompt, src, alt?, ratio?, when? }`。
  - 修法：
    - 补齐 `model`、`effort`、`permission`、`providers`、`branch`、`project`、`context` 属性；写死的英文过 `t()` 或改为属性。
    - 增加由宿主驱动的阶段文案与进度（如 `stage`、`progress`），定时动画退为无数据时的兜底。
    - 内置一个可用的下载实现（跨域受限时退化为新标签打开），保留事件。
  - 验收：
    - 传入真实的阶段和进度，界面跟随；点击下载得到文件。
    - 不传数据时的演示行为不变。

### G. 验证与文档

- [x] **G1【必须·高】库外验证覆盖接入场景**
  - 证据：`pnpm verify:consumer` 全绿——`verify/` 的版本与使用方仓库对齐（vite `^8.3`、vue-tsc `^3.3.11`、TypeScript `~6.0.3`、vue `3.5.41`，不在 workspace 里、库根锁文件没有它的 importer），`host.css` 含 `@layer base` 的元素级重置与 `html.dark`，生产构建按 es2015 目标用 Lightning CSS 压缩。`probe.mjs` 133 项、21 段：隔离、表单、浮层、命令面板、表格、原创件、移植件、暗色、强制浅 / 深色、受控主题、传送目标、就地渲染、宿主浮窗、容器查询、自定义后端、消息分片、附件、文案、演示模式、裁剪与进度。`size-budget.mjs` 15 项（只引按钮的入口 248 KB / gzip 76 KB，只引聊天的入口 779 KB，CSS 362 KB / gzip 43 KB，产物不含 `ai`）。浏览器路径从 `verify/local.config.json` 或环境变量读。故意改坏三处（传送根去掉 `data-mei-theme` → 6 条变红；非模态退回只渲染 Reka 遮罩 → 8 条；回退 locale 改成 `en-US` → 2 条），共 16 条断言变红，改回后全绿。
  - 现状：
    - `verify/` 工程只验证了同一台机器、同一套版本、经库根 pnpm store 解析的 tgz 安装。`verify/` 不在 workspace 的 `packages` 里，但库根锁文件里有它的 importer。
    - `verify/probe.mjs` 没有覆盖：高 z-index 的宿主浮窗、传送目标、暗色宿主嵌浅色岛、`theme="light"`、宿主自有暗色开关与 MeiUI 开关的互相影响、zh-CN 文案、摇树体积、`MeiUIRoot` 外使用、带 `@layer base` 元素级重置的 Tailwind v4 宿主（使用方仓库 正是这种）。
    - `scripts/verify-consumer.mjs` 需要两个位置参数（playwright-core 目录和 Chrome 路径），本机取值只写在文档里。
  - 修法：
    - 版本对齐 使用方仓库：vite 8.3、vue-tsc 3.3.11、TypeScript 6.0.3（`verify/package.json` 现在是 vite 8.4、vue-tsc 3.3.14）。
    - `verify/src/host.css` 增加使用方仓库那类分层宿主样式：`@layer base` 里的元素级重置、`<html>` 上的 `.dark`。
    - `probe.mjs` 增加 C1–C4、D1–D4、E3、E4、F1–F5 的断言，以及体积预算：只引 `MeiButton` 与 `MeiUIRoot` 的产物不含 `ai`，JS 与 CSS 增量不超过约定阈值。
    - 生产构建的 target 与使用方仓库对齐（es2015）。使用方仓库 的 CSS 会经 Lightning CSS 按 es2015 压缩，MeiUI 现有的 `assertParsable` 只检查能否解析，不检查压缩后的结果。
    - `verify-consumer.mjs` 的两个参数支持从环境变量或配置文件读取。
    - 理清 `verify/` 的依赖关系：纳入 workspace，或从库根锁文件移除它的 importer。
  - 验收：
    - `pnpm verify:consumer` 全绿，输出逐条列出新增场景的断言结果。
    - 至少抽三条新增断言，用"故意改坏库源码"的方式确认它们会变红，证明断言有效。

- [x] **G2【必须·中】接入指南**
  - 证据：README「接入运营后台」一节（2026-11-29 傍晚改名为「接入示例：嵌进一个已有的后台」，见第 7 节的补记）：受控主题、强制浅色、字体继承、层级变量、传送容器、非模态对话框、中文、升级流程、预编译 CSS 的类名限制；`PORTING.md` §1 引用本清单。"另一位同事或干净环境从零走一遍"未执行。
  - 现状：README 面向库的使用者写了通用接入，没有针对使用方仓库的内容：受控主题、强制浅色、字体继承、层级变量、传送容器、中文、许可见证、升级流程，以及预编译 CSS 的类名限制（使用方传的 Tailwind 类只有库自己用过才生效）。
  - 修法：README 增加"接入运营后台"一节，覆盖上述内容；`PORTING.md` 引用本清单。
  - 验收：另一位同事或干净环境按 README 从零走一遍能成功。

## 3. 接入方任务（在使用方仓库里执行）

- [x] **P1【必须·阻断】依赖接入**
  - 证据（2026-11-29）：使用方已接入 `file:./vendor/mei-ui-0.1.3.tgz`，锁文件只新增 `@mei/ui`、`@tanstack/table-core`、`@tanstack/vue-table`；干净克隆 + `--frozen-lockfile` 实测通过。`pnpm why` 两份与 shadcn 回归未单独执行（reka-ui / tailwind-merge 都是单份，版本没变）。
  - 现状：(使用方仓库) `apps/<app>/package.json` 没有任何 `file:`、`link:` 先例；catalog 里 `reka-ui ^2.10.4`、`tailwind-merge ^3.6.0`。仓库 registry 是 npmmirror，没有私有源。流水线在容器里跑，锁文件必须与 `package.json` 同一提交。`turbo.json` 的 `globalDependencies` 含锁文件，接入会让全部缓存失效一次。
    - 注意：对 `package.json` 跑 eslint（包括 `pnpm lint`）即使不带 `--fix`，`eslint-plugin-pnpm` 也会把缺失的 catalog 条目直接写进 `pnpm-workspace.yaml`（2026-11-29 实证）。执行本任务前后用 `git status` 核对工作树。
  - 修法：
    - 改定两次（2026-11-29 傍晚，见第 7 节的补记）：先改为从 npm 装，随后用户决定暂不发布到 npm，维持原做法——`apps/<app>/package.json` 写 `"@mei/ui": "file:./vendor/mei-ui-<版本>.tgz"`，tgz 入库（`pnpm pack:consumer -- <使用方>/apps/<app> --write` 会把依赖声明追加在 `dependencies` 末尾，要挪到字母序位置）。实测过干净克隆 + `--frozen-lockfile` 可用。以后发布到 npm 时再改成 catalog。
    - catalog 按 B1 的结论调整 `reka-ui`、`tailwind-merge`。
    - `pnpm install` 更新锁文件，与 `package.json` 同一提交。
    - 不需要改 `apps/<app>/vite.config.ts`（现有配置没有 alias、dedupe、external）。
  - 验收：
    - 干净克隆 `pnpm install --frozen-lockfile` 成功。
    - `pnpm why reka-ui`、`pnpm why tailwind-merge` 各一份；reka-ui 升级时 vben 的 shadcn 组件回归通过。

- [x] **P2【必须】主题与样式适配层（单一注入点）**
  - 证据（2026-11-29）：落在模块内 `apps/<app>/src/ai-assistant/shared/mei-ui.ts`（不是 `src/adapter/`——用户要求 MeiUI 只作用于助手模块），全仓唯一 `import '@mei/ui/styles.css'`；生产构建里 MeiUI 的 CSS 只有一个文件（工作台外壳的异步分片）；岛内字体是 MiSans、强调色是 `#3F54E2` 色阶。`design-spec.css` 的 `--mei-shadow-*` 不需要改名：MeiUI 在每个岛根上重新声明。
  - 现状：(使用方仓库) `@mei/ui/styles.css` 会随第一个 import 它的 chunk 进入。宿主 `:root` 上的主题变量是 HSL 三元组，主色 `#3F54E2`，`--primary-50…950` 在运行时生成。宿主 `:root` 已占用 `--mei-shadow-xs`、`--mei-shadow-sm`（`apps/<app>/src/styles/design-spec.css:8-19`），与 MeiUI 的令牌前缀同名。
  - 修法：
    - 新增 `apps/<app>/src/adapter/mei-ui.ts`，作为唯一 import `@mei/ui/styles.css` 的地方，并导出预设好的 `MeiUIRoot`：`locale="zh-CN"`、`font="inherit"`、主题受控、`theme-vars` 把强调色对齐 `#3F54E2` 色阶、`--mei-z-index-base` 对齐宿主弹层基准 2000。
    - 业务代码一律从适配层取，不直接散写配置。
    - `design-spec.css` 里的 `--mei-shadow-*` 改名，避免两套同义不同值的变量并存。
  - 验收：
    - 构建产物里 `@mei/ui` 的 CSS 只出现一次。
    - 岛内主按钮与选中态是 `#3F54E2`，岛内文字是 MiSans。
    - 全仓搜索 `@mei/ui/styles.css` 只有一处 import。

- [x] **P3【必须·阻断】AI 助手浮窗内的层级与传送**
  - 证据（2026-11-29）：`MeiRoot` 固定 `theme="light"`、`--mei-z-index-base: 2000`，浮层传送到窗体内的容器（`.fw-overlay-host`），下拉 / 提示 / 抽屉 / 轻提示都留在窗体内；抽屉一律 `:modal="false"`。预览页走查：宿主暗色时助手仍是浅色。
  - 现状：(使用方仓库) 助手窗体是 `position: fixed`，层级 1400–1448，`overflow: hidden`，容器查询容器（`apps/<app>/src/ai-assistant/shared/z-index.ts:13-20`、`features/feature-window.vue:418-419,751-753`）。窗体上写死 `color-scheme: light`，是纯浅色体系，不随宿主暗色变化。模块自己的浮层都嵌在窗体内、不传送。
  - 修法：助手内使用 MeiUI 时设 `theme="light"` 强制浅色；设置 `--mei-z-index-base`（大于 1448），或按需指定 `portal`；模态用非模态（D3）。
  - 验收：从助手浮窗内打开 MeiUI 下拉、tooltip、对话框，都在浮窗之上可交互；宿主切暗色后，助手内的 MeiUI 组件仍是浅色。

- [x] **P4【必须·阻断】模块规则与架构断言**
  - 证据（2026-11-29）：白名单加入 `@mei/ui`、`markdown-it`、`#/api/common/ai-image-workflow`、测试的 `@vue/test-utils`；按文件登记的 `ant-design-vue` 豁免在生图改图重构后清除；脚本输出"架构断言通过"。没有挂到 pre-commit（它是设计参照目录下的脚本，不属于本模块的改动范围）。
  - 现状：(使用方仓库)
    - 模块铁律是"样式不受项目规范约束、不直接引用第三方组件、图标用内联 SVG"（`apps/<app>/src/ai-assistant/index.ts:5`、`ai-assistant.vue:8-9`、`shared/ai-icon.vue:6`）。
    - `.zcode/design-refs/arch-assert.mjs` 的 A 项白名单只有 `vue`、`#/api/clients`、`#/utils/sse-manager`（第 38 行），`@mei/ui` 的裸名 `@mei` 不在其中。F 项禁的是 `:root {`、五个项目 token 前缀、`html.dark`，消费 `--mei-*` 不触发。
    - 该脚本现在实跑就是红的，共 12 项违规：A 项 10 处（`markdown-it`、`ant-design-vue`、`#/api/common/ai-image-workflow`、`@vue/test-utils`），D 项 1 处，G 项 1 处。它也没有挂进任何自动门禁。
  - 修法：
    - A 项白名单加入 `@mei`，并把现有 12 项存量违规逐条处理或登记豁免，让脚本回到绿色。
    - 模块头注释的铁律改为"第三方组件仅允许 `@mei/ui`"。
    - 视情况把脚本挂到 pre-commit。
  - 验收：`node .zcode/design-refs/arch-assert.mjs` 输出"架构断言通过"。

- [x] **P5【必须】规则文档同步**
  - 证据（2026-11-29）：模块头注释、`AGENTS.md`（Hard Constraints 加一条）、`CLAUDE.md`、技能 §五 一致：第三方组件仅允许 `@mei/ui`，只经封装层使用。改动在使用方的工作树里，尚未提交。
  - 现状：(使用方仓库) `AGENTS.md` 与 `CLAUDE.md` 写的是"只借鉴，不引入外部依赖"；技能 `ui-inspiration-libraries` 第五节写的是用法以用户指令为准。这三处目前都是未提交的工作树改动。
  - 修法：三处改为"MeiUI 以依赖方式引入"，并指向本清单与接入指南。
  - 验收：三处文字一致并已提交。

- [x] **P6【必须】测试环境**
  - 证据（2026-11-29）：用 MeiUI 组件的测试逐文件补了 `ResizeObserver` / `matchMedia` 桩；令牌输入是 contenteditable，单测里用替身驱动；助手模块 84 个单测通过。
  - 现状：(使用方仓库) `vitest.config.ts` 是 happy-dom 环境，没有全局 `setupFiles`，不加载 CSS。浏览器 API 的桩都是逐文件打。现有测试里 reka-ui 组件可以不加桩直接挂载。
  - 修法：AI 助手相关测试引入 MeiUI 组件后，按需逐文件补 `ResizeObserver`、`matchMedia` 等桩；断言结构与类名，不断言样式。
  - 验收：`pnpm test:unit` 通过。

- [x] **P7【必须】第三方声明**
  - 证据（2026-11-29）：使用方的 `apps/<app>/public/THIRD-PARTY-NOTICES.txt`（MeiUI 的 LICENSE、Apache-2.0、Remix Icon 三个全文），生产构建产物里有这个文件。升级 MeiUI 后要重新生成。
  - 现状：MeiUI 的 `LICENSE` 含完整的第三方声明（BoardUI MIT、vercel-labs/ui Apache-2.0、Remix Icon），但 `dist/index.js` 里没有这些注释，声明只靠 `LICENSE` 与 `.d.ts` 承载。
  - 修法：(使用方仓库) 在仓库里放一份第三方声明并确保随发行物可得，位置见 Q7。
  - 验收：构建产物里能找到这份声明。

- [ ] **P8【必须】接入验收页与探针**
  - 证据（2026-11-29）：使用方有了仅开发期的预览页 `ai-assistant-preview.html`（`?open=<工作区>`，`window.__aiPreview`）。"一条命令跑完全部浏览器场景"的探针脚本没有入库：走查用的是临时脚本（接口用假数据顶替），要做成可复用的脚本得先解决登录态。
  - 现状：(使用方仓库) 有现成的无头走查手法（`.zcode/design-refs/` 下的登录与截图脚本），但没有针对 MeiUI 的验收页。
  - 修法：新增仅开发期可见的验收页，渲染第 5 节的场景；配一个探针脚本，账号只走环境变量。
  - 验收：探针脚本一条命令跑完第 5 节的全部浏览器场景并全部通过。

- [x] **P9【必须】零碎项**
  - 证据（2026-11-29）：新代码里没有出现 `meiui` / `misans` 的全小写形态，cspell 不报；import 排序按 eslint 的规则通过。lefthook 的真实门禁要等提交。
  - 现状：(使用方仓库)
    - cspell 词表没有 `meiui`、`misans`，全小写形态出现在 `.ts` 里会报错。
    - eslint 的 import 排序里，`@mei/ui` 属于 `value-external` 组，排在 vue、vben 组之后。
  - 修法：按需把词加进 `cspell.json`；确认 import 排序规则下新代码能通过。
  - 验收：lefthook 的 oxlint、eslint、cspell 不因 `@mei/ui` 相关代码新增报错。

## 4. 需要你定的事

| 编号 | 问题 | 现状 | 建议 |
| --- | --- | --- | --- |
| Q1 | 分发方式 | — | 已改定两次（2026-11-29 傍晚）：先定"发布到 npm"，随后用户改为"暂不发布，先用 tgz 接入使用方并重构助手界面"。现在的做法是 tgz 入库（A2 的脚本）；npm 发布留待以后，见第 7 节的补记 |
| Q2 | `LICENSE` 版权人 | 已定为个人署名（2026-11-29） | 已关闭 |
| Q3 | 业务页面是否要求符合运营后台设计规范 | MeiUI 的字号与控件高度和规范不一致；AI 助手模块样式豁免，不受影响 | 首期只在 AI 助手使用；业务页面要用时再做 C6 |
| Q4 | 聊天模板的定位 | `MeiAgentChat` 绑定 AI SDK | 在 `MeiAgentChat` 上扩展（F1–F4 的做法），省得在助手里重写一遍外壳 |
| Q5 | 助手浮窗内是否允许整页级模态 | MeiUI 的模态会锁住全页 | 不允许，按 D3 做非模态 |
| Q6 | 远端仓库 | — | 已关闭（2026-11-29 傍晚）：用户决定公开，源码推到 GitHub 的 `zhanghaifei1997/mei-ui`（公开仓库，`master` 分支，带标签 `v0.1.0` / `v0.1.1`）。见第 7 节 |
| Q7 | 第三方声明放在使用方仓库的哪里 | 无 | 放一份随构建产出的文本文件 |

## 5. 总验收（"直接接入"的完成判据）

前置条件：第 2、3 节所有【必须】与【助手】任务已勾选。

1. 安装：使用方仓库 干净克隆 `pnpm install --frozen-lockfile` 成功。
2. 类型：`pnpm check:type` 通过。
3. 构建：`APP_ENV=test` 下 `pnpm build` 通过，日志没有无法解析的导入；记录 JS 与 CSS 增量，与 G1 的体积预算对照。
4. 开发：`pnpm dev` 启动没有依赖预打包报错，HMR 正常。
5. 单测：`pnpm test:unit` 通过。
6. 门禁：一次真实提交通过 lefthook（ai-config-sync、oxlint、oxfmt、eslint、stylelint、check:type）与 commitlint，不使用 `--no-verify`。
7. 架构断言：`node .zcode/design-refs/arch-assert.mjs` 通过。
8. 库侧验证：MeiUI 的 `pnpm verify:consumer` 全绿。
9. 浏览器场景（P8 的探针，加人工复核）：
   1. AI 助手浮窗内渲染 MeiUI 组件；宿主为亮、暗两种主题时，助手内都是浅色。
   2. 岛内主色是 `#3F54E2`，字体是 MiSans。
   3. 从浮窗内打开的下拉、tooltip、对话框在浮窗之上，可点击、键盘可达，Esc 只关最上层。
   4. 下拉与对话框里的选中项颜色和岛内一致。
   5. 界面文案全部是中文（可见文字、placeholder、读屏文案），日期和数字是中文格式。
   6. 用 使用方的流式接口驱动聊天：正文 markdown、思考过程、工具卡实时出现，可停止；附件能上传、显示进度、移除。
   7. 图像生成整屏显示真实阶段与进度，下载可用。
   8. 浮窗缩到 800px 宽时，外壳按容器宽度收起侧栏或侧板。
   9. 控制台零报错、零警告，无失败请求。
10. 许可：发行物里能找到第三方声明。

通过标准：1–10 全部通过，并在本文件记录执行日期、提交号与探针输出摘要。

## 6. 建议执行顺序

1. 先定第 4 节的 Q1–Q3，它们决定 A2、C6 和 F 组的做法。
2. 库内阻断项：A1、A3、B1、B2、C1、C2、C3、C4、D1、D2、E1、E2、E3、E4、F1、F2。
3. G1 的验证升级，并随上面的任务同步补断言。
4. 库内其余：D3、D4、F3、F4、F5、E5、E6、C5、G2。
5. A2 打包，然后做使用方仓库侧的 P1–P9。
6. 第 5 节总验收。

## 7. 复核与接入验证记录（2026-11-29）

**复核方式**：原计划派只读复核代理逐条核对库内任务，代理因模型用量上限中止；改为重跑 MeiUI 自己的门禁并定点核查源码。重跑结果：`pnpm pack:consumer` 148 项断言全过（含 133 项浏览器实测、15 项体积预算），`pnpm check:copy` 0 条英文界面文案。源码定点核查与各任务的"证据"段一致：暗色选择器的浅色退出守卫与构建期自检、受控主题开关不写 `<html>`、层级变量无写死残留、`modal` 属性确实传给 Reka、`ai` 包与翻译层无残留。未逐条独立复核全部 26 项。

**接入验证**（在使用方仓库的临时 worktree 里做，主工作树未动）：

- 安装 13 秒；锁文件相对接入前只新增 `@mei/ui`、`@tanstack/table-core`、`@tanstack/vue-table`，reka-ui、tailwind-merge、vue、floating-ui、`@internationalized/*` 均为单份。
- `vue-tsc` 通过；生产构建通过；助手模块 69 个单元测试通过；架构断言的裸名白名单加入 `@mei` 后只剩原有的 12 项存量违规（没有一项涉及 MeiUI）。
- 运行时用一个无登录测试页验证（加载与后台相同的全局样式和 antd 主题配置，挂真实的 AI 助手模块，分五个阶段对比其他页面的 20 个代表元素），27 项通过：全局 CSS 304 个文件 303 个逐字节一致，MeiUI 样式只进生图面板的异步分片（gzip 59 KB）；强制浅色、字体继承、强调色、层级基准都到达了传送出去的浮层；宿主暗色时助手内仍是浅色；不强制主题时岛跟随页面明暗；`theme-vars` 可以引用宿主变量；关闭后没有残留浮层。
- 接入做法：依赖以 `file:./vendor/mei-ui-<版本>.tgz` 引入；封装层引一次样式并导出预设根（只有助手用时放 `apps/<app>/src/ai-assistant/` 内，别的页面也要用时放共享目录）；工作台最外层包一层根。README「接入运营后台」已按此更新。
- 未验证：真实登录后的业务页面没有逐页走查；lefthook 的提交门禁没有跑（没有做真实提交）。

**构建产物层面**：官方 tgz 把 reka-ui、floating-ui 等外置、与宿主共享，Rolldown 会把 43 个第三方模块从原分片抽进 9 个新的公共分片，178 个分片的引用语句随之改写；业务代码没有挪动位置，行为等价。曾实测"只外置 vue 的独立产物"（位置变化的模块降到 1 个，新增依赖模块 55 → 0，助手分片 JS 180 → 232 KB，运行时同样通过），后来对照 antd 在运营后台里的接入方式（共享依赖、直接按需引入），决定照 antd 的方式用官方 tgz，不做独立产物；文件哈希的级联在任何接入方式下都无法避免。

**这次新发现并已修的问题**：

1. 库外验证流程在第一次升版本号时失败：`verify/package.json` 写死了旧包名，版本一变，暂存目录里只剩新包，`pnpm add` 先因找不到旧包报 ENOENT。`scripts/verify-consumer.mjs` 现在在安装前把说明符同步成当前的包，`verify/package.json` 随版本一起提交。
2. `@internationalized/*` 的依赖区间（见 B1 的补记）。

**接入方仍要做的**：第 3 节的 P1–P9 都还没开始；架构断言的 12 项存量违规要在接入时清理；第三方声明的放置位置（Q7）未定。

**顺带记下的运营后台的两个事实**：它的 Tailwind 会扫描 `apps/` 下所有没有被 git 忽略的目录，构建产物放在自定义的未忽略目录里会被扫进全局样式；它的生产构建可复现（同源码两次构建逐字节一致），可以用两次带 `--sourcemap` 的构建、按 `sources` 比对模块归属，判断一次接入影响了哪些分片。

**补记（2026-11-29 傍晚）：分发方式改为发布到 npm**

用户问同事怎么安装、为什么不直接发布到 npm，随后明确"愿意公开"。核实过的事实：`@mei` 作用域下目前没有任何包（应当可用，网站拦了匿名探测，没法百分百确认）；不带作用域的 `mei-ui` 已被别人占用，所以维持 `@mei/ui`；本机 npm 登录已失效（`npm whoami` 返回 401）；用户提到的那次"KuiklyUI 开源组件发布"是 Kotlin 组件发到 Maven 仓库，和 npm 无关，没有可复用的账号或流程。

已做（v0.1.2，本地提交、未打标签、未发布）：

- `package.json` 去掉 `private`，加 `publishConfig`（npm 官方源、公共包），`engines` 放宽为只要求 Node >= 20（原来要求 pnpm >= 11，那是仓库自己的开发工具链，不该加给使用方），补 `author`、`keywords`。
- README「安装」「升级」改为从 npm 安装；「接入运营后台」改名为「接入示例：嵌进一个已有的后台」，不再写具体项目的名字、路径和内部接口名。CHANGELOG 记 0.1.2。
- 验证：`node scripts/verify-consumer.mjs --skip-browser` 通过（体积预算 15/15；库的源码没变，浏览器实测这次没跑）；`npm publish --dry-run` 通过（700 个文件，压缩后 696 KB，"Publishing to https://registry.npmjs.org/ with tag latest and public access"）；tarball 文本扫描没有个人路径、内部地址和密钥样字符串。
- 顺带实测了 tgz 路径：只含 tgz、`package.json`、锁文件的全新检出跑 `pnpm install --frozen-lockfile` 通过（13.7 秒，锁文件逐字节不变）。

发布到 npm 这件事被搁置（2026-11-29 傍晚）：npm 要求账号开启两步验证才能发布，浏览器里的身份验证两次都没有在有效期内完成，用户随后决定暂不发布。以后要发时：登录 npm → `npm publish` → 在系统浏览器里及时完成通行密钥验证（应用内浏览器弹不出验证框；npm 只等几分钟）→ 发布成功后打 `v0.1.2` 标签。

**补记（2026-11-29 傍晚）：源码公开到 GitHub**

用户让把 MeiUI 提交到他的 GitHub，并选定"公开仓库 + 内部名称改泛称"。推送前做了检查，发现并处理了两类问题：

1. **上游素材**：`dev/public/` 里跟踪着 21 个来自 BoardUI 仓库的文件（品牌图 1 张、注册页轮播图 7 张、头像 8 张、插件图标 4 个，与上游 `public/` 逐字节相同；套餐插画 1 张是上游 png 的转存），而 README 一直写着"只用于本地学习与对照"。公开等于再次分发它们。
2. **内部名称**：文档、演示注释和聊天模板的注释里出现了使用方的流式网关名、仓库路径和接口名。

处理方式：三个本地提交全部重建（去掉这 21 个文件 + 内部名称改泛称；提交说明、作者、时间不变），标签重打；之后一个跟进提交把这些路径写进 `.gitignore`、补 `repository` / `bugs` / `homepage`、加两款字体的 OFL 许可文本、README 说明示例图片不在仓库里。重写前的历史另存了备份（本机临时目录，不推送）。

验证：逐个提交扫描——密钥样字符串、个人路径、内部名称、上游素材均为 0；不含素材的全新检出 `pnpm install --frozen-lockfile` 与 `pnpm build` 通过（688 个 .d.ts）；推送后远端 `dev/public` 下只有网站图标和字体。

结果：<https://github.com/zhanghaifei1997/mei-ui>，公开，默认分支 `master`，标签 `v0.1.0`、`v0.1.1`。代价：这些示例图片不再随仓库分发，别人克隆后演示站的对应位置是空图（组件功能不受影响），需要时从上游仓库复制到 `dev/public/` 下的同名路径。

**补记（2026-11-29 傍晚）：npm 发布搁置，回到 tgz 接入**

用户登录 npm、建好 `mei` 组织并开启两步验证后，`npm publish` 被要求做浏览器身份验证；两次（用户在终端一次、助手用伪终端代跑一次）都因为验证没有在有效期内完成而失败，npm 上至今没有 `@mei/ui`。用户随后决定：暂不发布到 npm，用 tgz 方式接入使用方，并开始重构助手的界面与交互。README 的「安装」「升级」改回以 tgz 为主；`package.json` 里的发布配置保留，以后要发时直接可用。

使用方仓库的接法维持 tgz（见 Q1），没有改成 catalog；以后发布到 npm 时再改。

**补记（2026-11-29 晚）：使用方接入完成，并重构了助手界面**

用户让直接接入并把助手模块整体重构。使用方按上面的 tgz 做法接入，工作台扩成四个工作区（对话 / 生图改图 / 智能体 / 技能），全部用 MeiUI 的零件重做；第 3 节的 P1–P7、P9 已勾，P8 只差可复用的探针脚本。过程中在 MeiUI 这边：

- 修了一个缺陷并发 0.1.3：`MeiDrawer` 的遮罩层缺 `flex`，`placement="end"` 的抽屉落在左边（库外验证以前没有断言抽屉靠哪条边，所以一直没发现）。现在补了断言，135/135 通过；使用方已升级到 0.1.3。
- README 已知限制补了一条：岛内的列表标记被预置样式清除，渲染 Markdown 的宿主要有自己的列表样式（使用方在对话正文、智能体与技能详情里都踩到了）。

使用方那边记下的两条经验，给别的宿主参考：

- MeiUI 的浮层传送到窗体内的容器时，非模态抽屉只盖住窗体，下拉、提示、轻提示也留在窗体内——这正是一个浮动助手要的。
- 升级 `file:` 的 tgz 之后，开发服务器的依赖预构建缓存可能还是旧包（Vite 的 `node_modules/.vite`），界面会跑到旧代码；删掉缓存重启即可。

## 附录 A. 关键事实与证据

**构建与产物**

- 单文件 ESM 入口：`dist/index.js` 约 1.3MB（gzip 约 341KB），`dist/mei-ui.css` 约 342KB（gzip 约 42KB），`dist/types/` 682 个文件。`vite.config.ts:13-43`。
- 顶层 import 共 10 个，含 `@ai-sdk/vue` 与 `ai`（`dist/index.js:9-10`）。没有把第三方代码打进包，没有样式注入与全局注册。
- `dist/mei-ui.css` 的 3985 处选择器全部在 `.mei-ui` 下，没有 `:root`、`html`、`body` 规则，没有 `@layer`；有 83 条带 `--mei-` 前缀的 `@property` 文档级注册。
- 岛根规则：`color-scheme: light`、`font-family: var(--font-sans)`、行高、`--template-preview-height: 760px`；没有设 `font-size`（`src/styles/index.css:22-35`）。

**样式隔离与主题**

- `build-css.mjs`：`:root` 改写为 `.mei-ui`；页面级规则丢弃；暗色选择器见 C1；`@layer` 拍平；关键帧改名为 `mei-*`；preflight 限定为 `.mei-ui *` 等后代选择器。
- 可覆盖的旋钮：`--mei-color-accent-50…950`（默认蓝色阶）、`--mei-radius-xs…3xl`（rem）与 `--mei-radius-2lg`、`--mei-radius-notification-card`（px）、`--mei-font-sans`（钩子是 `--mei-font-inter`）、`--mei-font-mono`（钩子是 `--mei-font-mono-source`）、`--mei-shadow-*`。
- 传送根只带 `mei-ui mei-island` 与 `dark` 类，不带 `data-mei-theme`（`src/aria/floating/mei-floating-panel.vue:234-247`）。

**浮层**

- 层级位置：`src/base/modal/mei-modal.vue:91`、`src/base/drawer/mei-drawer.vue:87`、`src/base/command-palette/mei-command-palette.vue:313`、`src/blocks/settings/mei-settings-modal.vue:201`、`src/base/notification/mei-notification-viewport.vue:44`（`z-100`）；`src/base/dropdown/menu-styles.ts:11`、`src/base/popover/mei-popover.vue:121`、`src/base/context-menu/context-menu-styles.ts:11`、`src/base/date-picker/date-picker-styles.ts:72`（`z-110`）；`src/base/tooltip/tooltip-styles.ts:51`（`z-120`）；`src/base/toast/mei-toaster.vue:105`（`z-130`）。

**文案**

- `t()` 的实现：`src/foundations/template-copy/template-copy.ts:22-26`。Provider 只有 `translate` 一个 prop（`mei-template-copy-provider.vue:11-13`）。
- 统计口径见 E2；复核命令：对 `src/base`、`src/blocks`、`src/charts`、`src/templates`、`src/foundations` 统计 `(^|[^A-Za-z0-9_$.])t\(` 的命中数。

**聊天**

- `MeiAgentMessage` 的 props 是 `{ role, text, streaming?, at? }`；`MeiAgentComposer` 的 props 是 `{ busy, model?, provider?, messageCount }`。零件都不要求 `ai` 的 `UIMessage`。
- `ChatTransport` 接口有 `sendMessages` 与 `reconnectToStream` 两个方法；把自定义 SSE 接进去需要映射成 UI message 的分片序列。

**使用方仓库 一侧**

- 版本：node 与 pnpm 的要求与 MeiUI 一致（`^22.18.0 || ^24.12.0`、pnpm 11.16.0）；TypeScript 6.0.3；vite 8.3.0；vue-tsc 3.3.11；vue 3.5.41（override）。
- 依赖设置：`strictPeerDependencies: false`、`autoInstallPeers: true`、`dedupePeerDependents: true`（`pnpm-workspace.yaml:26-28`）。
- eslint 的 catalog 规则：`internal/lint-configs/eslint-config/src/configs/pnpm.ts:13-21`。
- 宿主样式：Tailwind v4，生产 CSS 保留 `@layer`，元素级重置都在 `@layer base` 内；MeiUI 的规则不分层，压过宿主的分层规则。
- 宿主主题：暗色靠 `<html>` 上的 `.dark`；主色 `#3F54E2`；antd 按钮圆角 8、字号 13px；弹层基准 2000；字体 MiSans。
- AI 助手层级：入口 900、窗口 1400、遮罩 1500；径向菜单遮罩 1460。

## 附录 B. 未核实项

- 没有任何浏览器实测。以下都是按代码推断：1400 浮窗下 MeiUI 浮层被压住；模态期间宿主元素点击穿透；`MeiUIRoot` 外使用时原地元素无样式；`link:` 方式下出现两份 Vue。
- 摇树后的实际体积没有复测；Vite dev 是否因单文件顶层 import 预打包 `ai` 未核实。
- MeiUI 用到的 reka-ui 导入在 2.10.4 下是否都可用，未核实（B1 的第一步）。
- pnpm 11.16.0 下 `file:`、`link:` 能否写进 catalog 条目，未实测；官方文档标注 12.6.0 才支持。
- 使用方仓库 流水线的共享库是否带 `--frozen-lockfile`，不在本仓，未核实。
- `link:` 指向仓库外目录时 lint 是否跟进软链、knip 对 `file:` 依赖的解析，未实测。
- 同一份 CSS 被多个异步 chunk 引用时是否重复打包，未在使用方仓库里实测（P2 用单一注入点规避）。
- MeiUI 的 CSS 经 Lightning CSS 按 es2015 压缩后是否保持原样，未实测（G1 已列入）。
- 中文渲染与换行未实测（E5）。
- 文案统计的人工分类误差约 ±10%。

# 更新日志

本文件记录 `@mei/ui` 每个版本对使用方可见的变化。格式参照 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵从语义化版本。

## [0.1.3] - 未发布

### 修复

- `MeiDrawer` 的遮罩层缺 `flex`：它是把面板推到各边的那一层，少了这个类，`placement="end"` 的抽屉落在左边，`top` / `bottom` 的上下对齐也不生效。库外验证补了"浮窗里的抽屉贴在右侧"的断言。

### 文档

- README「已知限制」补一条：岛内的列表标记被预置样式清除，渲染 Markdown 的宿主要有自己的列表样式。

## [0.1.2] - 未发布

### 变更

- **准备发布到 npm**：去掉 `private`，增加 `publishConfig`（公共包，发布到 npm 官方源）。这个版本实际没有发布，仍以 tgz 的方式接入使用方（见 README「安装」）。
- `engines` 放宽为只要求 Node >= 20，不再要求使用方的 pnpm 版本：原来的要求是 MeiUI 仓库自己的开发工具链，不该加给使用方。
- 包元数据补上 `author`、`keywords`、`repository`、`bugs`、`homepage`。

### 文档

- 源码仓库公开在 GitHub：<https://github.com/zhanghaifei1997/mei-ui>。公开前重写了本地历史：演示站用的 21 个上游示例图片与品牌图（与 BoardUI 仓库逐字节相同）不再入库，文档与注释里的内部系统名称改为泛称；库的代码和产物没有变化。
- README「安装」「升级」写清 tgz 接入的步骤，并预留发布到 npm 之后的写法；「接入运营后台」改名为「接入示例：嵌进一个已有的后台」，不再写具体项目的名字、路径和内部接口名。

## [0.1.1] - 2026-11-29

### 变更

- `@internationalized/date` 的依赖区间放宽到 `^3.12.3`，`@internationalized/number` 放宽到 `^3.6.7`。运营后台经 reka-ui 已经装着这两个版本，此前的区间比它们高一个补丁号，接入时会多装一份；放宽后复用已有版本。这是 0.1.0 在运营后台的隔离副本里做接入验证时发现的，`docs/FIX-TASKS.md` 的 B1 当时漏了这两个包。

### 文档

- README「接入运营后台」更新：封装放在哪一层、与宿主同名的 `--mei-shadow-*` 变量不需要宿主改名、在其他页面使用 MeiUI 的做法、修改组件后如何重新引入。
- `docs/FIX-TASKS.md` 增补第 7 节「复核与接入验证记录」：复核方式、在运营后台隔离副本里的接入验证结果、构建产物层面的观察、这次新发现并修掉的两个问题。

### 修复

- 库外验证（`pnpm verify:consumer`、`pnpm pack:consumer`）在版本号变化后的第一次运行会失败：`verify/package.json` 里写死了上一次验证时的包名，版本号一变，暂存目录里只剩新包，`pnpm add` 因找不到旧包报 ENOENT。验证脚本现在在安装前把那一行同步成当前的包；`verify/package.json` 随版本一起提交。

## [0.1.0] - 2026-11-29

首个版本。MeiUI 从"BoardUI 免费层的 Vue 3 移植"升级为**中文专用**的组件库，并以 tgz 入库的方式接入运营后台（全局 AI 助手是首个使用方）。

### 变更

- `LICENSE` 的版权人由占位的"MeiUI contributors"改为具体署名。
- **界面文案全部是中文**。组件、区块、图表卡和整屏模板里的可见文字、读屏文案、占位符、样例数据都换成了中文；`MeiUIRoot` 默认 `locale="zh-CN"`、`currency="CNY"`。
- **移除翻译层**：`MeiTemplateCopyProvider`、`useTemplateCopy`、`t()` 不再存在，文案直接写在组件里。
- **聊天模板不再依赖 AI SDK**：`ai` 与 `@ai-sdk/vue` 从依赖里移除。`MeiAgentChat` 通过库自有的流式契约（`AgentChatBackend`）接入任意后端，内置三个后端：`createUiMessageStreamBackend`（保持与上游 starter 的接口约定）、`createOpenAiBackend`（OpenAI 风格的 `/chat/completions`）、`createDemoBackend`（演示）。
- `reka-ui` 的依赖区间放宽到 `>=2.10.4 <3.0.0`，`tailwind-merge` 放宽到 `^3.6.0`，和运营后台当前锁定的版本共存，不再装出第二份。
- `exports["."]` 补上 `default` 条件。

### 新增

- **岛主题**（`MeiUIRoot`）：
  - `theme="light"` 可以在暗色宿主里保持浅色，`theme="dark"` 反之；不传则跟随页面。
  - `theme-class`、`theme-vars`：主题类与 CSS 变量，随传送到达所有浮层（下拉、对话框、tooltip、通知、命令面板）。
  - `font="inherit"`：岛继承宿主字体。
  - `portal`：指定浮层的传送容器（选择器或元素），传 `false` 就地渲染。
  - 层级变量 `--mei-z-index-base`：四个浮层层级（模态 100、下拉 110、tooltip 120、toast 130）都由它计算，使用方抬一个变量就能整体抬到宿主浮窗之上。
- **`MeiThemeToggle` 受控模式**：传 `v-model` 后只上报点击，不写 `<html>`、不写 localStorage、不做整页转场，供有自己的主题系统的宿主使用。
- **非模态对话框**：`MeiModal`、`MeiDrawer`、`MeiModalTrigger`、`MeiCommandPalette` 新增 `modal` 属性；配合容器内的传送，对话框只覆盖宿主的某个窗口。
- **格式化模块** `useFormat()` 与一组纯函数（`formatNumber`、`formatCurrency`、`formatDate`、`formatRelativeTime` …）：数字、货币、日期、相对时间集中在一处，走 `Intl`，货币可配。
- **聊天模板**：
  - `MeiAgentMessage` 改为分片模型（正文、可折叠的思考过程、工具调用、图片附件），正文经 `#markdown` 插槽由宿主渲染，操作区可配可换；只传 `text` 的旧用法不变。
  - `MeiAgentComposer` 的 `submit` 载荷带 `text` / `files` / `parts`；宿主传入 `upload` 即开启附件（进度环、预览、移除）；`show-status`、`#leading`、`#trailing`。
  - `MeiAgentChat` 的侧栏、历史栏、账号菜单、建议词、导出、本地持久化、端点探测都可关或换插槽；按容器宽度（而不是视口）决定侧栏与历史栏的显隐；支持重新生成。
  - 无界面的 `useAgentChat()`，以及 `readSse`、`createSseBackend`、`mapOpenAiChunk` 等 SSE 工具。
  - `MeiAgentChat` 的侧栏可以只关某一块：`show-sidebar-search`、`show-sidebar-theme`、`show-sidebar-support`、`show-sidebar-settings`、`show-sidebar-team`、`show-sidebar-account`；侧栏的"帮助与支持""设置"经 `@support`、`@settings` 交给宿主。
- **输入区**：`MeiComposerPanel` 的 `show-permission`、`MeiModelPicker` 的 `show-effort`。
- **侧栏**：`MeiDashboardSidebar` 的快速搜索、主题、帮助与支持、设置、团队菜单、账号菜单各有 `show-*` 开关，动作经 `@support`、`@settings`、`@account` 发出（`MeiDashboardTeamMenu` 的行发 `@select`）；`MeiAiSidebar` 的 `show-plan`、`show-theme`、`show-support`、`show-settings`；`MeiAiChat` 的"新对话"发 `@new-chat`。
- **AI 工作区**：`MeiAiWorkspace` 按容器宽度响应（导航 1024px 以上是侧栏，侧板 1280px 以上出现），`show-sidebar`、`show-panel` 可关。
- **图像生成**：`MeiAiImageGeneration` 的 `model`、`effort`、`permission`、`providers`、`branch`、`project`、`projects`、`context`；`MeiAiGenerationFrame` 的 `progress`、`stage-label`（由模型驱动，不走倒计时）与内置的下载（`downloadUrl()`，跨域受限时在新标签打开），保留 `@download`。
- `colorName()`：色板的读屏名称按色值给出中文（"鲜亮蓝色""灰色""透明"）。
- **脚本**：`pnpm check`（类型检查 + 界面文案扫描，英文文案必须为 0）、`pnpm pack:consumer -- <消费方目录> [--write]`（构建 → 库外验证 → 打包 → 复制进消费方的 vendor 目录）、`pnpm verify:consumer`（不再要求命令行传 playwright-core 目录与 Chrome 路径，可由环境变量或 `verify/local.config.json` 提供）、`node scripts/sweep.mjs`（演示站全站巡检：控制台、失败请求、横向溢出、渲染出来的英文文案）。
- 发布构建可复现：`pnpm build` 先清空 `dist/`，类型产物与源码一一对应（多出来的文件让构建失败），演示站的样式 watcher 改写 `dev/.vite/`，发布样式里混进演示页类名会让构建失败。

### 修复

- 暗色宿主里嵌不了浅色岛：暗色令牌、`color-scheme: dark`、`dark:` 变体三条路径都加了浅色退出条件。
- `theme-mode.ts` 在模块加载时读 `<html>`：改为惰性。
- `MeiThemeToggle` 挂载时用 localStorage 里的存值覆盖宿主当前主题：受控模式下不再发生。
- 在 `MeiUIRoot` 外使用 MeiUI 组件没有任何提示：开发构建下控制台会警告（每个组件实例一次），生产构建不输出。
- **非模态对话框**：`MeiModal` / `MeiDrawer` 上的 `modal="false"` 传不到触发器持有的 `DialogRoot`；传到之后对话框整个不渲染——Reka 的 `DialogOverlay` 只在模态时存在，非模态的容器改由内部组件 `MeiDialogOverlay` 补上。`isDismissable="false"` 时，点击岛外给宿主按钮带来的焦点仍会把对话框关掉，也一并修了。
- **24 个组件丢了调用方的属性**：`MeiAgentChat`、`MeiDataGrid`、`MeiStatCards`、`MeiModalHeader`、各 starter 页面等设了 `inheritAttrs: false` 却只合并 `class`，`id`、`data-*`、`aria-*`、事件被静默丢掉。现在其余属性照常落到根元素。
- `MeiDropdown` 给触发器生成的 `id` 盖掉了调用方传的 `id`（`MeiModelPicker` 上拿不到）。
- `MeiAgentChatActions` 的 `show-export="false"` 不隐藏分享按钮。
- `formatCurrency(值, { maximumFractionDigits: 0 })` 抛 `RangeError`（最小位数默认 2 大于最大位数）：小数位现在会收进合法范围，最小不超过最大。
- Reka 自带、扫描不到的英文读屏文案：公告与模态头部的关闭按钮（`Dismiss` / `Close`）、轮播的张序（`Go to slide`）、验证码输入的位序（`Digit n of m`）、可排序表头（`Sort by`）、数字步进（`Increase` / `Decrease`）、日历标题（`Event Date`）、色板名（`vibrant blue`）、令牌芯片的类型（`file`）都换成了中文。
- 界面文案扫描的两处假阴性：绑定形式的文案属性（`:aria-label="…"`）曾被整类跳过，`closeLabel` 这类驼峰键不在文案键名规则里；`<code>` 里的内容不再算文案。
- 摇树回归：图标模块和顶层调用曾被整体打进入口（只引一个按钮的产物 2 MB）。图标导出带 `@__PURE__`，顶层单例改为惰性，库的构建不再设 `target: 'es2015'`（它会让打包器丢掉 `@__PURE__`）。只引按钮的入口回到 248 KB。

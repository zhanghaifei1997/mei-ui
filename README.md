# MeiUI

源码与问题反馈：<https://github.com/zhanghaifei1997/mei-ui>。

**中文专用**的 Vue 3 组件库，面向仪表盘与智能体界面，附带一个演示站（108 页，带代码视图与设备宽度切换）、一批整屏模板和一套流式聊天模板。界面文案只有中文，没有英文，也没有翻译层。

内容分两类：

- **移植件**：[BoardUI](https://www.boardui.com) 免费层（MIT）的 Vue 3 移植，类名照抄上游，行为对齐 React Aria 的语义。
- **原创件**：对标 BoardUI Pro 的组件、图表卡与模板。MeiUI **没有** Pro 许可，所以 Pro 的源码一行没读、一行没搬；这些是照着公开文档的用法和原站渲染出来的样子自己写的（[docs/PORTING.md §17](docs/PORTING.md)）。

- **Vue 3.5 + TypeScript**，样式在构建期用 Tailwind v4 编译成一份普通 CSS，使用方**不需要安装 Tailwind**。
- **样式隔离**：所有规则限定在 `.mei-ui` 岛内，自定义属性带 `--mei-` 前缀，可以放进任何已有项目而不改坏宿主样式，也不被宿主的全局样式改坏。
- **能嵌进别人的窗口里**：岛可以强制浅色或深色、继承宿主字体、把浮层整体抬到宿主浮窗之上、指定浮层传送到哪里、把对话框做成非模态的。

## 内容

| 层 | 数量 | 说明 |
| --- | --- | --- |
| Foundations | 2 个组件 + 格式化 | 方向（RTL）、滚动渐隐；`useFormat()` 把数字、货币、日期、相对时间的格式化集中在一处 |
| Base | 44 个家族 / 128 个组件 | 按钮、表单、浮层、列表、日期时间、反馈、导航……（移植） |
| Blocks | 21 个家族 / 60 个组件 | 移植：AgentThinking、ComposerLoader、StatCards、AuthCard、NotificationCenter、SettingsModal、DashboardSidebar、DataGrid、DataTable、ThemeToggle。原创：AgentProgress、TaskList、WebSearch、AgentLimitsCard、Questionnaire、composer 一族（ComposerPanel / Composer / GlassComposer / ChatComposer / 状态条 / 模型 / 权限 / 附件）、AgentAvatar、AgentCreator、Calendar、RecordsTable |
| Charts | 19 张图表卡 | 移植：Orders / Revenue。原创：line、area、combo、earnings、steps、activity-rings、radial、sleep-score、stage-bars、funnel、bar-list、heatmap、contributions、most-active-days、radar、scatter、sankey，共用一个卡片外壳 |
| Templates | 11 个整屏模板 | 移植：Chat Starter（聊天）。原创：Home / Finance / Marketing / Medical / Project Board / HR 六个后台整屏，AI Chat、AI Image Generation、Multi-agent Chat、AI Profile 四个 AI 整屏 |
| Starter | 外壳 + 4 个页面 | 移植：Chat Starter 的其余部分——`MeiStarterAppShell`（页面骨架）、`MeiNotificationBell`、`MeiStarterCatalog`（组件目录），以及登录 / 注册 / 仪表盘 / 组件目录四个页面模板 |
| Medical | 3 块零件 | 移植：`MeiPatientInfoCard`、`MeiImportantAlertsCard`、`MeiWeekRangePill`；医疗整屏用的就是这三块 |

### 演示站

`pnpm dev` 起在 http://127.0.0.1:5180 ，共 108 页：

- **预览 / 代码 / 并排**：代码视图把演示页的源码按小节切开（标题、行号、单段复制）；整屏模板没有小节，给整页源码。"复制页面"复制整个演示页。
- **桌面 / 平板 / 手机**：平板（768）和手机（390）用同源的 iframe 承载（`#/embed/<slug>`），所以演示里的响应式断点和 `100vh` 布局是真的按那个视口生效，而不是把容器挤窄。
- **Foundations 两页是活的**："颜色"页的令牌表在构建演示站时从 `src/styles/theme.css` 解析出来（浅色 / 深色各一列），口音预览可以换 8 种预设或自定义色，并复制 11 个变量的覆盖 CSS；"字体排版"页列出 13 个系列 × 4 种字重。
- **Starter Components 页**就是移植来的组件目录：101 个条目，按层分组，"全部 / 移植 / 原创"筛选。
- 左侧可以切深色与 RTL；每页右上角有"对照原站"。
- **示例图片不在仓库里**：注册页轮播图、头像、插件图标和套餐插画来自上游 BoardUI 仓库的 `public/`，只用于本地学习与对照，不入库、不随包分发（见 `.gitignore`）。克隆后想看完整的演示效果，从上游仓库把同名文件复制到 `dev/public/` 下即可；缺图不影响组件功能。

### 怎么用

`Mei` 前缀、具名导入、数据归宿主（块与模板只读，改动用 `v-model` / 事件交回来）。

```vue
<script setup lang="ts">
import { MeiButton, MeiLineChartCard, MeiRecordsTable, toast, type RecordsTableColumn } from '@mei/ui';
import { ref } from 'vue';

type Customer = { id: string; name: string; plan: string; spent: number };
const range = ref('month');
const customers = ref<Customer[]>([{ id: 'c1', name: '远航物流', plan: '规模版', spent: 12840 }]);
const columns: RecordsTableColumn<Customer>[] = [
  { key: 'name', header: '客户', width: 'w-[240px]' },
  { key: 'plan', header: '套餐' },
  { key: 'spent', header: '消费金额', align: 'end', value: (row) => `¥${row.spent}` },
];
const filters = [{ key: 'plan', label: '全部套餐', options: [{ value: 'Growth', label: '成长版' }] }];
</script>

<template>
  <MeiUIRoot>
    <MeiLineChartCard title="收入趋势" v-model:range="range" :format="(n) => `¥${n}`" />
    <MeiRecordsTable :rows="customers" :columns="columns" :filters="filters" :get-row-id="(row) => row.id" item-label="客户" :search-keys="['name']" selectable
      @row-click="(row) => toast(`打开 ${row.name}`)">
      <template #actions="{ row }"><MeiButton size="xs" variant="secondary" @click="toast(`编辑 ${row.name}`)">编辑</MeiButton></template>
    </MeiRecordsTable>
  </MeiUIRoot>
</template>
```

整屏模板（`MeiHomeDashboard`、`MeiProjectBoard`、`MeiAiChat`…）是同样的用法：每一块数据都是可选的 prop，不传就用模板自带的演示数据；每一个动作都是事件。

每个演示页的标题带"原创实现"字样，和移植件区分开。原站哪些地方看不出来、由 MeiUI 自己定的，列在 [docs/PORTING.md §17.4](docs/PORTING.md)。

## 安装

包名是 `@mei/ui`。目前以 tgz 的方式接入：在 MeiUI 仓库里执行 `pnpm pack:consumer -- <使用方目录> --write`，它会把 tgz 复制进使用方的 `vendor/` 并改写使用方的依赖声明（`"@mei/ui": "file:./vendor/mei-ui-<版本>.tgz"`），再在使用方里 `pnpm install`。tgz 提交进使用方的仓库，所以干净克隆 + `pnpm install --frozen-lockfile` 不依赖任何本机路径，流水线的容器里也装得上。

发布到 npm 之后，安装会变成一行 `pnpm add @mei/ui`；届时更新这一节。

```ts
// main.ts —— 只需要一份样式表
import { createApp } from 'vue';
import '@mei/ui/styles.css';
import App from './App.vue';

createApp(App).mount('#app');
```

依赖（Reka UI、Floating UI、TanStack Table、VueUse）随包安装；`vue` 是 peerDependency，由使用方提供。聊天模板不依赖任何模型 SDK。

类型检查请用 TypeScript 6.x：`vue-tsc@3.3` 还不支持 7.x 的原生编译器。`tsconfig` 里的 `skipLibCheck` 保持 Vue 脚手架默认的 `true`。

发布到 npm 之后，离线、内网，或者要把某个构建锁死在仓库里时，仍然可以用 tgz（做法见「安装」）。

### 升级

```bash
# 在 MeiUI 仓库里
#   1. 改 package.json 的 version，在 CHANGELOG.md 里记一笔
#   2. 一条命令：构建 → 库外验证 → 打包 → 复制进使用方的 vendor/（清掉旧版本）
#      它会把 verify/package.json 里的包名同步成新版本，这个文件要随版本一起提交
pnpm pack:consumer -- <使用方目录> --write
#   3. 在使用方里 pnpm install，把 package.json 和 lockfile 放在同一个提交里
```

`--skip-verify` 跳过库外验证（只构建、打包、复制），交付前应当完整跑一次。

发布到 npm 之后（`publishConfig` 已指向 npm 官方源、公共包）：发布前完整跑一遍 `pnpm verify:consumer`，提交后执行 `npm publish`（账号开了两步验证的话按提示完成验证），再打标签（`v<版本>`），使用方照常升级依赖。国内镜像同步新版本有延迟，刚发布完在镜像源上装不到属于正常现象。

## 接入

```vue
<script setup lang="ts">
import { MeiUIRoot, MeiButton, MeiInput, RiMailLine } from '@mei/ui';
import { ref } from 'vue';

const email = ref('');
</script>

<template>
  <!-- MeiUIRoot 渲染一个带 .mei-ui 类的元素：里面是 MeiUI 的地盘，外面不受影响 -->
  <MeiUIRoot style="max-width: 480px">
    <MeiInput v-model="email" label="邮箱" :leading-icon="RiMailLine" placeholder="you@company.com" />
    <MeiButton @click="alert(email)">保存</MeiButton>
  </MeiUIRoot>
</template>
```

- 组件一律 `Mei` 前缀，从 `'@mei/ui'` 具名导入；没有全局注册插件。
- 图标是普通组件：`import { RiMailLine } from '@mei/ui'`，以组件引用传给 `icon` / `leading-icon` 这类 prop。
- 在 `MeiUIRoot` 外直接用 MeiUI 组件，组件没有任何样式（规则都限定在 `.mei-ui` 里）：开发构建下控制台会警告，生产构建不输出。

`MeiUIRoot` 的 props：

| prop | 取值 | 说明 |
| --- | --- | --- |
| `theme` | `'light'` / `'dark'` / `'auto'` / 不传 | 强制浅色或深色，暗色页面里的岛可以保持浅色，反之亦然；`auto` 跟随操作系统；**不传则跟随页面**——祖先带 `.dark` 或 `data-mei-theme="dark"` 时为暗色 |
| `theme-class` | 字符串 | 加在岛上的一组类名（宿主自己的主题），随传送到达所有浮层 |
| `theme-vars` | `{ '--mei-…': '…' }` | 以行内样式落在岛上的 CSS 变量，随传送到达所有浮层；行内，所以不受样式加载顺序影响 |
| `font` | `'mei'`（默认）/ `'inherit'` | `inherit` 时岛和它的浮层都用宿主字体 |
| `portal` | 选择器 / 元素 / `false` / 不传 | 浮层传送到哪里：不传是 `<body>`；传容器就渲染在容器里、遮罩只盖容器；`false` 就地渲染 |
| `locale` | BCP 47，默认 `zh-CN` | 岛内所有 `Intl` 格式化用的区域，也是内容的 `lang`；阿拉伯语 / 希伯来语会自动切 RTL |
| `currency` | ISO 4217，默认 `CNY` | `formatCurrency` 用的货币 |
| `as` | 标签名，默认 `div` | 根元素 |

### 主题

**宿主没有主题系统**：用 `MeiThemeToggle`（或 `applyTheme('dark')` / `useThemeMode()`，键 `mei-ui:theme`）。它把 `.dark` 写在 `<html>` 上、记在 localStorage，切换时从点击处做圆形展开。

**宿主有自己的主题系统**（已有的后台多半是）：不要让 `MeiThemeToggle` 去改 `<html>`，两套偏好会打架。把宿主的状态传给岛，开关用受控写法：

```vue
<MeiUIRoot :theme="isDark ? 'dark' : 'light'">
  <MeiThemeToggle v-model="isDark ? 'dark' : 'light'" @change="(mode) => hostTheme.set(mode)" />
</MeiUIRoot>
```

受控的开关只显示传入的模式、只上报 `update:modelValue` 和 `change`：不写 `<html>`、不写 localStorage、不做整页转场，挂载时也不会拿存过的值去覆盖宿主。

**AI 助手这类纯浅色的窗口**：`<MeiUIRoot theme="light">`。宿主切到暗色时（`<html class="dark">`），岛和从岛里打开的下拉、对话框、tooltip、通知都保持浅色。

### 主题定制

在 `MeiUIRoot` 上写 `theme-vars`（或 `theme-class` 配合宿主自己的样式表）。可覆盖的旋钮：

| 旋钮 | 说明 |
| --- | --- |
| `--mei-color-accent-50` … `--mei-color-accent-950` | 强调色的 11 档色阶（浅色深色共用，默认是蓝色阶）。主按钮、选中态、焦点环、复选框、开关、滑块、日期区间都跟着变 |
| `--mei-radius-xs` … `--mei-radius-3xl`、`--mei-radius-2lg`、`--mei-radius-notification-card` | 圆角 |
| `--mei-shadow-xs` … `--mei-shadow-xl`、`--mei-shadow-card`、`--mei-shadow-dropdown`、`--mei-shadow-sidebar` | 阴影 |
| `--mei-font-inter`、`--mei-font-mono-source` | 字体链的钩子（库不随包发布字体） |
| `--mei-template-preview-height` | `contained` 模板的高度，默认 760px |
| `--mei-z-index-base` | 浮层层级的基准，见下 |

```vue
<MeiUIRoot :theme-vars="{ '--mei-color-accent-500': '#3F54E2', '--mei-z-index-base': '2000' }">
```

（口音色阶要 11 档一起换才自然：演示站的"颜色"页可以选预设并复制这 11 个变量。）

### 浮层的层级与传送

MeiUI 的浮层分四层，都由一个变量算出来：对话框、抽屉、命令面板、通知栈是 `--mei-z-index-base`（默认 100）；下拉、气泡、右键菜单、日期选择是 +10；tooltip 是 +20；toast 是 +30。宿主自己的浮窗层级更高时，把基准抬过去：

```vue
<MeiUIRoot :theme-vars="{ '--mei-z-index-base': '2000' }">
```

变量落在岛根上，传送出去的浮层各自带着它，所以从岛里打开的每一个浮层都在宿主的浮窗之上。

传送到哪里由 `portal` 决定。宿主的窗口裁切了溢出（`overflow: hidden`）时，浮层传送到 `<body>` 会脱离窗口的层叠上下文，就地渲染又会被裁切——两种极端各有用处：

- 默认（`<body>`）：浮层盖住整页，对话框是整页级模态。
- `portal="#window"`：浮层渲染在窗口的 DOM 里，遮罩只盖住窗口，按窗口的宽度翻转、避让。
- `:portal="false"`：就地渲染，岛根会成为浮层的定位基准（`MeiUIRoot` 自己加上 `relative`）。

### 模态与非模态

`MeiModal`、`MeiDrawer`、`MeiModalTrigger`、`MeiCommandPalette` 都接受 `modal`（默认 `true`）。模态打开期间页面其余部分不可点、对读屏隐藏、焦点被圈住——这是整页对话框的行为。对话框属于宿主的某个窗口时用非模态：

```vue
<MeiUIRoot theme="light" :portal="false">
  <MeiModalTrigger :modal="false">
    <MeiButton>浮窗里的对话框</MeiButton>
    <MeiModal>…</MeiModal>
  </MeiModalTrigger>
</MeiUIRoot>
```

`modal="false"` 打开期间，岛外的宿主元素照常可点、不带 `aria-hidden`、焦点不被圈住；配合容器内的传送，遮罩只盖住那个容器。Esc 仍然只关最上面的一层：对话框里再打开下拉，第一下 Esc 关下拉，第二下关对话框。

`modal` 写在 `MeiModalTrigger` 或 `MeiModal` / `MeiDrawer` 上都行，两处都写以内容上的为准。`is-dismissable="false"`（默认 `true`）让对话框既不因点击外面关闭，也不因焦点移到外面关闭，只能用 `close()` 或"关闭"按钮关；`is-keyboard-dismiss-disabled` 再把 Esc 也关掉。

### 格式化

界面上出现的数字、金额、日期、相对时间都走 `useFormat()`，从岛读取 `locale` 和 `currency`：

```ts
import { useFormat } from '@mei/ui';

const format = useFormat();
format.currency(1234.5);              // ¥1,234.50
format.number(1234567);               // 1,234,567
format.number(1234567, { notation: 'compact' }); // 123.5万
format.percent(8.6);                  // 8.6%
format.date(new Date(2026, 10, 29));  // 2026年11月29日（'datetime' | 'time' | 'month' | 'month-day' | 'short' | 'auto'）
format.month(11);                     // 11月
format.relativeTime(Date.now() - 180_000); // 3分钟前
format.bytes(12345);                  // 12 KB
```

`setup` 之外用同样导出的纯函数：`formatCurrency`、`formatNumber`、`formatPercentage`、`formatDate`、`formatMonth`、`formatRelativeTime`、`formatBytes`、`formatClock`。

### 受控写法

浮层类组件同时接受 `isOpen` / `@update:isOpen` 和 `open` / `v-model:open`，选择类组件接受 `isSelected` / `@change` 和 `v-model`。不传就是非受控（`default-open`、`default-selected` 决定初值），插槽给的 `close()` 在非受控时同样有效。

### 泛型组件

`MeiDataGrid` 的行类型由 `data` 推断，列的 `key`、`getRowId`、`@data-change` 的载荷都跟着有类型：

```vue
<script setup lang="ts">
import { MeiDataGrid, type DataGridColumn } from '@mei/ui';
import { ref } from 'vue';

type Account = { id: string; name: string; seats: number };
const rows = ref<Account[]>([{ id: 'a1', name: '恒远科技', seats: 120 }]);
const columns: DataGridColumn<Account>[] = [
  { key: 'name', header: '名称', editable: true },
  { key: 'seats', header: '席位', type: 'number', summary: 'sum' },
];
const rowId = (row: Account) => row.id;
</script>

<template>
  <MeiUIRoot>
    <MeiDataGrid aria-label="客户账户" :data="rows" :columns="columns" :get-row-id="rowId" :height="240"
      @data-change="(next) => (rows = next)" />
  </MeiUIRoot>
</template>
```

只有监听了 `@data-change`（或 `v-model:data`）的表格才可编辑；没监听就是只读表格。

### 几处接线

- **表单字段的 `name`**：`MeiInput` / `MeiTextarea` / `MeiSearchField` 把 `name` 落在输入框上，非受控表单提交时 `FormData` 里就有它。`MeiCombobox`、`MeiTimeField`、`MeiSelect` 的 `name` 渲染一个带值的隐藏输入。
- **让多智能体聊天自己跑一轮**：给 `MeiMultiAgentChat` 传 `respond`，发出后它会话里的智能体依次思考、作答，Stop 中止传给 `respond` 的 `signal`；不传则组件不替你跑，只发出 `send` / `stop`。
- **模型选择器的快速搜索**：⌘K / Ctrl K 让标题变成输入框，一次过滤所有供应商的名单。
- **头像的折法与目光**：`<MeiAgentAvatar :config="{ ...FOLD_CONFIG, foldShape: 'slender', foldDepth: 15, lookAt: 'wander' }" :size="162" />`。
- **Starter 页面**：`MeiStarterDashboardPage`、`MeiStarterComponentsPage`、`MeiStarterLoginPage`、`MeiStarterSignupPage` 各是一个完整页面；预览窗口里用 `contained`。

## 流式聊天模板

```vue
<MeiUIRoot>
  <!-- 演示模式：不需要后端，回答是写好的脚本，思考过程、工具调用、流式、停止、历史都和真的一样 -->
  <MeiAgentChat mode="demo" contained />
  <!-- 默认：先 GET /api/chat 探测，再 POST 取 UI message stream（上游 starter 的接口约定） -->
  <MeiAgentChat endpoint="/api/chat" @logout="signOut" />
  <!-- 自定义后端 -->
  <MeiAgentChat :backend="createOpenAiBackend({ url: '/api/chat', model: '…' })" :persist="false" />
</MeiUIRoot>
```

MeiUI **不依赖任何模型 SDK**。后端就是一个异步可迭代对象：

```ts
import type { AgentChatBackend } from '@mei/ui';

const backend: AgentChatBackend = {
  // messages：到目前为主的对话，最后一条是要回答的消息；yield 的每个分片会实时出现在界面上
  async *send(messages, { signal }) {
    for await (const frame of readSse(await fetch(url, { method: 'POST', body, signal }))) {
      // 把自定义的 SSE 帧映射成分片：正文增量、思考增量、工具调用、工具结果、完成、错误
      yield { type: 'text-delta', delta: frame.data };
    }
  },
};
```

分片的类型见 `AgentStreamChunk`：`text-delta`、`reasoning-delta` / `reasoning-end`、`tool-call` / `tool-result`、`file`、`finish`、`error`。

随包提供三个后端和一组工具：

| 导出 | 用途 |
| --- | --- |
| `createUiMessageStreamBackend({ api, headers, credentials, fetch })` | AI SDK 的 UI message stream（SSE）。请求体 `{ id, messageId, trigger, messages, … }`，和 `readUIMessages` / `convertToModelMessages` 期望的一致，为上游 React starter 写的服务端可以原样用 |
| `createOpenAiBackend({ url, model, headers, credentials, fetch, extraBody, reasoningFields, mapFrame })` | OpenAI 兼容的 `/chat/completions` 流：`delta.content`、`delta.reasoning_content`（字段名可配）、`delta.tool_calls`、`finish_reason`。`mapFrame` 先看到每一帧，网关自己加的帧在这里映射 |
| `createSseBackend({ url, map, body, headers, credentials, fetch })` | 任意 SSE：`map(frame, { signal, state })` 把一帧变成分片，`state` 是这一轮请求里可以累积的对象 |
| `readSse(response)` | 把 `text/event-stream` 响应读成一个个 `{ event, data, id }` |
| `createDemoBackend()` | 脚本回答 |
| `useAgentChat({ backend })` | 无界面的对话状态：`messages` / `status` / `error` / `sendMessage` / `stop`，只要零件、不要整屏时用 |

**把 OpenAI 风格的 SSE 映射成分片**（"OpenAI 风格 chunk + 自定义事件帧"这类接口）：

```ts
import { createSseBackend, mapOpenAiChunk } from '@mei/ui';

const backend = createSseBackend({
  url: '/chat/stream',
  headers: () => ({ Authorization: `Bearer ${token}` }), // 对象或函数都行；函数每次请求时求值
  body: (messages) => ({ messages: messages.map(toFrame), stream: true }),
  // 一帧变成分片；state 是这一轮请求里可以累积的对象（拼工具调用的参数片段就用它）
  map: (frame, { signal, state }) => {
    if (frame.event === 'message') return mapOpenAiChunk(frame, { signal, state, reasoningFields: ['reasoning_content'] });
    if (frame.event === 'tool') {
      const call = JSON.parse(frame.data); // { id, name, args } 或 { id, result }
      return call.result !== undefined
        ? { type: 'tool-result', id: call.id, output: call.result }
        : { type: 'tool-call', id: call.id, toolName: call.name, input: call.args };
    }
    if (frame.event === 'done') return { type: 'finish' };
    if (frame.event === 'error') return { type: 'error', error: frame.data };
  },
});
```

`AgentChatBackend.headers` 这类选项对三个内置后端通用：`headers`（对象或函数）、`credentials`（跨域带 cookie 用 `include`）、`fetch`（换成宿主自己的，比如带鉴权拦截器的那个）。

### 消息

一条消息由若干分片组成：正文、思考过程、工具调用、文件。`MeiAgentMessage` 按顺序画出它们——思考过程流式结束后自动折叠，工具卡显示运行中 / 已完成 / 失败并能展开输入输出，正文有流式光标。

```vue
<MeiAgentMessage :role="message.role" :parts="message.parts" :streaming="busy" :actions="['copy', 'read', 'retry']" :tool-labels="{ search_docs: '搜索文档' }">
  <!-- 正文经插槽渲染：MeiUI 不带 Markdown 库，也不强制任何一个 -->
  <template #markdown="{ text, streaming }"><MarkdownIt :source="text" /></template>
  <!-- 工具卡、操作区也都可以换 -->
  <template #tool="{ part }">…</template>
  <template #actions="{ text, copy }">…</template>
</MeiAgentMessage>
```

只传 `text` 的旧用法不变。和 [markdown-it](https://github.com/markdown-it/markdown-it) 搭配：

```vue
<script setup lang="ts">
import MarkdownIt from 'markdown-it';
const md = new MarkdownIt({ html: false, linkify: false });
</script>

<template>
  <MeiAgentMessage :parts="parts">
    <template #markdown="{ text }">
      <div class="markdown-body" v-html="md.render(text)" />
    </template>
  </MeiAgentMessage>
</template>
```

### 输入区

`MeiAgentComposer` 提交的是一个载荷：`{ text, files, parts }`——纯文本、已上传的文件、两者拼成的分片（直接交给 `useAgentChat().sendMessage`）。纯文本的宿主取 `text` 就够了；`composerToText(parts)` / `composerFromText(text)` 在两种表示之间转换。

```vue
<MeiAgentComposer
  v-model="draft" :busy="busy" :model="model" provider="演示路由"
  :upload="{ upload: async (file, { onProgress }) => { const body = await putFile(file, onProgress); return { url: body.url, mediaType: file.type, name: file.name }; }, accept: 'image/*' }"
  :show-status="true"
  @submit="sendMessage($event.parts)" @stop="stop"
>
  <template #trailing><MeiIconButton :icon="RiMicLine" aria-label="语音输入" @click="…" /></template>
</MeiAgentComposer>
```

传入 `upload` 才出现附件按钮；进度环、预览、移除由组件负责，宿主只提供传输。`show-status` 关掉状态行；`#leading`、`#trailing` 放进自己的控件。

### 外壳

`MeiAgentChat` 的每一部分都能关或换：

| prop / 插槽 | 说明 |
| --- | --- |
| `show-sidebar`、`show-history`、`show-account-menu`、`show-suggestions`、`show-export`、`show-usage` | 关掉对应的部分 |
| `show-sidebar-search`、`show-sidebar-theme`、`show-sidebar-support`、`show-sidebar-settings`、`show-sidebar-team`、`show-sidebar-account` | 只关侧栏里的某一块（快速搜索、主题、帮助与支持、设置、团队菜单、账号菜单） |
| `persist` | 是否把对话存进 localStorage（`mei-ui:agent-chat-threads`，最多 30 条）。会话存在后端时关掉 |
| `probe` | 挂载时是否 GET 端点探测运行时 |
| `backend` / `endpoint` + `headers` + `credentials` + `fetch` | 自定义后端，或内置后端的请求参数 |
| `suggestions`、`nav-items`、`user` | 建议词、侧栏导航、账号 |
| `#sidebar`、`#history`、`#message`、`#empty`、`#composer-leading`、`#composer-trailing`、`#markdown`、`#tool`、`#message-actions` | 换掉对应部分的渲染 |
| `@logout`、`@error`、`@upgrade`、`@invite`、`@settings`、`@support` | 账号菜单里的"升级 / 邀请成员 / 设置"没有自己的行为，**宿主监听了才渲染**；侧栏的"帮助与支持"发 `support`，"设置"发 `settings`——宿主不监听 `settings` 时打开库自带的设置弹窗 |

全部关掉后只剩对话列和输入区：不读写 localStorage，不发探测请求。布局按**容器宽度**而不是视口断点响应：侧栏在 1024px 以上出现，历史栏在 1280px 以上出现，放进宿主的窗口里也是这样。

### AI 工作区与图像生成

`MeiAiWorkspace` 是另一套外壳（导航、会话、侧板），同样按容器宽度响应：导航在外壳 1024px 宽以上是侧栏，以下是抽屉；侧板 1280px 以上出现。`show-sidebar`、`show-panel` 可关，不传 `#sidebar` 插槽时也不留侧栏位。`MeiAiChat` 的"新对话"发 `newChat`；`MeiAiSidebar` 的 `show-plan`、`show-theme`、`show-support`、`show-settings` 可关，"帮助与支持""设置"经 `@action` 发出（`id` 为 `support` / `settings`）。

`MeiAiImageGeneration` 的输入区不再写死：`v-model:model`、`v-model:effort`、`v-model:permission`、`v-model:project`，以及 `providers`、`branch`、`projects`、`context`。`MeiAiGenerationFrame` 可以由模型驱动：

```vue
<!-- generations 里正在进行的那一条带 progress / stage；不带的走定时动画 -->
<MeiAiGenerationFrame :prompt="active.prompt" :src="active.src" :progress="active.progress" :stage-label="active.stage" />
```

传了 `progress`（0–1）就显示百分比、阶段文案和进度条，不再倒计时、不发 `ready`，`src` 到了再揭开。"下载"有内置实现（能读的 URL 另存为文件，跨域受限时在新标签打开），同时发 `download`。

输入区的 `MeiComposerPanel` 有 `show-permission`，`MeiModelPicker` 有 `show-effort`；`MeiDashboardSidebar` 的快速搜索、主题、帮助与支持、设置、团队菜单、账号菜单各有 `show-*` 开关（`show-search`、`show-theme-toggle`、`show-support`、`show-settings`、`show-team`、`show-user-menu`），后四个的动作经 `@support`、`@settings`、`@account`、`@select` 交给宿主。

## 在已有 Tailwind v4 项目里

默认的 `@mei/ui/styles.css` 是预编译的整份 CSS，只包含**库自己用到**的工具类——这意味着使用方传给组件 `class` 的 Tailwind 类，只有库自己也用过才生效。如果你希望岛内自己写的元素也能用 Tailwind 工具类，改走源码这条线：

```css
/* 你的 Tailwind 入口，放在 @import "tailwindcss"; 之后 */
@import "@mei/ui/tailwind.css";
@source "../node_modules/@mei/ui/dist";
```

这条路上令牌用上游原名（`--color-…`）定义在 `:root` 上。它只做过演示站层面的检查，没有在独立的消费方工程里验证过。

## 开发

```bash
pnpm install
pnpm dev             # 演示站 http://127.0.0.1:5180
pnpm typecheck       # 零错误
pnpm check:copy      # 界面文案扫描：含英文单词的界面文案必须为 0
pnpm check           # typecheck + check:copy
node scripts/sweep.mjs all --dark --rtl   # 演示站全站巡检（演示站要在跑，或加 --start）：控制台、失败请求、横向溢出、渲染出来的英文文案
pnpm build           # 清空 dist/ → dist/mei-ui.css + dist/index.js + dist/types/（类型产物与源码一一对应，多出来的文件让构建失败）
pnpm verify:consumer # 库外验证：构建 → 打包 → 装进 verify/ → 类型 → 生产构建 → 体积预算 → 浏览器实测
pnpm pack:consumer -- <使用方目录> --write   # 给使用方打包
```

改库的人请读 [docs/PORTING.md](docs/PORTING.md)：移植约定、踩过的坑，以及库外验证的步骤（§15）——演示站看着对不代表库在真实项目里能用，所以仓库里带了一个独立的接入示例 `verify/`（本身就是一个最小的 Vue 3 + Vite 项目）。想看"在已有项目里怎么用"，直接读 `verify/src/App.vue`，里面按场景分了段：暗色宿主里的浅色岛、传送容器、就地渲染、层级 1400 的宿主浮窗、按容器宽度响应、自定义流式后端、附件。

浏览器实测要 playwright-core 和 Chrome：两个位置参数可以省略，改由环境变量（`MEI_PLAYWRIGHT_CORE_DIR`、`MEI_CHROME`）或 `verify/local.config.json`（不进仓库）提供，或者自动探测。`node verify/probe.mjs --only host-window,container` 只跑某几个场景；`--shots <目录>` 指定截图目录。

## 接入示例：嵌进一个已有的后台

第一个使用方是一个已有的后台（Vue 3 + Vite、antd 组件库、Tailwind v4、pnpm workspace），首个场景是全局 AI 助手浮窗。接入时的要点，也是给别的宿主的参考：

1. **依赖**：从 npm 安装，和后台里其他依赖走同一套版本管理（monorepo 用 catalog，单应用直接写版本号）；装完看一眼锁文件，MeiUI 的 `reka-ui`、`tailwind-merge`、`@internationalized/date`、`@internationalized/number` 应当复用后台已有的版本，而不是多出一份。
2. **单一注入点**：新建一个只做封装的模块，作为唯一 `import '@mei/ui/styles.css'` 的地方，并导出预设好的根组件；其他代码一律从封装层取，不直接 import 样式表，也不散写配置。封装放在哪一层由使用范围决定——新建的都是新文件，后台现有的入口、全局样式和构建配置都不用动：
   - 只有 AI 助手用：放在助手模块内（`src/ai-assistant/` 下）。
   - 预期别的页面也会用：放共享目录，例如 `src/components/mei-ui/`。

   ```ts
   // src/components/mei-ui/mei-root.ts（放在哪一层见上）
   import { defineComponent, h, type PropType } from 'vue';
   import '@mei/ui/styles.css';
   import { MeiUIRoot, type UI_ROOT_Props } from '@mei/ui';

   /** 强调色对齐后台的主色阶；层级基准对齐后台的弹层基准。 */
   export const MEI_THEME_VARS = { '--mei-color-accent-50': '#…', /* …共 11 档… */ '--mei-color-accent-950': '#…', '--mei-z-index-base': '2000' };

   /** 预设好的根：中文、继承后台字体、主题受控于后台的暗色开关。 */
   export const HostMeiUIRoot = defineComponent({
     name: 'HostMeiUIRoot',
     props: { theme: { type: String as PropType<'light' | 'dark' | 'auto'>, default: 'light' }, themeVars: Object as PropType<Record<string, string>> },
     setup(props, { slots, attrs }) {
       return () => h(MeiUIRoot, { ...attrs, locale: 'zh-CN', font: 'inherit', theme: props.theme, themeVars: { ...MEI_THEME_VARS, ...props.themeVars } }, slots);
     },
   });
   ```

   主题切换由后台驱动：`<HostMeiUIRoot :theme="isDark ? 'dark' : 'light'">`（助手浮窗内固定 `theme="light"`），需要开关时用受控的 `<MeiThemeToggle v-model="…">`。后台 `:root` 上已有的 `--mei-shadow-xs` / `--mei-shadow-sm` 与 MeiUI 的令牌同名，但后台不需要改名：MeiUI 在每个岛根上（包括传送出去的浮层根）重新声明这两个变量，岛内取 MeiUI 的值，岛外取后台的值。
3. **AI 助手浮窗内**：窗体是 `position: fixed`、层级 1400–1448、`overflow: hidden`、容器查询容器，纯浅色。
   - `<MeiUIRoot theme="light">`：宿主切暗色后，助手里的 MeiUI 组件仍是浅色。
   - `--mei-z-index-base: 2000`（大于 1448）：从浮窗里打开的下拉、tooltip、对话框都在浮窗之上，可点击、键盘可达。
   - `:portal="false"`（或指向窗体内的容器）：浮层留在窗体的 DOM 里，不被裁切、不脱离窗体的层叠上下文。
   - 对话框用 `:modal="false"`：打开期间后台的其余界面（包括助手自己）照常可用。
4. **流式接口**：后台自己的流式接口是 OpenAI 风格 chunk 加自定义事件帧，用 `createSseBackend` + `mapOpenAiChunk` 映射（见上文）。正文 Markdown 用 `#markdown` 插槽接后台自己的渲染器；思考过程、工具卡、附件由 `MeiAgentMessage` 的分片模型承载。
5. **会话存后端**：`<MeiAgentChat :persist="false" …>`，关掉本地存储、端点探测和用不上的外壳部分。
6. **架构约束**：模块的铁律改为"第三方组件仅允许 `@mei/ui`"；架构断言的裸名白名单加入 `@mei`。
7. **测试环境**（happy-dom）：用到 MeiUI 组件的测试按需补 `ResizeObserver`、`matchMedia` 桩；断言结构与类名，不断言样式。
8. **第三方声明**：MeiUI 的 `LICENSE` 含完整声明（BoardUI MIT、vercel-labs/ui Apache-2.0、Remix Icon），后台的发行物里要能找到这份声明。
9. **升级**：见上文"升级"。
10. **修改组件**：组件本身的缺陷和通用能力在 MeiUI 里改，升版本后按"升级"重新引入，不要在使用方的 `node_modules` 里改，也不要把组件源码拷进使用方（样式是预先编译的，只含 MeiUI 自己用到的类名，拷出去的组件增删类名就没有样式了）。使用方的预设、插槽内容、主题和业务接法写在封装层，不动包。调试时也不要用 `pnpm link` 或 `link:` 把 MeiUI 目录直接链进使用方：pnpm 不管理被链接包自己的依赖，MeiUI 自己的 `node_modules` 里有一份不同版本的 vue。
11. **在其他页面使用**：MeiUI 只以"岛"的形式出现——用 `<MeiUIRoot>` 包住的那一块才是 MeiUI 的地盘，岛外照旧用后台自己的组件和 token。一个页面只需要两件事：从封装层引一次根组件，把要用 MeiUI 的那一块包起来。样式只在封装层引一次，页面不用再引。
    - 不传 `theme` 时岛跟随页面的明暗；强调色等由封装层的 `theme-vars` 决定。
    - `theme-vars` 的值可以引用后台的变量，例如 `'--mei-color-accent-500': 'hsl(var(--primary-500))'`，后台换主色时自动跟随。
    - 字号阶梯（`--mei-text-*`）和圆角（`--mei-radius-*`）都是 CSS 变量，可以在 `theme-vars` 里覆盖。控件高度不是变量：`small` 档是 32px、8px 圆角，`medium` 档是 36px、10px 圆角。
    - 普通的表单、表格、按钮仍建议用后台自己的组件，MeiUI 用在它有的特殊组件上（对话、智能体进度、图表卡、生图等）。

## 已知限制

- **隔离靠类名前缀**。宿主如果用 id 或高优先级选择器直接选中岛内元素，仍然能盖掉 MeiUI；反过来，宿主自己的元素只要不带 `mei-ui` 类就不会被库触碰。
- **只做中文**。没有翻译层，也没有英文文案；界面上保留了品牌名、模型 id 和 `API`、`Token` 这类通用缩写。
- **字号是 rem**（与上游一致），会随 `<html>` 的 `font-size` 缩放；间距、圆角多为 px。控件高度是 36px / 32px / 24px（`medium` / `small` / `xs`），和不少后台设计规范的 32px 不完全一致。字号阶梯和圆角是 CSS 变量，可以在 `theme-vars` 里覆盖；控件高度要靠选档。
- **不随包发布字体**。库只声明回退链（Inter → system-ui…），想和宿主一致用 `font="inherit"`。
- **岛内的列表没有标记**。预置样式清掉了 `ul` / `ol` 的列表标记（库自己的界面用不到）；在岛里渲染 Markdown 的宿主要有自己的列表样式（给 `ul` / `ol` 设回 `list-style`）。
- **强制主题不能反向嵌套**：`data-mei-theme="light"` 的岛里再嵌一个 `theme="dark"` 的岛，里层岛的 `dark:` 变体不生效（暗色令牌本身生效）。同一个方向嵌套没问题。
- **Pro 没有移植，只有原创实现**。MeiUI 没有 BoardUI Pro 的许可：Pro 的源码不在包里，也不曾用作实现依据。
- **原创件的像素对照是分批做的**。整屏模板和 17 张图表卡都按原站 1440 宽的结构与度量对过，也看过深色与 390 宽；个别状态（拖动的中间态、面板里的滚动态）没有逐一截图对照。
- **演示站的代码视图按小节切**。演示页约定是 `<div>` 根元素加若干 `<section>`，代码视图照这个约定切分；带 `v-for` 的小节切出来的块数会和页面上的小节数对不上，会标"循环小节"。

## 授权

MeiUI 自身的代码以 **MIT** 发布，对标 Pro 的原创件也在其中；包里的部分内容来自别处，各有各的许可，详见 [LICENSE](LICENSE)：

- 组件移植自 [BoardUI](https://www.boardui.com)（MIT，仅免费层）；BoardUI Pro 的源码不在包里；
- Token Input 改编自 [vercel-labs/ui](https://github.com/vercel-labs/ui)（Apache-2.0，文件头部的署名须保留）；
- 图标来自 [Remix Icon](https://remixicon.com)（Remix Icon License v1.0）：**不是 MIT**，只能作为产品的一部分使用，不能单独打包成图标库再分发、出售，也不能用作 logo 或品牌标识。

BoardUI、BoardUI 的品牌图和示例图片只用于本地学习与对照，不在发布的包里，也不在本仓库里（演示站需要时从上游复制，见「演示站」）。

演示站用的 Inter 与 JetBrains Mono 两款字体按 SIL Open Font License 1.1 分发，许可全文在 `dev/public/fonts/`。

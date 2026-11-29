# MeiUI 移植规范（PORTING）

本文档是"把 BoardUI 免费层（MIT）的 React 组件逐个移植成 Vue 3 组件"的操作手册，也是改这个库的人要遵守的约定。无论是人还是并行的 agent，都按这里的约定做，产物才能拼在一起。

路径约定：不带说明的路径都相对 MeiUI 仓库根目录。上游源码的克隆目录、playwright-core 的位置、Chrome 的可执行文件这类因机器而异的东西，不写进仓库——文档里用 `<占位符>`，本机取值放 `verify/local.config.json`（不进仓库）。

## 1. 命令

```bash
node scripts/prepare.mjs            # 新增组件 / 图标后必须跑：生成图标模块、汇总各层出口、生成全局组件类型
npx vue-tsc --noEmit -p tsconfig.json   # 类型检查，必须零错误（或直接 pnpm typecheck，两条都会跑）
node scripts/check-copy.mjs         # 界面文案扫描：含英文单词的界面文案必须为 0（pnpm check:copy）
pnpm check                          # 类型检查 + 文案扫描
node scripts/build-css.mjs --watch  # 演示站的样式 watcher：写 dev/.vite/mei-ui.dev.css，不碰 dist/
pnpm dev                            # 演示站（http://127.0.0.1:5180/#/<slug>），通常已经在跑

# 给演示页截图（dev 服务器需在跑）
node scripts/shots.mjs <slug[,slug2…]> [--dark] [--rtl] [--full] [--out 目录]
#   加 --dark 拍暗色，--rtl 拍 RTL，--full 拍整页；截图默认写到 shots/（不进仓库）
#   playwright-core 和 Chrome 的位置：命令行前两个参数 / 环境变量 / verify/local.config.json / 自动探测，见 scripts/browser-tooling.mjs

# 核对演示页的 DOM 与控制台：打印控制台报错 / 警告 / 失败请求，以及匹配选择器的第一个元素的外层 HTML
node scripts/probe.mjs <slug> '[role=dialog]' [--all | --count] [--dark] [--rtl]

pnpm build                          # 发布构建：清空 dist/ → 样式 → JS → 类型声明（含 @/ 别名改写与一一对应自检）→ dist/
pnpm verify:consumer                # 库外验证：构建 → 打包 → 装进 verify/ → 类型 → 生产构建 → 体积预算 → 浏览器实测（见 §15）
pnpm pack:consumer -- <使用方目录> --write   # 给使用方打包：构建 → 库外验证 → tgz 复制进使用方的 vendor/

# 演示站全站巡检：每一页 × 浅色（可选深色 / RTL），查控制台报错与警告、失败请求、横向溢出、渲染出来的英文文案
node scripts/sweep.mjs [all | <slug,…>] [--dark] [--rtl] [--start] [--verbose]
```

接入运营后台之前要完成的事项、每条的验收与证据，见 `docs/FIX-TASKS.md`；接入约定（岛、主题、传送、层级、非模态）在本文 §19。

`shots.mjs` 默认只截 `<main>`，并打印页面控制台的报错——**报错和 Vue / Reka 的警告都要清零**（`probe.mjs` 会带上组件栈）。

演示站看着对，不等于库在真实项目里能用：演示站没有宿主样式、不走打包产物。改过 `scripts/build-css.mjs`、`vite.config.ts`、`tsconfig.src.json`、任何传送浮层或对话框之后，都要跑一次 `pnpm verify:consumer`（§15）。

并行改库的时候（多个 agent 同时动不同的目录）：**不要跑 `node scripts/prepare.mjs` 或 `pnpm typecheck`**（它们会重写生成文件，互相抢写），直接 `npx vue-tsc --noEmit -p tsconfig.json 2>&1 | grep <自己负责的目录>`，文案扫描也只扫自己的目录。

## 2. 目录与命名

| 上游 | Vue 侧 |
| --- | --- |
| `components/base/<family>/<name>.tsx` | `src/base/<family>/mei-<name>.vue` |
| `components/application/<group>/<name>.tsx` | `src/blocks/<group>/mei-<name>.vue`（区块） |
| 拼成整屏的应用（`components/application/agent-chat/*`） | `src/templates/<template>/mei-<name>.vue`（模板，目前只有 `chat-starter`） |
| 图表卡 | `src/charts/<family>/` |
| 组件 `Button`、`ButtonGroup`、`ButtonGroupItem` | `MeiButton`、`MeiButtonGroup`、`MeiButtonGroupItem`（`Mei` 前缀 + 上游名字；文件名 kebab-case） |
| `components/foundations/*` | `src/foundations/*` |
| 同一家族的样式常量 / 类型 | 家族目录里的 `<family>-styles.ts`、`<family>-context.ts` |
| 家族导出 | 家族目录里的 `index.ts`（由移植者自己创建） |

- **不要改**这些共享文件：`src/index.ts`、`src/aria/**`、`src/foundations/**`、`src/mei-ui-root.vue`、各层自动生成的 `index.ts`（`src/base/index.ts` 等）、`dev/src/catalog.ts`、`src/styles/*`、`scripts/*`、别的家族目录。每个家族目录自带一个 `index.ts`（写 `export { default as MeiXxx } from './mei-xxx.vue'` 等），各层的 `index.ts`（`base` / `blocks` / `charts` / `templates`）由 `node scripts/prepare.mjs` 按磁盘上存在的家族自动汇总，不需要手改。
- 演示页：`dev/src/demos/<slug>.vue`，`<slug>` 与上游目录页一致（如 `avatar`、`date-picker`、`input-otp`）。演示页文件的标题与分组已在 `dev/src/catalog.ts` 的 `META` 里登记，写好文件即自动出现在导航里。
- 库源码的注释沿用上游英文（移植时保留上游的文档注释，开头加一行 `Ported from BoardUI '<上游路径>' (MIT).`）；脚本和演示站用中文。**界面文案只有中文**（§16）。

## 3. 样式：类名原样照抄，但要注意七条规则

MeiUI 的样式在**构建期**用 Tailwind v4 编译成普通 CSS，再做命名空间隔离（选择器限定在 `.mei-ui` 内，自定义属性加 `--mei-` 前缀）。因此：

1. **类名字符串照抄上游**，写死在 `sortCx({ … })` / `cx(…)` 里或模板的 `class` 里。Tailwind 靠扫描源码里的字面量生成 CSS。
2. **禁止拼接类名**（`` `text-${color}-500` `` 这种）。上游用"查表"解决：每个取值写一张字面量表（`{ lime: 'from-lime-400 …', … }`），照抄表即可。状态用 `cx(cond && '…')`。
3. 模板里的**内联自定义属性要带 `--mei-` 前缀**（CSS 文件里的会被自动改写，模板内联的不会）：`:style="{ '--mei-agent-thinking-tone': … }"`。
4. 传送出去的浮层（tooltip / popover / dropdown / dialog / menu / 通知栈）**根元素必须是一座完整的岛**：带上宿主给 `MeiUIRoot` 的主题、主题类、主题变量和字体选择。不要自己拼——用 `useIslandRoot()`（`src/aria/island.ts`）：
   ```ts
   const island = useIslandRoot();
   const portal = usePortalTarget();          // <Teleport> 用；Reka 的 *Portal 用 useRekaPortal()
   // <Teleport :to="portal.to" :disabled="portal.disabled" :defer="portal.defer">
   //   <div v-bind="island.attrs.value" class="mei-ui mei-island" :class="island.class.value" :style="island.style.value">…
   ```
   `island.class` 是主题类加 `dark`，`island.data` 是 `data-mei-theme` / `data-mei-font`，`island.style` 是主题变量。传送目标由岛的 `portal` 决定（`<body>`、宿主指定的容器、或就地渲染），不要写死 `to="body"`。
   - `mei-ui`：它自己就是一座岛（不在任何 `.mei-ui` 的 DOM 里面），令牌和工具类靠这个类才生效；
   - `mei-island`：Tailwind 的 `*` 预设只被限定到 `.mei-ui *`（后代），够不到岛根自己；这个标记给岛根补上 `box-sizing: border-box`（否则一个 `w-[266px] p-2 border` 的面板会渲染成 288px、模态框整体下偏一个 padding）。**宿主自己创建的岛根（`MeiUIRoot`）故意不打这个标记**——那是宿主的元素，库不去改它的盒模型。
   - 整页级的遮罩（`fixed inset-x-0 top-0`）只由 `MeiDialogSurface` 负责写；浮层进了宿主的容器后会自动改成 `absolute inset-0`（`useContainerOverlay()`），新写遮罩时照这个来。
5. CSS 文件里声明的 `@keyframes` 会被构建脚本改名（`composer-loader-dash` → `mei-composer-loader-dash`），CSS 里的 `animation:` 引用也跟着改。但**模板里的内联 `animation:` 字符串不会被改写**，必须直接写改名后的名字：`:style="{ animation: \`mei-bui-composer-loader-dash ${speed}s linear ${delay}s infinite\` }"`（见 `mei-composer-loader.vue`）。
6. 给模板用的"页面级"自定义属性定义在 `src/styles/index.css` 的 `.mei-ui` 根上（构建时自动加前缀），模板里用 `h-[var(--mei-xxx)]` 引用。现有的：`--mei-template-preview-height`（`contained` 模板的填充高度，默认 760px，调用方可在任意祖先上覆盖）。
7. **不要用 `@layer`，也不要指望层叠顺序**。构建脚本会把 Tailwind 输出的 `@layer properties / theme / base / components / utilities` 拍平（`flattenLayers`）：层里的规则一律输给宿主"没分层"的样式，与优先级无关，而宿主项目的全局 CSS 几乎都不分层——不拍平的话，宿主一条 `button { … }` 就能让岛内组件整批变回宿主的样子。拍平之后靠优先级和先后决胜，所以 `src/styles/index.css` 里给"岛根 / 传送根"写的补充规则要用 `:where()` 压低优先级（`.mei-ui:where(.mei-island)`、`.mei-ui:where([data-placement])`），否则会盖掉同一个元素上的工具类（`p-4`、`border`、`pointer-events-none`）。
8. **浮层的层级不写数字**，用四个变量：对话框 / 抽屉 / 命令面板 / 通知栈用 `z-(--z-index-overlay)`，下拉 / 气泡 / 右键菜单 / 日期选择用 `z-(--z-index-floating)`，tooltip 用 `z-(--z-index-tooltip)`，toast 用 `z-(--z-index-toast)`。它们都由 `--mei-z-index-base` 算出来（`src/styles/index.css`），宿主抬一个变量就能把整栈浮层抬到自己浮窗之上。组件内部的局部层叠（`z-10`、`z-20` 这种）照常写数字。
9. **暗色只有三条路径**，都要能被浅色岛退出：`.dark { … }` 起头的令牌规则、`dark:` 变体、以及在 `.dark` 里被改写的主题变量（阴影那一组）。前两条由 `scripts/build-css.mjs` 和 `globals.css` 的 `@custom-variant` 加 `:not([data-mei-theme="light"])` 守卫，第三条由 `scopeSelector` 里的 `normalizeOverriddenInDark` 补；`assertLightOptOut` 在构建时逐条检查。新写暗色规则时**只用这三种写法**，不要自己发明 `[data-mei-theme="dark"] .foo` 这种第四条路径。
10. **整屏模板的断点按容器宽度**，不按视口：模板根上加 `@container`，侧栏、侧板用 `@5xl:` / `@7xl:` 这类容器查询变体显隐。模板会被放进宿主的窗口里（360px 到全屏都有），视口断点在小窗口里不成立。

构建期编译的类只来自 `src/**` 与 `dev/src/**`。演示站里也可以直接写 Tailwind 类名（都在 `.mei-ui` 岛内）。使用方传给组件 `class` 的 Tailwind 类，只有库自己也用过才在预编译的 CSS 里——这不是 bug，是"使用方不需要安装 Tailwind"的代价（README 里有另一条路）。

## 4. 组件结构模板

每个 SFC 两个 `<script>` 块：普通块导出类型，`<script setup>` 写实现。`inheritAttrs: false`，手动决定属性落点。

```vue
<script lang="ts">
/** Ported from BoardUI 'components/base/avatar/avatar.tsx' (MIT). …上游文档注释… */
export interface AvatarProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  color?: AvatarColor;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx, sortCx } from '@/utils/cx';

defineOptions({ name: 'MeiAvatar', inheritAttrs: false });

const props = withDefaults(defineProps<AvatarProps>(), { size: 'md' });
const attrs = useAttrs();

const styles = sortCx({ … });

// `class` 经 cx() 合并：调用方的同名工具类覆盖组件自己的（和上游 className 行为一致）
const classes = computed(() => cx(styles.base, attrs.class as string | undefined));
// 其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <span v-bind="restAttrs" :class="classes"><slot /></span>
</template>
```

- 上游把 `className` 传给哪个元素，Vue 侧 `class` 就落在哪个元素（如 `Input` 的 `className` 落在 `<input>` 上，不是外壳）。
- 上游 `...props` 展开到哪个元素，其余属性就 `v-bind` 到哪个元素；`type`、`disabled` 等给默认值时用 `v-bind="{ type: 'button', ...restAttrs }"`（调用方的值在后、覆盖默认值）。
- **只合并 `attrs.class`、不绑 `restAttrs` 是错的**：调用方传的 `id`、`data-*`、`aria-*`、事件会被静默丢掉（`<MeiAgentChat id="chat">` 拿不到 `id`）。`inheritAttrs: false` 之后根元素上必须 `v-bind="restAttrs"`；`v-if` / `v-else` 的每个分支都要绑。根是单根元素、又不需要 `cx()` 合并 `class` 的组件，干脆不写 `inheritAttrs: false`，让 Vue 自动透传。
- **触发器类组件会把 `id` 还给调用方**：`MeiDropdown` 给触发器生成的 `id` 只在调用方没给时使用（`triggerProp('id') ?? triggerId`）。
- 插槽：上游 `children` → 默认插槽；具名 render prop（如 `leadingAddon`）→ 具名插槽；`children: (state) => …` → 作用域插槽 `#default="{ … }"`。
- 事件：上游 `onChange`、`onOpenChange`、`onSelect` 等 → 同名 emit（`change`、`update:open`…）。受控值同时支持 `v-model`（`modelValue` / `update:modelValue`）与上游拼写（如 `isSelected` / `onChange`、`isOpen` / `onOpenChange`），参考 `src/aria/toggle-control.ts`、`src/aria/overlay-state.ts`。
  **回调只能走一条路**：要么 `emit('change', v)`，要么 `props.onChange?.(v)`，绝不能两个都写。Vue 的 `emit` 是从传给组件的全部属性里找处理函数的——`onChange` 即使声明成了 prop，`emit('change')` 照样会调到它，直接再调一次就是触发两次。
- `aria-label` / `aria-hidden` 这类会影响渲染的属性声明成**驼峰 prop**（`ariaLabel?: string`），组件里读 `props.ariaLabel`；模板里照常写 `aria-label="…"`（运行时会转成驼峰去匹配）。**不要**声明成带引号的 `'aria-label'` 这种 key：类型检查能过，但运行时 Vue 把 key 驼峰化后存成 `props.ariaLabel`，`props['aria-label']` 永远是 `undefined`。对渲染没有影响的 `aria-*` 直接走属性透传，不要声明。
- 一个元素上只能有一个 `v-bind="对象"`：两个会报 `Duplicate attribute`（模板编译错误，`vue-tsc` 查不出来，只在浏览器里表现为模块 500）。需要合并就写 `v-bind="{ ...restAttrs, ...more }"`。
- 需要给子节点编号或插入分隔符的组件（面包屑、轮播），用 `slotVNodes(slots.default)`（`src/utils/vnode.ts`）取默认插槽的 vnode：会展开 `v-for` 产生的 Fragment、去掉注释和空白文本；再 `<component :is="item" />` 渲染，`cloneVNode(item, { … })` 追加属性。`hasSlotContent(slot)` 判断插槽里是否真有内容（关着的 `v-if` 不算）。
- 根元素用 `class`（`attrs.class` 经 `cx()` 合并）。上游落在**根元素**上的 `className` 不再做成 prop；落在内部元素上的才做成具名 prop（如 `dialogClassName`、`popoverClassName`、`triggerClassName`）。
- 暴露根元素 / 内部元素给调用方：`defineExpose({ input, group })`（上游 `ref` 指向什么就暴露什么）。
- 图标：`import { RiAddLine } from '@/icons/generated/index'`，以组件引用传入（`:leading-icon="RiAddLine"`），渲染 `<component :is="icon" class="size-5" aria-hidden="true" />`。`IconComponent` 类型 = `Component`（任何 Vue 组件都可以当图标）。**新用到图标后要重跑 `node scripts/prepare.mjs`**：图标模块是按 `src/` 里实际出现的 `RiXxx` 生成的，没生成的那一个在运行时是 `undefined`，表现为图标不显示（或整页空白）。
- `withDefaults` 的默认值**不能引用 `<script setup>` 里的局部变量**（编译报错 `defineProps() in <script setup> cannot reference locally declared variables`）。默认值用到的常量放到普通 `<script>` 块里（`mei-composer-loader.vue` 的 `DEFAULT_COLORS`）。
- 一个 SFC 最多两个 `<script>` 块，而且两个块**共享同一个模块作用域**：同一个名字不能两边各 import 一遍（`Duplicate identifier`），普通块 import 过的类型 setup 块直接用。
- 上游"同一段 JSX 渲染两处"（auth 卡片在轮播位和窄屏位渲染同一份表单）→ `createReusableTemplate()`（`@vueuse/core`）：`const [DefineBody, ReuseBody] = createReusableTemplate()`，模板里 `<DefineBody>…</DefineBody>` 定义一次，`<ReuseBody />` 渲染多次（`mei-auth-card.vue`）。
- `MeiTooltipTrigger` 嵌在 `MeiDropdown` / `MeiPopover` 里当触发器时（"按钮带提示，点了出菜单"），它必须把**自己的 attrs 透传给内部按钮**，否则外层塞进来的 `ref` / `aria-*` / 点击处理器会在它这一层丢掉，菜单点不开（`mei-tooltip-trigger.vue` 的 `renderTrigger()`）。自己写这类"触发器组件套触发器组件"时同理。
- `Suspense` 下（演示站的 `<Demo />` 就是异步组件）模板 ref 在 `onMounted` 时不一定已经指向 DOM：需要文案之类的东西时准备一条回退路径（listbox 的 `record.textValue() || el.textContent`）。

## 5. React Aria → Vue 的映射

| React Aria | MeiUI 里的做法 | 代码参考 |
| --- | --- | --- |
| `usePress` / `useHover` / `useFocusRing` 带来的 `data-pressed` / `data-hovered` / `data-focus-visible` | `useHover(el)`、`useFocusRing(el)`（会把属性打到元素上，并返回 `isHovered` / `isFocusVisible` ref） | `src/aria/hover.ts`、`src/aria/focus.ts` |
| `className={(state) => …}`、`children={(state) => …}` 的 state | 自己用 ref / computed 算出同名状态：`isFocusWithin`、`isHovered`、`isDisabled`、`isInvalid`、`isRequired`、`isSelected`、`isIndeterminate`、`isFocusVisible`、`isPressed`、`isReadOnly` | `src/aria/toggle.ts` 的 `state`、`src/base/input/*` |
| `Checkbox` / `Switch` | 原生隐藏 `<input type="checkbox">`（Switch 加 `role="switch"`）+ `useToggleControl(props, emit)`；根是 `<label>` | `src/base/checkbox/mei-checkbox.vue` |
| `RadioGroup` / `Radio` | 原生 radio 共享同一个 `name`，`provideRadioGroup` / `useRadioGroup` | `src/base/radio/*` |
| `TextField` / `Label` / `Input` / `Text` / `FieldError` | `MeiTextField`（内部 `provideTextField`）、`MeiLabel`、`MeiInputBase`、`MeiHintText`、`MeiFieldError` | `src/base/input/*`、`src/aria/field.ts` |
| `ProgressBar`（`isIndeterminate`、`value`、`minValue`、`maxValue`、`getValueLabel`） | `useProgressValue(props)` 算百分比、`valueText` 与 `aria-valuenow/min/max`；`<MeiProgressBar>` / `<MeiProgressCircle>`（`src/aria/use-progress.ts`） | `src/base/progress/*`、`src/base/spinner/mei-spinner.vue` |
| `Meter` | 同一个 `useProgressValue`，元素是 `role="meter"` | `src/base/meter/mei-meter.vue` |
| `ToggleButtonGroup`（`selectionMode="single"`，分段控件） | Reka `ToggleGroupRoot type="single"` / `ToggleGroupItem`，始终用 `:model-value` 受控（Reka 单选组再点一次会清空）；原站实际渲染的是 `role="radiogroup"` + 子项 `role="radio"` + `aria-checked`，所以挂载后把根的 role 改成 `radiogroup`、子项补 `role="radio"`，并用 `'aria-pressed': undefined` 去掉 Reka 的 `aria-pressed` | `src/base/segmented-control/*` |
| `Popover` / `OverlayArrow` / `DialogTrigger`（非模态） | `MeiFloatingPanel` + `MeiOverlayArrow` + `useOverlayTrigger`（trigger 组件模式） | `src/base/tooltip/*`、`src/base/popover/*`、`src/base/dropdown/*`、`src/aria/floating/*` |
| `ModalOverlay` / `Modal` / `Dialog`（模态） | Reka `DialogRoot/Portal/Overlay/Content` 包在 `MeiDialogSurface` 里（焦点圈定、滚动锁定、`aria-hidden` 其他内容、Escape/遮罩关闭、焦点归还） | `src/base/modal/*`、`src/base/drawer/mei-drawer.vue` |
| `Disclosure*`（手风琴） | 自己实现：`<h3><button aria-expanded>` + 面板高度过渡（`hidden="until-found"`、`--disclosure-panel-height` 变量） | 上游 `accordion.tsx` 的类名照抄 |
| `data-entering` / `data-exiting` / `data-placement` | 浮层由 `MeiFloatingPanel` 打；对话框由 `MeiDialogSurface` 打；自己写时用 `useOverlayMotion(open, { exitMs })` | `src/aria/motion.ts` |
| Reka 的 `data-state="open/closed"` | Reka 组件自己打。上游靠 `data-[entering]` 的类可以继续用：给 Reka 内容元素再绑 `:data-entering="motion.entering.value || undefined"`、`:data-exiting="motion.exiting.value || undefined"`、`:class="motion.holdClass"`、`:style="motion.holdStyle"`（`motion = useOverlayMotion(injectXxxRootContext(null)!.open, { exitMs })`） | `src/base/modal/mei-dialog-surface.vue` |
| `Tabs` / `TabList` / `Tab` / `TabPanel` | Reka `TabsRoot / TabsList / TabsTrigger / TabsContent`（`v-model`、`activation-mode`、`orientation`、`disabled`） | — |
| `Select` / `ListBox` / `ListBoxItem`（listbox 语义） | Reka `ListboxRoot / ListboxItem / ListboxGroup`（`v-model`、`multiple`、`selection-behavior`、`highlight-on-hover`）放进 `MeiFloatingPanel`；或 Reka `SelectRoot/Trigger/Content/Item` | 上游 `select.tsx` |
| `ComboBox` | Reka `ComboboxRoot/Input/Content/Item/Empty/Group`（`v-model`、`v-model:open`、`v-model:input-value`、`multiple`、`reset-search-term-on-blur`） | 上游 `combobox.tsx` |
| `Menu` / `MenuItem` / `MenuSection` / `SubmenuTrigger`（右键菜单） | Reka `ContextMenuRoot / Trigger / Content / Item / Sub / SubTrigger / SubContent / Separator / CheckboxItem / RadioGroup` | 上游 `context-menu.tsx` |
| `Dialog` + `Autocomplete` + `Menu`（命令面板） | `DialogRoot` + `MeiDialogSurface`，里面放 `ListboxRoot` + `ListboxFilter`（或 `ComboboxRoot`） | 上游 `command-palette.tsx` |
| `Slider` / `SliderTrack` / `SliderThumb` | Reka `SliderRoot / SliderTrack / SliderRange / SliderThumb`（`v-model` 为数组） | 上游 `slider.tsx` |
| `NumberField` | Reka `NumberFieldRoot/Input/Increment/Decrement`（`v-model`、`format-options`、`parse`、`min/max/step`） | 上游 `number-field.tsx` |
| `TimeField` / `DateInput` / `DateSegment` | Reka `TimeFieldRoot / TimeFieldInput`（内部用 `@internationalized/date` 的 `Time`） | 上游 `time-field.tsx` |
| `Calendar` / `RangeCalendar` / `CalendarGrid` / `CalendarCell` | Reka `CalendarRoot / CalendarCell / CalendarCellTrigger / CalendarGrid…`、`RangeCalendarRoot…`（`v-model` 是 `@internationalized/date` 的 `DateValue`） | 上游 `date-picker/*.tsx` |
| `ColorArea` / `ColorSlider` / `ColorField` / `ColorSwatchPicker` | Reka `ColorAreaRoot/Area/Thumb`、`ColorSliderRoot/Track/Thumb`、`ColorFieldRoot/Input`、`ColorSwatchPickerRoot/Item` | 上游 `color-picker.tsx` |
| `Tree` / `TreeItem` | Reka `TreeRoot / TreeItem / TreeVirtualizer`，或自研（上游有引导线绘制等自定义交互） | 上游 `tree-view.tsx` |
| `TagGroup` / `TagList` / `Tag` | Reka `TagGroupRoot / TagGroupItem / TagGroupItemDelete / TagGroupItemText`（`selection-mode`、`v-model`） | 上游 `tag-group.tsx` |
| `Toast` / `ToastRegion` | Reka `ToastProvider / ToastRoot / ToastPortal / ToastTitle / ToastDescription / ToastAction / ToastClose` + `useToastManager`；或自研一个栈 | 上游 `toast.tsx` |
| `useFilter`（列表过滤/高亮匹配） | 自己用 `Intl.Collator` + `includes` 实现（`contains` / `startsWith`）；Reka 的 `ListboxFilter` 自带匹配与 `ListboxItemHighlight` 高亮 | 上游 `combobox.tsx` / `command-palette.tsx` |
| `useLocale` / `I18nProvider` / `useDirection` | `useDirection()`（`src/foundations/direction/direction.ts`）；`MeiDirectionProvider` 内部已给 Reka 套上 `ConfigProvider` | — |
| `announce()` | `announce(message, 'polite' | 'assertive')` | `src/aria/announce.ts` |
| `useOverlayTriggerState` | `useOverlayTriggerState(props)` + `OVERLAY_DEFAULTS` | `src/aria/overlay-state.ts` |
| `motion/react` 的 `motion.div` / `AnimatePresence` | Vue `<Transition>` / `<TransitionGroup>` + CSS，或 `useOverlayMotion`；弹簧用 CSS `cubic-bezier` 近似（上游动效文档 `motion.md` 里的时长/缓动） | — |

Reka UI（`reka-ui@^2.11`）的类型声明在 `mei-ui/node_modules/reka-ui/dist/index3.d.ts`（很大，用 `grep -o "interface XxxProps.\{0,400\}"` 这种带长度限制的方式查，**不要整行 cat**，单行有几万字符）。公开的 `injectXxxRootContext(null)` 可以拿到 Reka 组件内部状态（如 `open`、`triggerElement`）；源码在 `node_modules/reka-ui/src/<组件>/*.vue`（`node_modules/reka-ui` 是软链，`grep -r` 要进到真实路径再搜）。

Reka 组件的根元素：模板里写 `ref="rootRef"`，再 `unwrapElement(rootRef.value)`（`src/aria/trigger-slot.ts`）拿到 DOM 元素。想覆盖 Reka 根元素自带的属性（比如 `role`）时，透传属性压不过它自己的 prop，只能在 `onMounted` 里 `el.setAttribute(...)`。

Reka 的 `DialogContent` 在开发模式下会检查两件事，缺了就打警告：页面上必须存在 id 等于 `rootContext.titleId` 的元素（放一个 `DialogTitle`，不需要显示就包在 `VisuallyHidden` 里）；没有描述时元素上不能有 `aria-describedby`（`:aria-describedby="id ?? null"`，`null` 才能盖掉 Reka 默认绑的那个不存在的 id）。`MeiDialogSurface` 已经处理：`MeiModalHeader` 挂载时登记标题，没有标题栏时它补一个隐藏的 `DialogTitle`；描述用 Reka 自己的 `descriptionId`。

## 6. 受控 / 非受控，以及 Vue 的布尔 prop 陷阱

Vue 会把**没传的布尔 prop 强制转成 `false`**，而不是 `undefined`。凡是"传了才算受控"的布尔 prop（`isSelected`、`isOpen`、`isInvalid`、`defaultSelected`…），必须显式声明默认值为 `undefined`：

```ts
const props = withDefaults(defineProps<Props>(), { ...OVERLAY_DEFAULTS }); // isOpen / defaultOpen: undefined
const props = withDefaults(defineProps<Props>(), { ...TOGGLE_DEFAULTS });  // isSelected / modelValue / defaultSelected: undefined
const props = withDefaults(defineProps<Props>(), { ...FIELD_DEFAULTS });   // isInvalid: undefined
```

"受控了没有"统一用 `useControllable(() => props.x, () => props.defaultX ?? …, onChange)`（`src/aria/controllable.ts`）。

同一个陷阱不限于受控值：任何"没传 = 用默认规则"的布尔 prop 都中招。比如进度条的 `showValueLabel`（没传时"有标签就显示数值"）：`props.showValueLabel ?? …` 在没传时拿到的是 `false` 而不是 `undefined`，数值就永远不显示。规则：布尔 prop 的默认值要么写明确的目的值（`false` / `true`），要么写 `undefined`，代码里绝不能假设"没传就是 `undefined`"。

`withDefaults` 的每个 key 都必须是 props 接口里声明过的，否则模块一加载 Vue 就警告 `props default key "…" has no corresponding declaration`（哪怕这个组件根本没被用上）。

### `open` 的 v-model 约定

上游同时接受 `isOpen`（React Aria 拼写）和 `open`，并且 `onOpenChange` 一个回调两个事件都通知。Vue 侧统一这样写：

- props 同时声明 `isOpen?: boolean` 和 `open?: boolean`，默认值都写成 `undefined`（`OVERLAY_DEFAULTS`）；
- 两个事件都发：`update:isOpen` 和 `update:open`；
- **读的时候两个都要读**：`controlledOpen(props) = props.isOpen ?? props.open`（`src/aria/overlay-state.ts`）。

漏掉后半句的后果很隐蔽：`v-model:open="x"` 绑上了、关闭事件也发出来了，但组件内部只看 `isOpen`，下一次渲染又被 prop 撑开——表现为"关不掉"。带浮层的组件（Dialog / Drawer / Modal / Popover / ContextMenu / Tooltip / Dropdown / Select / Combobox / CommandPalette / DatePicker 系列）都按这个约定对过一遍，新写浮层组件照此办理。

`MeiDropdownTrigger` 有一个 `isDisabled` prop（`disabled` 是 HTML 属性名，直接写成 prop 会和原生属性打架）：禁用触发器时写 `:is-disabled="true"`，它会落到内部 `<button>` 的 `disabled` 上。

### 对话框的 `close()`：状态到底在谁手里

Reka 的 `DialogRoot` 在非受控时把开关状态存在它自己的 context 里，组件外面谁也够不着。于是 `MeiModal` / `MeiDrawer` 插槽给的 `close()` 如果只是 `emit('update:open', false)`，非受控用法下没有任何人监听这个事件——**Cancel 按钮点了没反应**（标题栏的 × 走的是 `useModalClose()`，直接调 root context，所以能关）。

现在的约定：

- `MeiModal`、`MeiDrawer`、`MeiModalTrigger` 都用 `useDialogOpen(props, onChange)`（`src/base/modal/modal-context.ts`）把状态放在组件里，再始终以 `:open` 驱动 Reka；受控用法仍然由 `controlledOpen(props)` 说了算。
- 插槽的 `close()`：在 `MeiModalTrigger` 里面 → 调触发器的 root context（`useDialogRoot().onOpenChange(false)`）；独立使用 → `setRootOpen(false)`。
- 新写一个带 `DialogRoot` 的组件时照这个来；不要直接 `:open="controlledOpen(props)" :default-open="…"` 交给 Reka。

## 7. 演示页怎么写

- 一页对应一个上游目录页 `dev/src/demos/<slug>.vue`，按上游文档页的小节分 `<section>`，结构照现有演示页（`<h2 class="mb-1.5 text-title-3-medium text-text-primary">` + 外框 `rounded-3xl border border-border-button-default bg-background-primary-default p-8`）。
- 覆盖上游文档里的全部变体：每个 prop 取值至少出现一次，状态（禁用、只读、错误、加载）也要出现。
- 需要交互才出现的浮层（下拉、气泡），用 `default-open` 再放一份在页面上，让截图能看到。
- **文案沿用上游文档的示例结构，但文字写中文**（§16）：覆盖上游文档里的全部变体，每个 prop 取值至少出现一次，状态（禁用、只读、错误、加载）也要出现。
- 从 `'@mei/ui'` 导入组件；图标直接 `import { RiXxx } from '@mei/ui'`。

## 8. 一个组件的完整步骤

1. 读上游源码（`<name>.tsx` 及它依赖的同目录文件），弄清 props、结构、样式表、行为。
2. 写 `src/base/<family>/mei-<name>.vue`（多个子组件就写多个文件），需要时写 `<family>-styles.ts` / `<family>-context.ts`。
3. 写家族 `index.ts`：`export { default as MeiXxx } from './mei-xxx.vue'` + `export type { XxxProps }`。
4. 写演示页 `dev/src/demos/<slug>.vue`。
5. `node scripts/prepare.mjs && npx vue-tsc --noEmit -p tsconfig.json`，修到零错误。再用 `node scripts/probe.mjs … <slug>` 看一眼：模板编译错误、控制台报错、Vue / Reka 警告都要清零（只允许剩 `favicon.ico` 的 404）。
6. 截图对照：`node scripts/shots.mjs …` 拍自己的，`ref_shots.mjs` 拍原站的，用 Read 工具看两张图，修正差异（尺寸、间距、颜色、圆角、字号）。再拍一次 `--dark` 确认暗色。原站截图拍不到（网络慢）时不要干等：类名是照抄上游源码的，先记下"未做像素对照"，留到收尾统一补拍。
7. 汇报：移植了哪些文件、对照结论、没对上的地方和原因。

## 9. 工具与安全钩子的注意事项

- 写文件一律用 Write / Edit 工具；不要用 shell 重定向或 `cat <<EOF` 写源码（会被安全钩子拦截）。
- 安全钩子会误报几类写法，遇到就换写法：把变量拼进 `innerHTML`；按命令行参数拼出的路径去读写文件；`sed -n` 读 `node_modules`；正则字面量后的 `.exec(`（写成 `str.match(re)`）；用 Bash `mv` / 重定向移动或改写源码文件。
- 不要碰使用方仓库（运营后台等）里的任何东西；上游克隆目录只读。要给使用方打包用 `pnpm pack:consumer -- <使用方目录>`，它只往使用方的 `vendor/` 里放 tgz（加 `--write` 时改 `package.json` 里 `@mei/ui` 那一行）。
- 不要 `git commit`、不要 `git push`。

## 10. 浮层底层的几个坑（`src/aria/`）

- **带 `ref` 的 vnode 克隆只能在渲染里做**：`withTriggerProps()` / `cloneVNode(vnode, { ref })` 不能放进 `computed`。Vue 3.5 在重跑组件前会在渲染外刷新它的脏 `computed`，在那里克隆出来的 vnode 拿到的 ref 没有 owner（控制台 `Missing ref owner context`），触发器元素永远回报不回来，浮层就没有锚点。触发器一律在模板里写 `<component :is="triggerVNode(triggerProps())" />`。
- **模板 ref 指向的组件根可能是 Fragment**（"先渲染触发器、再渲染浮层"的触发器组件就是这样）：它的 `$el` 是 Fragment 的起始锚点（空文本节点），真正的元素是锚点的 `nextElementSibling`。`unwrapElement()`（`src/aria/trigger-slot.ts`）已经处理，取元素一律走它。
- **`keep-mounted` 的浮层面板**：关闭时不是卸载而是 `display: none`，所以再打开时位置是旧的。`useFloatingPanel` 里有一个 `open` 的 watcher，打开时重新定位并重启 `autoUpdate`（`src/aria/floating.ts`）。
- **"触发器 + 浮层"的插槽拆分必须每次渲染重做**（`useOverlayTrigger` 里的 `parts()`、`restVNodes()`，以及 `mei-tooltip-trigger.vue` 里的同名函数）：不要放进 `computed`。`computed` 只跟踪调用插槽时读到的响应式值；父组件重渲染并**换掉了对象**（不可变更新，比如看板拖动后生成新的列）而插槽里读到的旧字段没变时，它不会重算，菜单项的事件处理函数就一直指向旧对象——点"清空本列"清的是早已不在页面上的那一列。触发器那一半本来就必须在渲染里克隆（上一条），另一半同理。
- 角落对齐（`bottom left`、`right top` 这类）映射到 Floating UI 的 `-start` / `-end`：`toFloatingPlacement()`。`OverlayPlacement` 已包含全部 12 种写法。

## 10.1 模态对话框里的浮层（下拉、气泡、下拉选择）

这是最容易漏、演示页又最看不出来的地方。`MeiFloatingPanel` 把面板传送到 `body`，而 Reka 的模态对话框做了两件"排外"的事：

1. 给 `<body>` 设 `pointer-events: none`，只在它自己认识的层上恢复 `auto`。MeiUI 的面板不是 Reka 的层 → 面板和里面的菜单项全部点不到，点击直接穿透到后面的对话框元素上。
2. 用 `FocusScope` 把焦点圈在对话框里。面板在对话框的 DOM 之外 → 焦点一进面板就被拉回去，键盘到不了菜单项；按 Esc 落在对话框里，直接把整个对话框关掉。

三处配合解决，缺一不可：

- **CSS**：`.mei-ui:where([data-placement]) { pointer-events: auto; }`（`src/styles/index.css`）。`:where()` 让它低于工具类，所以 tooltip 的 `pointer-events-none` 仍然生效。
- **焦点域**：`MeiFloatingPanel` 的根外面套一层 Reka 的 `<FocusScope as-child :trapped="false" :present="autoFocus">`，并把它的 `mount-auto-focus` / `unmount-auto-focus` 都 `preventDefault()`。作用只有一个：进入 Reka 的焦点域栈，把对话框那个被圈住的域**暂停**到面板关闭为止。焦点去哪仍然由面板自己的 watcher 决定（`autoFocus` 为 true 才移动焦点；tooltip 不参与）。Reka 的 `DismissableLayerBranch` 没有公开导出，用不了。
- **"外面"的判定**：`MeiDialogSurface` 在 `@pointer-down-outside` 和 `@focus-outside` 里判断目标是否在 `.mei-ui[data-placement]` 之内，是就 `preventDefault()`——否则对可关闭的非模态对话框来说，点一下对话框里的下拉项等于"点了外面"，对话框被关掉。

Esc 的归属：面板根上有 `@keydown`，`isTopOverlay(token)` 时 `stopPropagation()` 并发 `dismiss`，所以事件到不了监听在 `window` 上的对话框层——**Esc 只关最上面的那层**。前提是焦点真的在面板里，也就是上面第二条必须成立。

还有第四件事，只影响辅助技术：Reka 的模态对话框会调 `aria-hidden` 包的 `hideOthers()`，把 `body` 下除自己以外的一切标上 `aria-hidden="true"`，传送到 `body` 的浮层也在内（`keep-mounted` 的选择器列表在对话框打开时就已经在了）。于是抽屉里再打开一个下拉选择，列表对读屏软件是不可见的，Playwright 的 `getByRole` 也找不到它。`MeiFloatingPanel` 在面板打开并定位后把这个属性摘掉：打开着的面板是对话框分内的事。`hideOthers` 自己的撤销不受影响（它到时只是再摘一次）。

## 10.2 非模态对话框（`modal="false"`）

- **Reka 的 `DialogOverlay` 只在模态时渲染**（源码里是 `v-if="rootContext.modal.value"`）：在 React Aria / Reka 的模型里，非模态对话框没有遮罩，也不锁 body 滚动，关闭靠内容自己的 `DismissableLayer`。MeiUI 的面板放在遮罩容器里，所以容器统一走内部组件 `MeiDialogOverlay`（`src/base/modal/`）：模态时渲染 `DialogOverlay`，否则用 `Presence` 加一个普通 `div` 补出同样的容器（类名、`data-*`、`dir` 都透传，退出动画照常）。新写对话框类组件一律用它，不要直接写 `<DialogOverlay>`，否则 `modal="false"` 时整块都不渲染。
- **`modal` 写在哪**：`DialogRoot` 由 `MeiModalTrigger` 持有时，`MeiModal` / `MeiDrawer` 上的 `modal` 会经 `ModalTriggerKey`（`modal-context.ts`）交给触发器；设在触发器上也可以，两处都写时以 `MeiModal` 为准。
- **`isDismissable=false` 要同时拦住"点外面"和"焦点移到外面"**：按下时 `preventDefault()` 会让 Reka 的非模态内容不知道有过外部按下，随后那次点击给别的元素带来的 `focusin` 就被它当成"焦点移出"而关闭对话框。
- **判断宿主有没有监听某个事件**（"宿主处理就只发事件，否则用库自带的实现"，如侧栏的"设置"）：读 `getCurrentInstance().vnode.props.onXxx`。`useAttrs()` 里**没有**已声明 emit 对应的监听器，拿它判断永远是 false。

## 11. 泛型组件的类型：以 `MeiDataGrid` 为例

`<script setup generic="T">` 的 SFC，vue-tsc 给使用方的类型是"一个函数，props 参数是 `NonNullable<Awaited<typeof setup>>['props']`"。让 TS 穿过这个条件类型 + 索引去从 props 推 `T` 并不可靠：props 一复杂它就放弃推断、退回 `object`，于是 `columns` / `getRowId` 全部失去类型。解决办法是手写一个泛型构造签名的"门面"（`src/blocks/data-grid/mei-data-grid.ts`）：

```ts
export type MeiDataGridInstance<T extends object> = ComponentPublicInstance<
  DataGridProps<T>, {}, {}, {}, {}, { 'update:data': [data: T[]]; dataChange: [data: T[]] }
>;
export const MeiDataGrid = MeiDataGridSfc as unknown as new <T extends object>(props: DataGridProps<T>) => MeiDataGridInstance<T>;
```

家族 `index.ts` 里导出门面而不是 SFC。要让模板里的推断成立，还有三条：

- **事件必须声明**。模板里写了一个没声明的 `@data-change`，vue-tsc 会往它推断出的 props 里塞一个 `'onDataChange': {} as any`，spread 里只要有一个 `any`，TS 就放弃整个对象的推断。所以 `defineEmits` 要把事件写全。
- `defineEmits<ImportedType<T>>()`（引用别处导入的类型）会让 SFC 编译器报 `Unresolvable type reference`：事件类型要**内联**写在 `defineEmits` 的尖括号里，用元组语法 `defineEmits<{ 'update:data': [data: T[]]; dataChange: [data: T[]] }>()`。
- 和渲染无关、只作可选项的 prop（如 `ariaLabel`）声明成可选：模板里的 `aria-label="…"` 属性 TS 不会等同于必填的 `ariaLabel` prop。
- 声明了的事件不在 `attrs` 里。要判断"调用方有没有传某个回调"（比如据此决定表格能不能编辑），读 `instance.vnode.props['onDataChange']`，在 setup 和 `onUpdated` 里各读一次。

## 12. 表格：TanStack Table v9 的最小接法

`MeiDataTable`（`src/blocks/data-table/`）的接法，v9 和 v8 不同，少任何一项都会"拿到全部行 / 不分页"：

```ts
const table = useTable({
  features: tableFeatures({
    rowSortingFeature,
    sortedRowModel: createSortedRowModel(),
    sortFns,
    rowPaginationFeature,
    paginatedRowModel: createPaginatedRowModel(),
    rowSelectionFeature,
  }),
  data,            // ComputedRef<T[]>
  columns,
  getRowId,
  state,           // Ref<TableState>
  onSortingChange: (updater) => patch('sorting', updater),
  onRowSelectionChange: (updater) => patch('rowSelection', updater),
  onPaginationChange: (updater) => patch('pagination', updater),
  enableRowSelection: true,
});
table.getPaginatedRowModel().rows   // 当前页；getRowModel() 是全部行
table.getPageCount(); table.setPageIndex(0);
```

行选择状态的类型是 `Record<string, true>`。`patch()` 把 updater 的结果写回 `state`（函数式更新和直接赋值都要支持）。

## 13. 模板层：`chat-starter` 与流式契约

上游用 `@ai-sdk/react`。MeiUI **不依赖任何模型 SDK**：聊天模板建立在库自有的流式契约上，`ai` / `@ai-sdk/vue` 不在依赖里，也不会进使用方的依赖图。

- **契约**（`agent-chat-types.ts`）：一条消息是 `AgentMessage { id, role, parts }`，`parts` 是正文 / 思考过程 / 工具调用 / 文件几种分片；一个后端是 `AgentChatBackend`——`send(messages, { signal, body })` 返回 `AsyncIterable<AgentStreamChunk>`。改分片类型时只改这一个文件，`applyAgentChunk(parts, chunk)`（纯函数，把一个分片折叠进消息）跟着改。
- **状态**（`use-agent-chat.ts`）：`useAgentChat({ backend })` 给出 `messages`（`ShallowRef`）/ `status` / `error` / `sendMessage(input, { body })` / `stop()`。`MeiAgentChat` 建在它上面；只要零件的使用方也可以自己驱动。每个分片到达时消息对象换成新的（不是原地改 `parts`），否则 `:parts` 传下去的子组件不会重渲染。
- **后端**（`stream-backends.ts`）：`readSse`（把 SSE 响应读成帧）、`createUiMessageStreamBackend`（上游 starter 的接口约定：POST `{ id, messageId, trigger, messages }`，读 UI message stream）、`createOpenAiBackend`（OpenAI 兼容的 `/chat/completions`，`mapFrame` 处理网关自己加的帧）、`createSseBackend`（任意 SSE + `map`）。`demo-backend.ts` 是脚本回答。
- **流式分块**用 `splitStreamChunks`（中文按一到两个字切，拉丁词整词到达）。**不要按空白切**：中文没有空格，整段回答会一次到达。
- `MeiAgentChat` 的 `endpoint` **只在挂载时读一次**；换端点要换 `key` 重挂。一页只放一个 `MeiAgentChat`（`persist` 开着时历史在挂载时从 localStorage 读入，放两个会各存各的）。
- **消息**：`MeiAgentMessage` 按 `parts` 渲染；正文经 `#markdown` 插槽（MeiUI 不带 Markdown 库，也不强制任何一个），思考过程 / 工具卡有默认渲染并可用 `#tool`、`#actions` 换。**只传 `text` 的旧用法必须一直可用。**
- **输入区**：`MeiAgentComposer` 的 `submit` 载荷是 `{ text, files, parts }`；附件功能靠宿主传 `upload` 开启，没传就没有附件按钮。
- **外壳**：`MeiAgentChat` 的每一部分（侧栏、历史栏、账号菜单、建议词、导出、持久化、端点探测）都能关或换插槽。**看起来能点但没有行为的入口，要么发事件、要么不渲染**——账号菜单的升级 / 邀请 / 设置只在宿主监听对应事件时出现（读 `instance.vnode.props` 判断，声明成 emits 的事件不会进 `attrs`）。
- **布局按容器宽度**：模板根带 `@container`，侧栏 `@5xl:`、历史栏 `@7xl:`（§3 第 10 条）。
- 演示站有一条 dev 专用的假路由 `/api/chat`（`dev/vite.config.ts` 的 `devChatRoute`），`?unconfigured=1` 让它报告没配密钥，用来演示"配置步骤 → 跳到演示"这条路径；只在 dev server 里存在。
- 上游把一个 Pro 推广卡（`ProOfferCard`）钉在视口上，那是 BoardUI 的营销内容，**没有移植**。

## 14. 有意偏离上游的地方

原则是"行为照抄"，但上游自己违背了它写明的意图、或者绑死了 BoardUI / Vercel 的地方，按下面的处理，并在组件头注释里写明：

| 位置 | 上游 | MeiUI | 原因 |
| --- | --- | --- | --- |
| `mei-agent-chat.vue` 的"标记未读" | 只翻动**已存盘**的那份副本；而当前打开的会话由 live thread 派生、不带 `unread`，离开时又用 live thread 覆盖存盘副本——对当前会话点"Mark as unread"没有任何效果 | `unread` 挂在 live thread 上（`activeUnread`），随 `keepLiveThread` 一起存盘；重新打开该会话即已读 | 上游自己的原则："a control that looks live and does nothing is worse than no control" |
| `mei-agent-chat.vue` 的配置步骤文案 | 第 1 步写死"Open your project on Vercel…" | 改成"打开部署环境的环境变量设置" | MeiUI 不绑定部署平台 |
| `mei-agent-chat.vue` 的 props | 只有 `className`、`contained` | 增加 `endpoint`、`headers` / `credentials` / `fetch`、`backend`、`mode`（`auto` / `demo`）、`navItems`、`user`、`suggestions`、`show-*`、`persist`、`probe`，并发出 `logout` / `error` / `upgrade` / `invite` / `settings` | 上游的端点、页面路径、账号都写死在 starter 里；外壳要能按宿主的需要裁剪 |
| 流式后端 | 绑定 AI SDK（`useChat` + `DefaultChatTransport`） | 库自有的 `AgentChatBackend` 契约，三个内置后端，AI SDK 不在依赖里 | 使用方自己的 SSE 不是 AI SDK 的 UI message stream 协议；不让每个使用方都带一份模型 SDK |
| 消息模型 | 只有文本 | 分片模型：正文、思考过程、工具调用、文件；正文经插槽渲染 Markdown | 使用方的消息本来就有思考过程、工具卡和 Markdown，换成 MeiUI 后不能丢 |
| 外壳的断点 | 视口断点（`lg` / `xl`） | 容器查询（`@5xl` / `@7xl`） | 模板会被放进宿主的窗口里，视口断点在小窗口里不成立 |
| 账号菜单的 Upgrade / Invite / Settings | 点了只是关菜单 | 只在宿主监听对应事件时渲染 | 上游自己的原则："a control that looks live and does nothing is worse than no control" |
| `demo-answers.ts` | 文案里的 BoardUI / React starter | 改成 MeiUI / Vue starter，中文脚本，关键词按中文匹配 | 同上；MeiUI 是中文专用库 |
| 导出文件名 | `boardui-chats.json` | `meiui-chats.json` | 同上 |
| localStorage 键 | 上游的键名 | `mei-ui:agent-chat-threads`、`mei-ui:agent-chat-demo` | 避免和宿主页面里别的键撞名 |
| 侧栏、auth 卡、账号菜单的默认文案 | BoardUI 的团队名 / 作者名 | 换成中文的虚构名 | MeiUI 是中文专用库，界面上不留英文；都有 prop / 插槽可换 |

Pro 组件（`composer` 的液态玻璃、模型菜单、附件面板，`ProOfferCard` 等）**没有移植**——Pro 的源码不在 MIT 范围内，一行都没有读、没有搬。MeiUI 里另有一批**对标 Pro 的原创实现**，边界和约定见 §17。

## 15. 发布产物与"真实消费方"验证

演示站直接吃库的源码（Vite alias 到 `src/`），样式由 watcher 编译到 `dev/.vite/mei-ui.dev.css`，而且页面上没有宿主样式。下面这些问题在演示站里**一个都看不出来**，全是把打包产物装进一个独立的 Vite + Vue 工程后才暴露的，每一条都让库在真实项目里不可用：

| 现象（库外） | 原因 | 修法 |
| --- | --- | --- |
| `@mei/ui` 的所有导出在库外都是 `any` | vue-tsc 生成 `.d.ts` 时原样保留源码里的 `@/` 别名，使用方解析不了 | `scripts/fix-type-paths.mjs` 把 `dist/types` 里的别名改写成相对路径（`build:types` 的最后一步，带自检） |
| 使用方 `vite build` 失败：`Unexpected token Ident(":bg-[#2e2e33]")` | 命名空间脚本把 Tailwind 的 `.dark\:bg-x:where(…)` 当成".dark + 尾巴"切开，产出非法选择器；开发模式下浏览器只是悄悄丢掉那条规则 | `.dark` 分支只在 `.dark` 是完整类名时才走（后面紧跟空白 / 组合符 / `:` / `[`）；`build-css.mjs` 现在用 lightningcss 自检产出（`assertParsable`），解析不了就让构建失败 |
| 岛内组件整批变成宿主的样子 | 产出保留了 Tailwind 的 `@layer`，层里的规则一律输给宿主不分层的全局样式 | `flattenLayers` 拍平，并自检不允许残留 `@layer`（`assertNoLayers`） |
| 下拉面板比声明的宽、模态框整体下偏 | 传送出去的浮层根是 `content-box`（见 §3 第 4 条） | 岛根打 `mei-island` 标记 |
| 非受控对话框点 Cancel 关不掉 | 见 §6 的"对话框的 `close()`" | `useDialogOpen` |
对话框（模态框、抽屉）里打开下拉点不动、焦点进不去 | 见 §10.1 | `pointer-events: auto` + `FocusScope` + 对话框的 outside 判定；对话框里的浮层还要摘掉对话框给它加的 `aria-hidden`（§10.1 第四条） |

其他和发布有关的约定：

- `tsconfig.src.json` 不生成 `.d.ts.map`（`sources` 指向不随包发布的 `src/`，对使用方没用，还让包的文件数翻倍），也不输出 `src/types/global-components.d.ts`（库内开发用的全局组件类型，引用的是 `@/` 源码路径）。
- `pnpm build` 的第一步是 `scripts/clean-dist.mjs` 清空 `dist/`（`vite.config.ts` 的 `emptyOutDir` 是关着的，因为样式先于 JS 写进去），最后一步是 `scripts/check-types.mjs`：`dist/types` 里的每个 `.d.ts` 都要对应 `src/` 里的一个源码文件，多出来的让构建失败——vue-tsc 只增不删，删掉的组件会留下陈旧的 `.d.ts` 并被打进 tgz。
- 发布构建**只收集 `src/**` 的类名**。演示站的 watcher 带演示站类名，写的是 `dev/.vite/mei-ui.dev.css`，和 `dist/mei-ui.css` 是两个文件，所以演示站开着也能跑 `pnpm build`。`assertNoDevClasses` 会再核对一遍：发布样式里出现只在 `dev/src` 用过的类名就让构建失败。
- `build.target` 是 `es2015`，和第一个使用方自己的构建对齐；`dist/index.js` 是单文件 ESM，第三方（Vue、Reka UI、Floating UI、TanStack Table、VueUse、tailwind-merge）都是 external。

### 怎么在库外验证

一条命令（`verify/` 是仓库自带的独立 Vite + Vue 工程，同时就是接入示例）：

```bash
pnpm verify:consumer            # 加 --skip-build 复用现有 dist/，--skip-browser 不做浏览器实测
node verify/probe.mjs --only host-window,container   # 只跑某几个场景（预览服务需已在 4180 端口）
```

playwright-core 的目录和 Chrome 的位置由命令行参数、环境变量（`MEI_PLAYWRIGHT_CORE_DIR` / `MEI_CHROME`）、`verify/local.config.json`（不进仓库）或自动探测提供（`scripts/browser-tooling.mjs`）。

它依次做：`pnpm build` → `pnpm pack` 到 `verify/vendor/` → 在 `verify/` 里 `pnpm add` 这个 tgz → `vue-tsc` → `vite build`（三个入口：接入示例页、只引按钮的 `size.html`、只引聊天的 `chat.html`）→ 体积预算（`verify/size-budget.mjs`）→ 起预览（127.0.0.1:4180）→ `verify/probe.mjs` 浏览器实测 → 关预览。任何一步失败都会非零退出。产物里留下 `verify/vendor/mei-ui-<版本>.tgz`，可以直接拿去别的项目安装。

`verify/` 的工具版本和第一个使用方对齐（vite 8.3、vue-tsc 3.3.11、TypeScript 6.0.3、vue 3.5.41）；它的 CSS 和使用方一样交给 Lightning CSS 按较老的浏览器目标压缩，`size-budget.mjs` 核对 `@property`、`color-mix()`、`oklch`、容器查询压缩后还在。

`verify/src/host.css` 是两份宿主样式：一份"故意写得很吵"的不分层规则（`button {…}`、`h1, h2 {…}`、`* { box-sizing: content-box }`），一份运营后台那种形态的 `@layer base` 元素级重置加 `<html>` 上的 `.dark`。`verify/probe.mjs` 在生产预览上核对：

1. **类型是真的**：`vue-tsc --noEmit` 零错误。消费方用 `typescript@7` 时 `vue-tsc@3.3` 起不来（TS 7 的原生编译器不兼容），用 6.x。`skipLibCheck` 保持 Vue 默认的 `true`。
2. **样式隔离**：岛外元素保持宿主样式；岛内按钮是 MeiUI 的圆角 / 主色 / 14px / `border-box`，也不吃宿主 `@layer base` 里的重置；传送到 `body` 的菜单项不被宿主的 `button` 规则带偏；`MeiUIRoot` 自己的 `box-sizing` 不被库改。
3. **浮层**：下拉 / 对话框打开、关闭；对话框里的下拉能点、焦点进得去、Esc 只关下拉；层级是 `--mei-z-index-base` 算出来的。
4. **暗色**：`MeiThemeToggle` 给 `<html>` 加 `.dark`，岛变暗、岛外的 `body` 不变；不传 `theme` 的岛跟随宿主。
5. **泛型与事件**：`MeiDataGrid` 双击编辑后 `@data-change` 的载荷回到宿主。
6. **聊天模板**：`mode="demo"` 在库外也能流式回答（思考过程、工具调用、正文）；自定义后端的思考 / 工具 / 正文逐块出现、能停止。
7. **对标 Pro 的原创件**（§17）：图表卡外壳的样式来自发布 CSS、周期切换换数字；记录表的过滤菜单传送出去不被宿主带偏、数字列按大小排序、行选择与行操作回到宿主；看板键盘移动后新顺序回到宿主；编辑器回车提交；头像的纸纹滤镜与浮动、进度走完的通知。
8. **接入场景**：暗色宿主里的 `theme="light"` 岛及其传送浮层都是浅色，主题类、主题变量、字体继承到了浮层；浅色宿主里的 `theme="dark"` 岛是暗色；受控的主题开关不改 `<html>`、不写 localStorage、不注入转场样式；`portal="#win"` 渲染进容器、`:portal="false"` 就地渲染；层级 1400、裁切溢出的宿主浮窗里，下拉 / tooltip / 对话框在浮窗之上、可点击、键盘可达，非模态对话框打开期间宿主照常可点、不被 `aria-hidden`，Esc 只关最上层；聊天外壳按容器宽度显隐侧栏与历史栏；附件上传有进度环、可移除，提交载荷带纯文本。
9. **中文**：默认岛里的可见文字、读屏文案、占位符没有英文界面文案；命令面板的占位符与空状态是中文；数字、货币、日期、相对时间是中文习惯。
10. 控制台零报错、零警告（生产构建里没有"在 MeiUIRoot 外使用"的开发期警告）。

**断言要能变红**：新增或改动断言后，至少故意改坏一处库源码（比如把 `useIslandRoot` 里的 `data-mei-theme` 去掉）确认对应的条目会失败，再改回来。

体积预算（`verify/size-budget.json`，生产构建、未压缩）：只引 `MeiButton` + `MeiUIRoot` 的入口 ≤ 200 KB；只引 `MeiAgentChat` 的入口 ≤ 450 KB（两者都不许带模型 SDK 的痕迹，前者不许带聊天代码）；MeiUI 的样式表 ≤ 380 KB。实际数字见 `pnpm verify:consumer` 的输出。

## 16. 界面文案：只写中文

MeiUI 是中文专用库。**界面文案直接写中文**，没有翻译层：上游每个模板 / 区块的 JSX 都包在 `localize(…)` 里、靠使用方挂 Provider 提供词典的那套机制，这里不存在（`useTemplateCopy` / `t()` / `MeiTemplateCopyProvider` 已经删掉，也不要为了绕过类型检查再写一个 `t` 兜底函数）。

```vue
<span>新对话</span>
<button aria-label="分享对话" title="分享对话">
{{ messageCount }} 条消息            <!-- 带插值的句子拆成"数字 + 中文" -->
添加 <code>AI_API_KEY</code>，填入任一供应商的密钥。   <!-- 行内代码前后的半句各自写中文 -->
```

规则：

- **界面上的字都是中文**：模板里的可见文字、`aria-label` / `title` / `placeholder` / `alt`、组件上 `label` / `description` / `empty-state` 这类文案属性、`withDefaults` 里的文案默认值、文案类常量、`announce()` / `toast()` 的文本、会显示到界面上的错误信息，以及**组件和模板自带的样例数据**（人名、公司名、状态值、月份星期、文件名）。
- **保留原文的**：品牌与产品名（OpenAI、Discord、GitHub…）、模型 id、供应商 id、邮箱、URL、路径、环境变量名、`MeiUI`，以及数据键 / id / value 枚举——只翻译显示用的 label，不改键、事件名、prop 名、导出名。
- **枚举值的显示**：库自己定义、会被直接渲染的值（权限模式、思考强度、日期预设……）加一张"值 → 中文标签"的映射用于显示，不改值本身。宿主传入的数据原样显示。
- **Reka UI 自带的英文读屏文案要盖掉**：NumberField 的加减按钮、Calendar / DatePicker 的翻月按钮、Slider 的 `Value` / `Minimum`、TagGroup 的 `Remove`……给组件传中文的 `aria-label` 或默认插槽内容。
- **格式化走 `useFormat()`**（`src/foundations/format`）：数字、货币、日期、相对时间不自己拼。写死 `en-US` 的 `Intl`、手写的"3 小时前"、`$` 金额、英文月份星期数组、`DD/MM/YYYY` 都不要出现。
- **写法**：中英文之间留一个空格（`AI 助手`、`30 天`），数字用半角，标点用中文全角，省略号用 `…`；第二人称用"你"；`uppercase` 类名对中文无效，不要写。
- 代码注释沿用英文，不翻译；注释里举例的界面文案可以写中文。

**检查**：`node scripts/check-copy.mjs [路径…]` 扫描 `.vue` 的模板与脚本、`.ts`，报告含英文单词的界面文案（`pnpm check:copy`，`pnpm check` 的一部分），有条目时退出码为 1。判定是启发式的：按空白切记号，纯拉丁字母、长度 ≥ 2、不在白名单（品牌、缩写、按键名、单位）里的算英文；带 `_` / `@` 的记号和路径形状的记号是标识符。个别确实是代码的英文串（方位值 `'bottom start'`、CSS 选择器）在那一行加 `<!-- check-copy:ignore -->` / `// check-copy:ignore` 跳过——**标记要用得尽可能少，不许用它跳过真正的界面文案**；品牌名 / 缩写被误报时加进脚本的白名单，而不是打标记。

新增组件或改文案后跑一遍自己负责的目录；全库必须为 0。

源码扫描有两处看不到，靠渲染后的巡检补：Reka 自带的英文读屏文案不在 MeiUI 的源码里（NumberField 的 `Increase` / `Decrease`、日历标题的 `Event Date`、色板按色值算出的 `vibrant blue`），要用中文 `aria-label` / `label` 盖掉；演示页把状态直接插值出来的调试输出（`{{ muted }}` 渲染成 `false`）也只有渲染后才看得出。`node scripts/sweep.mjs all --dark --rtl` 按渲染结果把全站再扫一遍，判定和这里是同一套（`scripts/lib/copy-words.mjs`），新增白名单两个脚本一起生效。

## 17. 对标 BoardUI Pro 的原创实现

BoardUI Pro 是商业许可，本项目**没有**许可，所以 Pro 的组件与模板既不能移植、也不能照着源码改写。MeiUI 为其中在公开文档里有记载的那一批写了**自己的实现**：行为对得上文档、外观对得上原站渲染出来的样子，代码是 MeiUI 的。

### 17.1 边界

1. **不读、不搬 Pro 的代码**。线上压缩分块、格式化过的产物都不打开，也不拿来实现。仓库里没有任何一行来自 Pro。
2. 研究依据只有两样公开可见的东西：
   - 文档页展示的**用法片段**：属性名、受控 / 非受控写法、数据结构的形状；
   - **渲染结果的度量**：尺寸、间距、圆角、边框、阴影、字号字重、令牌颜色、动画结束后的状态，以及预览区的结构轮廓（标签、角色、短文字、盒子）。度量工具只取计算后的样式，**不输出 class 属性**。
3. 代码是 MeiUI 自己的写法：组件结构、状态管理、动效实现自行设计。
4. **样例数据自己编**：不照抄原站的示例文案与数字（文档示例里出现过的数字，实现里一律换掉）。
5. API 命名尽量与文档一致（属性名不受版权保护，对使用者也更友好），同时提供 Vue 习惯的 `v-model`。
6. 文件头一句话固定写法：`Original MeiUI implementation; no upstream source was used. It matches the documented behaviour and the rendered look of BoardUI Pro's <名字>.`
7. 产物和免费层一样是 MIT，不附带 Pro 的许可限制。上游的推广卡、品牌图等营销内容一概不做。

研究材料（文档摘要、度量 JSON、截图）只留本地，不进任何仓库。

### 17.2 清单与落点

| 层 | 条目 | 落点 |
| --- | --- | --- |
| Blocks · 轨迹 | AgentProgress、TaskList、WebSearch | `src/blocks/agent-progress`、`task-list`、`web-search`；共用的逐行揭示积木在 `agent-trail`，品牌标记在 `brand-mark` |
| Blocks · 卡片 | AgentLimitsCard、Questionnaire | `src/blocks/agent-limits`、`questionnaire` |
| Blocks · composer 家族 | ComposerPanel、Composer、GlassComposer、ChatComposer、ComposerStatusBar、ModelPicker、PermissionMenu、ComposerAttachments、ContextRing | `src/blocks/composer`（ComposerLoader 是免费层的移植件） |
| Blocks · 头像与日历 | AgentAvatar（`avatar-shapes.ts`、`MeiAgentFace`）、AgentCreator、Calendar（`calendar-model.ts`） | `src/blocks/agent-avatar`、`agent-creator`、`calendar` |
| 模板共用的记录表 | `MeiRecordsTable`（搜索、过滤、排序、分页、行选择、`cell-<key>` 与 `actions` 插槽） | `src/blocks/records-table` |
| Charts | line、area、combo、earnings、steps、activity-rings、radial、sleep-score、stage-bars、funnel、bar-list、heatmap、contributions、most-active-days、radar、scatter、sankey（均为 `*-card`） | `src/charts/{series,rings,ranked,matrix,shape}`；公共外壳、周期控件、几何工具在 `src/charts/shared` |
| Templates · 后台 | Home、Finance、Marketing、Medical、Project Board、HR | `src/templates/dashboards`；共用零件：`app-shell`（外壳、页头）、people 卡、看板、提醒流、`template-data` |
| Templates · AI | AI Chat、AI Image Generation、Multi-agent Chat、AI Profile | `src/templates/ai-workspace`（工作区外壳、侧栏、生成框、占位画、头像簇、会话菜单） |

### 17.3 公共约定

- **图表卡外壳**（`MeiChartCardShell`）：标题、会滚动的数字、涨跌胶囊、右侧的周期控件、图块。周期控件由 `MeiChartRangeControl` 画，`control` 取 `dropdown`（默认）/ `segmented` / `stepper`（36px）/ `stepper-sm`（32px）/ `links`（纯文字，选中项用主色）/ `none`（不给控件，周期在别处选）。`MeiChartStepper` 可以单独用（按月翻的卡片把自己的月份放在 `control` 插槽里）。
- **每张卡都把悬停报给宿主**：标记、图块的每次悬停变化都发 `hover`（离开发 `null`），不要只在某一条路径上发。
- **"两端式"坐标**：`axis="ends"` 的折线 / 柱状图不画数值轴，只在下面写第一个和最后一个类别的名字（`end-label` 可以把最后一个换成"Today"），点从边到边铺开。
- **数据归属**：块和模板只读宿主的数据，改动一律交回去（`v-model:columns`、`update:card`、`rename`、`update-group`…）。模板里的演示常量只是默认值。
- **文案直接写中文**（§16）；带插值的句子拆开写。
- **新图标**（任何 `Ri*` 引用）之后要跑 `node scripts/prepare.mjs`，它按引用生成图标并重生成各层的 barrel。

### 17.4 原站看不出来、由我们定的几处

- **AgentCreator 的情绪环不旋转**：16 种情绪静态排成一圈、各自轻轻浮动。会转的环让按钮永远停不稳、点不中。
- **AI Profile 的活动周期**：原站的"每周 / 每月 / 每年"在保存下来的 DOM 里对应的是同一张 37 列的网格，运行时语义无从得知。MeiUI 把它定为**格子代表的时间**：Daily = 一格一天、Weekly = 一格一周、Monthly = 一格一月（`unit`），每个周期各带自己的数据。
- **AI Profile 的智能体柱状图**：一格柱子是当天干活的智能体数，标题数字是这个月干活过的智能体总数；没有哪一天会超过标题数。
- **项目看板的面板**：工单详情、创建面板、评论、Token 图在保存的 DOM 里都不存在（点了才出现）。数据结构（编号、优先级、标签、负责人、评论、按天的 Token）和面板布局是 MeiUI 自己的设计；看板上的排序、过滤只影响显示，底下的顺序不变。
- **记录表的数字排序**：列的原值是数字就按数字排，不管单元格怎么写它的格式。
- **多智能体聊天的会话菜单**：置顶、重命名、编辑群组、删除做成每行悬停出现的紧凑菜单；重命名在行内完成，编辑群组是一个小对话框。

### 17.5 验证

探针脚本放在系统临时目录下的 `mei-probes/`（库外验证的截图默认也写到这里，`--shots <目录>` 可以改），不进仓库、重启会丢；要重写时按下面的清单来。全部只访问本机演示站。

| 探针 | 覆盖 |
| --- | --- |
| `plus-templates.mjs` | 10 个整屏：外壳导航与手机抽屉、记录表的搜索 / 过滤 / 叠加 / 排序 / 翻页 / 全选 / 内联编辑 / 行操作、看板的键盘与拖动、表头控件、列菜单、创建与详情面板、评论、AI 聊天的流式回复与面板、图像生成的反馈与揭开、多智能体的菜单 / 重命名 / 群组编辑 / 消息操作 / 主题、资料页的周期与月份 |
| `plus-charts.mjs` | 17 张图：外壳、悬停换数字、周期控件、图块、各自的标记 |
| `plus-blocks.mjs` | 轨迹三件套的揭示与 `revealed`、用量卡、计划问题卡、composer 家族的提交 / 换行 / 触发器、附件队列、头像、创建器、日历 |
| `sweep.mjs` | 演示站目录里的每一页 × 浅色 / 深色 / RTL：控制台、页面异常、失败请求、横向溢出 |

截图对照用 `page-shot.mjs`。演示站左侧导航占 272px，要让模板本身按 1440 宽呈现，视口开到 1712。

### 17.6 复核时修掉的免费层缺陷

下面几条是 §17 的探针跑起来之后才暴露的，都在移植件里，与 Pro 无关：

- **通知到时不消失**：`mei-notification.vue` 的倒计时写在两个不带 `immediate` 的 `watch` 里，挂载后没有任何依赖变化，计时器和进度条动画都从未启动。现在计时器随挂载启动，进度条在它的元素出现时启动，换了时长从头计。
- **下拉 / 气泡框 / 提示的菜单项指向旧对象**：见 §10 第二条。
- **对话框里的浮层被 `aria-hidden`**：见 §10.1 第四条。
- **不要把 `MeiInputBase` 当有状态的输入框用**：它是裸字段，`value` 归外层的文本字段（`MeiTextField` / `MeiInput`）持有；在字段之外给它 `:value` + `@input`，每次重渲染它都会被清空。要用就包成 `MeiInput v-model`。
- `v-for` 里的模板 ref 会被填成数组（一行一个），要在循环里找元素就从循环外的容器往下查。

## 18. 第二轮复核：补齐演示站与移植缺口

对照 BoardUI 的 103 个文档页逐项核过一遍之后补的。仍然只读公开文档的片段和渲染结果，Pro 的源码没有读、没有搬。

### 18.1 演示站

- **工具栏**：预览 / 代码 / 并排三个视图；桌面 / 平板 / 手机三种宽度；"复制页面"。视图切换会重新挂载演示，所以演示页不要把状态存在模块作用域里。
- **代码视图**（`dev/src/demo-source.ts`）：对演示页源码做文本切分，不编译。约定是 `<div>` 根元素 + 缩进 4 个空格的 `<section>`；每个 `<section>` 到下一个 `<section>` 之前为止，小节后面同级的说明段落并入前一个小节，回到根元素的缩进就结束；小节标题取第一个 `<h2>`。带 `v-for` 的小节会渲染出多块，代码视图只有一块，标"循环小节"；没有小节的页面（整屏模板）给整页源码。源码经 `import.meta.glob('./demos/*.vue', { query: '?raw' })` 取。
- **平板 / 手机**：`dev/src/DemoFrame.vue` 用同源 iframe 承载 `#/embed/<slug>`，视口固定（768 / 390 宽，高度随窗口但不超 1024 / 844），内容在窗口里滚动。这样断点和 `100vh` 布局是真的按那个视口生效；iframe 的高度不能跟着内容走——整屏模板里有随视口高度伸缩的部分，量高度、设高度会来回抖。边框用 `ring` 画，真边框会把视口挤窄 2px。内嵌模式把 slug 锁在启动时的值上，演示里的 `#/xxx` 链接不会把它变成完整的演示站；主题靠 `localStorage` 的 `storage` 事件跟着父页面走。
- `dev/index.html` 里把 `body` 的外边距清零：库的 preflight 属于页面级规则，不随 `mei-ui.css` 发布（§3）。
- **Foundations 两页**："颜色"页的令牌表不是手抄的——`dev/vite.config.ts` 里一个演示站专用的插件从 `src/styles/theme.css` 解析出 `:root` 与 `.dark` 两套声明，经 `virtual:mei-tokens` 交给页面（`dev/src/env.d.ts` 声明了类型）。MeiUI 的运行时令牌带 `--mei-` 前缀，比上游文档多出一组"组件专用"。口音预览是一块嵌套的 `.mei-ui` 岛，11 个 accent 变量写在它的行内样式上；自定义颜色用 `color-mix` 围绕 500 生成其余十档，是 MeiUI 自己的简化做法，不是上游的算法。"字体排版"页的 52 个字号类必须以字面量出现在源码里，Tailwind 才会生成。
- **暗色页面里可以嵌浅色岛**：暗色的三条路径都带 `:not([data-mei-theme="light"])` 守卫（§3 第 9 条），`<MeiUIRoot theme="light">`（或手工写 `data-mei-theme="light"`）在暗色宿主里保持浅色，从它里面传送出去的浮层也是浅色。反过来 `theme="dark"` 在浅色页面里是暗色。"一套设计变量，两种主题"卡片上的日 / 月开关仍然切的是整站（`MeiThemeToggle appearance="segmented"`），局部预览演示强制主题的嵌套岛。唯一的限制：强制主题的岛里不要再嵌相反主题的岛，里层岛的 `dark:` 变体不生效。
- **演示站的 `App.vue` 用 `MeiUIRoot` 包整个站**：开发构建下，在 `MeiUIRoot` 外使用 MeiUI 组件会警告（`cx()` 和 `useIsland()` 各有一处检查，每个组件实例一次），手写 `class="mei-ui"` 的岛没有岛的上下文，会让站里每个组件都报一遍。

### 18.2 移植时漏掉、这次补上的

- **表单字段的 `name`**：`name` 是 `FieldProps` 里声明的 prop，`MeiInput` / `MeiTextarea` / `MeiSearchField` 没有把它绑到输入框上，于是 `MeiAuthCard` 提交出来的 `FormData` 是空的。现在显式绑定；`MeiCombobox` 与 `MeiTimeField` 的 `name` 渲染一个带值的隐藏输入（React Aria 的做法；`MeiSelect` 本来就有）。
- **`MeiCombobox` 的 `renderTag` 与函数形式的 `tagColor`**：上游文档的两个示例用到了，移植时没带过来。Vue 这边是 `#tag` 插槽（`{ id, text }`）和 `tagColor: ChipColor | ((item) => ChipColor | undefined)`。MeiUI 的组合框是插槽驱动的，没有行的数据对象，所以函数和插槽拿到的是 `{ id, text }` 而不是上游的 `item`。
- **Chat Starter 的其余部分**（`src/templates/starter/`，类名照抄）：

  | MeiUI | 上游 | 备注 |
  | --- | --- | --- |
  | `MeiStarterAppShell` | `app-shell.tsx` 的 `AppShell` | 末尾的 `ProOfferCard` 有意不要：那是站点自己的推广，不是页面骨架。上游从 URL 读 starter 的基路径和当前页，MeiUI 交给宿主：`base`、`selected`、`nav-items`；`starterSelected(path)` 给有路由的宿主用。`contained` 按 `--mei-template-preview-height` 定高。 |
  | `MeiNotificationBell` | `notification-bell.tsx` | 弹层用 `MeiPopoverTrigger` / `MeiPopover`；通知里的按钮按下了发 `action`。 |
  | `MeiCatalogTierFilter`、`MeiStarterCatalog` | `components-catalog.tsx` | 上游在卡片里渲染实时预览、框进站点的 embed 路由、加载 Pro 的预览图，这些都依赖文档站的模块，MeiUI 只移植卡片和筛选；`href-for` 决定卡片链到哪。 |
  | `starter-catalog.ts` | `docs/components-index.ts` | 数据原样，加上 MeiUI 多出来的四项（Agent Avatar、Composer、Orders Chart、HR Management），都标了 `// mei`。`tier` 仍是 BoardUI 的 `free` / `pro`：`free` = 从免费层移植，`pro` = MeiUI 的原创实现。 |
  | `starter-nav.ts` | `starter-notifications.ts`、`STARTER_SITE_PREFIX` | 导航 `starterNav` 已经随 `MeiAgentChat` 导出，不重复一份。 |
  | `MeiStarterDashboardPage`、`MeiStarterComponentsPage`、`MeiStarterLoginPage`、`MeiStarterSignupPage` | `app/dashboard|components|login|signup/page.tsx` | 注册页的七张图是上游 `public/carousel/` 里的，路径原样；图不随包发布，也不入库（见 `.gitignore`）。 |

- **Medical 零件**（`src/templates/medical/`）：`MeiPatientInfoCard`、`MeiImportantAlertsCard`、`MeiWeekRangePill`、`medical-data.ts`，类名照抄。上游三块都是固定内容；MeiUI 让病人卡的 `name` / `details` 和提醒流的 `title` / `kinds` 可以换，其余不变。`hash` 和 `MONTHS` 与 charts 的同名导出冲突，留在文件里不导出，`YEAR` 以 `MEDICAL_YEAR` 导出。医疗整屏（原创）改用这两块卡：默认病人换成上游的那位，原来的 `alerts` prop 与 `alert` 事件去掉；自写的 `MeiTemplateAlerts` 保留，作为通用的数据驱动列表。
- **`WeekRangePill` 的交互判定**：上游看有没有传 `onPrev` / `onNext`；Vue 里监听器如果写进 `defineEmits` 就不会出现在 `attrs` 里，所以这两个不声明成 emits，直接从 `attrs.onPrev` / `attrs.onNext` 读。

### 18.3 对齐 Pro 的三处用法（原创实现）

- **`MeiModelPicker` 的快速搜索**：标题旁的 ⌘K 提示（Windows / Linux 显示 Ctrl K）或面板打开时的快捷键把标题变成输入框，过滤所有供应商的名单，每条带供应商标记，选中后导轨落到那个供应商；Esc 回到标题并把焦点交还给提示按钮；触发器上按快捷键直接开在搜索上。
- **`MeiAgentAvatar` 的 `config`**：`foldShape`（`stack` 默认 / `slender` / `fan` / `corner`，决定底纸怎么错开）、`foldDepth`（0–30，按比例缩放错开的距离和转角，0 是完全对齐）、`lookAt`（`center` 默认 / `wander` 两只眼睛各自游移 / `follow` 跟着指针）。`FOLD_CONFIG` 是默认值，`foldLayers()` 给出每张底纸的 SVG transform。上游文档只出现了 `slender` / `15` / `wander` 三个取值和"wandering eyes"这句话，其余取值和算法是 MeiUI 定的。
- **`MeiMultiAgentChat` 的 `respond`**：`respond(agent, thread, signal)` 对会话里每个应答的智能体各调一次，返回或 resolve 回复文本；Stop 中止 `signal`，抛错以 `error` 事件交回并结束这一轮。不传 `respond` 时组件不替宿主跑，`messages` / `composing` 仍可完全由宿主控制；两种写法下都支持 `v-model:messages` / `v-model:composing`。

### 18.4 踩到的坑

- `withDefaults` 的默认值工厂在 setup 期间求值，引用 `<script setup>` 里后声明的 `const` 会踩到暂时性死区：这种常量放到普通的 `<script>` 里。
- 用快捷键从触发器打开面板并直接进入搜索时，`watch(open)` 会在打开后把面板重置回标题，把刚置上的搜索态冲掉。用一个"打开时进搜索"的标记让重置逻辑自己处理。
- 同一页挂了多个 `MeiToaster` 时只有最先挂载的那个画。演示"位置"的小节只能摆静态卡片。
- 演示页加了带输入框的小节之后，"页面上最后一个 textbox"不再是对话输入框。探针要把范围限定到模板所在的小节。
- 上一页留下的指针位置可能正好悬停在新页的某一行上（带出提示），计数类的断言会多一个元素：换页后先把指针移到 (0, 0)。
- 演示页新加的小节里用了组件要记得导入——巡检靠 `[Vue warn]: Failed to resolve component` 抓到过一次。
- Mimosa 的钩子会把一条带 `>` 样式片段的只读 `grep` 当成写源码拦下来：拆成几条朴素的只读命令即可，不要绕。

### 18.5 验证

| 探针 | 覆盖 |
| --- | --- |
| `check-site.mjs` | 工具栏：三种视图、代码块数与预览小节数一致、复制页面与源码逐字符相同、iframe 视口 390 / 768、内嵌模式不变成完整演示站、主题同步、整屏模板退回整页源码 |
| `check-color.mjs` | 颜色页：全站明暗切换、强制暗色的嵌套岛、八种口音预设、自定义颜色、Reset、复制出 11 个变量、七组令牌表 |
| `check-typography.mjs` | 字体排版页：52 个样例的实际字号 / 行高 / 字重 / 字距与 `typography.css` 的声明一致 |
| `check-pro-api.mjs` | 模型选择器的快速搜索（提示、过滤、供应商标记、空状态、Esc、快捷键、跨供应商选中）、头像 `config` 的四种折法与三种目光、`respond` 的一轮对话与 Stop |
| `check-starter.mjs` | Starter 外壳与抽屉、铃铛与通知中心、目录页的筛选与跳转、登录 / 注册页的提交与轮播、窄屏 |
| `check-medical.mjs` | 病人卡、提醒流的周标签 / 计数 / 日期 / 行数 |
| `sweep.mjs` | 现在读 `dev/src/demos/` 下的真实文件，不再读目录元数据（之前有 7 个元数据里有、文件不存在的条目） |

库外验证（§15）加了六项：表单 `name` 进 `FormData`、模型选择器的搜索提示、头像折法、病人卡与提醒流在发布 CSS 下的尺寸和颜色、起步外壳的 `contained` 高度与默认操作区。

## 19. 岛、主题与传送：`MeiUIRoot` 的接入约定

MeiUI 会被嵌进别人的页面和窗口里（运营后台的全局 AI 助手是第一个：固定定位、层级 1400、裁切溢出的浮窗，纯浅色，而宿主可能整页是暗色）。所以岛不只是一个带 `.mei-ui` 类的元素，它还带着几样要让传送出去的浮层继承的东西。这些都在 `src/aria/island.ts` 的 `IslandContextValue` 里，由 `MeiUIRoot` 提供、`useIslandRoot()` 消费：

| `MeiUIRoot` 的 prop | 岛根上落到哪里 | 传送到浮层的是什么 |
| --- | --- | --- |
| `theme`（`light` / `dark` / `auto` / 不传） | `data-mei-theme`，为 `dark` 时再加 `dark` 类 | `data-mei-theme` 与 `dark` 类。不传是 `null`：跟随页面，浮层也跟随 |
| `theme-class` | 类名 | 同一个类名 |
| `theme-vars` | 行内 `style` | 同一份行内变量（行内，所以压得过样式表里的默认值，不受加载顺序影响） |
| `font="inherit"` | `data-mei-font="inherit"`（样式表里把 `--font-sans` 指回 `inherit`） | 同一个属性 |
| `portal` | 决定 `<Teleport>` / Reka `*Portal` 的目标（`usePortalTarget()` / `useRekaPortal()`），`false` 时岛根自己加 `relative` | — |
| `locale` / `currency` | 方向 provider 的 `locale`；`useFormat()` 读 | — |
| （层叠）`--mei-z-index-base` | 经 `theme-vars` 设置，或样式表默认 100 | 四个层级变量都在 `.mei-ui` 上按它计算，浮层根自己也是 `.mei-ui` |

几条约定：

- **不要直接读 `island.theme` 自己拼 `dark` 类**。`useIslandRoot()` 给出的 `class` / `data` / `style` 就是传送根需要的全部；漏一样，浮层就和岛不一样了。
- **传送目标不写死**。`<Teleport to="body">` 和不带 `to` 的 Reka Portal 都要改成读岛（`MeiFloatingPanel`、通知视口、`MeiDialogSurface`、右键菜单、命令面板已经改好）。宿主的窗体是 `overflow: hidden` 又是容器查询容器时，传送到 `<body>` 的浮层会脱离窗体的层叠上下文，就地渲染又会被裁切——所以两种都要能选。
- **整页级遮罩只由 `MeiDialogSurface` 写**（`fixed inset-x-0 top-0 h-(--visual-viewport-height)`）；浮层进了宿主的容器后它自己换成 `absolute inset-0 h-full`，调用方只管布局（居中、靠边）。
- **对话框默认模态**。模态是整页行为（`<body>` 禁点、其余内容 `aria-hidden`、焦点圈定），在宿主的窗口里通常不是想要的：`MeiModal` / `MeiDrawer` / `MeiModalTrigger` / `MeiCommandPalette` 都有 `modal` 属性，false 时交给 Reka 的 `DialogRoot`。`MeiModalTrigger` 拥有 `DialogRoot`，`modal` 设在触发器或 `MeiModal` 上都行（§10.2）。非模态的遮罩只盖岛所在的容器（`portal` 指向的容器，或就地渲染时的岛根）。
- **`MeiThemeToggle` 的受控模式**：传 `v-model` 就只上报点击。非受控时它写 `<html>` 的 `.dark` 和 localStorage 的 `mei-ui:theme`——宿主有自己的主题系统时两套偏好会打架，必须用受控写法。`theme-mode.ts` 不在模块加载时读 DOM（惰性到第一次 `useThemeMode()` / `applyTheme()`），否则会拖累 SSR 和首屏。
- **在 `MeiUIRoot` 外使用要能被发现**：`useIsland()` 拿不到上下文、`cx()` 在组件实例里找不到岛的 provide，开发构建下都会 `console.warn`（每个实例一次）。生产构建里这两处是死代码。演示站、验证工程都必须用 `MeiUIRoot` 包住，不要手写 `class="mei-ui"`。
- **新写一个传送根**时照 `mei-floating-panel.vue` 的样子：`<Teleport :to="portal.to" :disabled="portal.disabled" :defer="portal.defer">` + `class="mei-ui mei-island"` + `v-bind="{ ...restAttrs, ...island.data.value }"` + `:class="island.class.value"` + `:style` 里并入 `island.style.value`。改完在 `verify/src/App.vue` 的对应场景里加断言（§15）。

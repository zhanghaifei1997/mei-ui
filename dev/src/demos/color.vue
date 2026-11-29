<script setup lang="ts">
import { computed, defineComponent, h, ref } from 'vue';
import {
  MeiButton,
  MeiCheckbox,
  MeiInput,
  MeiLinkButton,
  MeiRadio,
  MeiRadioGroup,
  MeiSlider,
  MeiSwitch,
  MeiThemeToggle,
  RiArrowRightLine,
  RiFileCopyLine,
  RiHomeLine,
  RiRestartLine,
  toast,
} from '@mei/ui';
import themeTokens from 'virtual:mei-tokens';

/** 行内代码片段：说明文字里的令牌名 */
const Code = defineComponent({
  name: 'DemoCode',
  setup(_, { slots }) {
    return () => h('code', { class: 'rounded-md bg-background-secondary-default px-1.5 py-0.5 font-mono text-[13px] text-text-primary' }, slots.default?.());
  },
});

/* ---------- 令牌表：直接读 theme.css 的声明 ---------- */

interface TokenRow {
  /** 不带 `--color-` 前缀的名字，例如 text-primary */
  name: string;
  /** 运行时的变量名 */
  token: string;
  /** 库源码里常用它的那一类 Tailwind 工具类 */
  utility: string;
  /** 浅色、深色下声明的写法（基元名） */
  light: string;
  dark: string;
}

const GROUPS: { title: string; description: string; match: (name: string) => boolean }[] = [
  {
    title: '前景',
    description: '图标与反色内容的填充——画在不承载文字的表面上的东西，以及禁用态。',
    match: (name) => name.startsWith('foreground-') || name.endsWith('-disabled-foreground'),
  },
  {
    title: '文字',
    description: '文字层级：text-primary 用于标题和键值，text-secondary 用于辅助文案，text-tertiary 用于提示，以及占位、禁用和错误状态。',
    match: (name) => name.startsWith('text-') || name === 'input-disabled-text',
  },
  {
    title: '背景',
    description: '表面填充。最外层画布、第一、二、三、四层嵌套表面及其交互状态。',
    match: (name) =>
      name.startsWith('background-') ||
      name === 'input-disabled-background' ||
      name === 'avatar-neutral-background' ||
      name === 'segmented-control-background' ||
      name.startsWith('theme-toggle-sidebar-'),
  },
  {
    title: '边框',
    description: '描边与分隔线：按钮、复选框、表格、卡片容器，以及键盘聚焦环。',
    match: (name) => name.startsWith('border-') || name.startsWith('separator-') || name.endsWith('-border'),
  },
  {
    title: '图表',
    description: '图表共用的中性色与分类色板：chart-track 是条形和圆环背后的轨道，chart-cursor 是悬停参考线，编号色成对给出基础色与加深一档的悬停色。',
    match: (name) => name.startsWith('chart-'),
  },
  {
    title: '状态',
    description: '成功、通知、幽灵按钮、徽标、表格状态标签与状态点光晕。',
    match: (name) => /^(state-|button-ghost-|notification-|badge-|team-menu-|tab-count-|status-|pill-tab-)/.test(name),
  },
  {
    title: '组件专用',
    description: '只服务于某一个组件的令牌：票据详情、项目看板空状态、文件上传、开关滑块、快捷键、文档站、日期区间、日历事件、输入框编辑器与问卷等。',
    match: () => true,
  },
];

/** 从令牌名推断库源码里常用的工具类前缀（text- / bg- / border-） */
const utilityOf = (name: string) => {
  if (name === 'text-placeholder') return 'placeholder:text-text-placeholder';
  if (name === 'border-focus-ring') return 'ring-border-focus-ring';
  if (name.startsWith('border-') || name.startsWith('separator-') || name.endsWith('-border')) return `border-${name}`;
  if (name.startsWith('foreground-') || name.startsWith('text-') || /-(foreground|text|title|time|accent)$/.test(name)) return `text-${name}`;
  return `bg-${name}`;
};

/** `var(--color-neutral-950)` → `neutral-950`；color-mix 等表达式保留，只去掉变量包装 */
const pretty = (value: string | undefined) => (value ?? '').replace(/var\(--color-([a-z0-9-]+)\)/g, '$1');

const tokenGroups = computed(() => {
  const names = Object.keys(themeTokens.light)
    .filter((key) => key.startsWith('--color-'))
    .map((key) => key.slice('--color-'.length));
  const claimed = new Set<string>();
  return GROUPS.map((group) => {
    const rows: TokenRow[] = [];
    for (const name of names) {
      if (claimed.has(name) || !group.match(name)) continue;
      claimed.add(name);
      rows.push({
        name,
        token: `--mei-color-${name}`,
        utility: utilityOf(name),
        light: pretty(themeTokens.light[`--color-${name}`]),
        dark: pretty(themeTokens.dark[`--color-${name}`]),
      });
    }
    return { ...group, rows };
  }).filter((group) => group.rows.length > 0);
});
const tokenCount = computed(() => tokenGroups.value.reduce((sum, group) => sum + group.rows.length, 0));

/* ---------- 一套设计变量，两种主题 ---------- */

const plan = ref('pro');

/* ---------- 一种口音，每一个 CTA ---------- */

const PRESETS = [
  { id: 'blue', label: '蓝色' },
  { id: 'violet', label: '紫色' },
  { id: 'pink', label: '粉色' },
  { id: 'red', label: '红色' },
  { id: 'amber', label: '琥珀色' },
  { id: 'emerald', label: '翠绿色' },
  { id: 'cyan', label: '青色' },
  { id: 'indigo', label: '靛蓝色' },
] as const;
type Preset = (typeof PRESETS)[number]['id'];
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
/** 自定义颜色围绕 accent-500 生成其余十档：往上是逐档压黑，往下是逐档提白（百分数，不带 % 号） */
const DARKER: Record<number, string> = { 600: '86', 700: '70', 800: '54', 900: '38', 950: '24' };
const LIGHTER: Record<number, string> = { 400: '86', 300: '70', 200: '52', 100: '30', 50: '14' };

const preset = ref<Preset | null>('blue');
const custom = ref('#0ea5e9');

const isCustom = computed(() => preset.value === null);
const presetLabel = computed(() => PRESETS.find((entry) => entry.id === preset.value)?.label ?? '');

/** 每一档口音的取值：预设取色板里同名的一档，自定义颜色用 color-mix 围绕 500 生成 */
const accentValue = (step: number): string => {
  if (preset.value) return `var(--mei-color-${preset.value}-${step})`;
  if (step === 500) return custom.value;
  return step > 500
    ? `color-mix(in oklab, var(--mei-color-accent-500) ${DARKER[step]}%, black)`
    : `color-mix(in oklab, var(--mei-color-accent-500) ${LIGHTER[step]}%, white)`;
};
const accentStyle = computed(() =>
  Object.fromEntries(STEPS.map((step) => [`--mei-color-accent-${step}`, accentValue(step)])),
);

/** 预览岛：从这里读出预设色板每一档的真实取值 */
const island = ref<HTMLElement | null>(null);
const onCustomInput = () => {
  preset.value = null;
};
const resetAccent = () => {
  preset.value = 'blue';
};

/** 复制出去的覆盖片段：预设写成解析后的具体颜色，自定义写成 color-mix 配方 */
const accentCss = () => {
  const resolved = island.value ? getComputedStyle(island.value) : null;
  return [
    '/* 贴在引入 @mei/ui/styles.css 之后 */',
    '.mei-ui {',
    ...STEPS.map((step) => {
      const value = preset.value ? resolved?.getPropertyValue(`--mei-color-${preset.value}-${step}`).trim() || accentValue(step) : accentValue(step);
      return `  --mei-color-accent-${step}: ${value};`;
    }),
    '}',
    '',
  ].join('\n');
};
const copyAccentCss = async () => {
  try {
    await navigator.clipboard.writeText(accentCss());
    toast('已复制 11 个口音变量的覆盖', { duration: 1600 });
  } catch {
    toast('复制失败：浏览器没有授予剪贴板权限', { duration: 1600 });
  }
};
</script>

<template>
  <div class="flex flex-col gap-12">
    <section class="flex flex-col gap-3">
      <h2 class="text-title-2-medium text-text-primary">系统如何运作</h2>
      <div class="flex max-w-3xl flex-col gap-3 text-body-regular text-text-secondary">
        <p>
          颜色分两层。<strong class="font-medium text-text-primary">基元</strong> 是原始调色板——Tailwind v4 的 OKLCH 色阶（<!-- check-copy:ignore -->
          <Code>neutral-500</Code>、<Code>blue-500</Code>……）加上几档微调，定义在 <Code>src/styles/theme.css</Code> 的
          <Code>@theme</Code> 块里。<strong class="font-medium text-text-primary">语义变量</strong> 在它之上，描述的是用途而不是外观：<!-- check-copy:ignore -->
          <Code>--mei-color-text-secondary</Code> 的意思是「辅助文字」，而不是「neutral-500」。
        </p>
        <p>
          组件只消费语义层。编译后的 <Code>@mei/ui/styles.css</Code> 给每个变量加上 <Code>--mei-</Code> 前缀并限定在
          <Code>.mei-ui</Code> 之内，所以不会和宿主页面的变量撞名；暗色值落在暗色宿主之内的 <Code>.mei-ui</Code> 上——给
          <Code>&lt;html&gt;</Code> 加 <Code>.dark</Code>，或者让任意祖先带 <Code>data-mei-theme="dark"</Code>——所有组件随之切换，<!-- check-copy:ignore -->
          组件自己不需要写 <Code>dark:</Code> 覆盖。
        </p>
        <p>
          下面的表格直接从 <Code>theme.css</Code> 解析而来（共 {{ tokenCount }} 个颜色令牌）。「令牌」一列是运行时的变量名，在自己项目的
          CSS 里写 <Code>var(--mei-color-…)</Code> 取到的就是组件正在用的那个颜色。
        </p>
      </div>
    </section>

    <section class="overflow-hidden rounded-2xl border border-border-component-detail-container bg-background-primary-default">
      <div class="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
        <div class="max-w-lg">
          <h2 class="text-title-2-medium text-text-primary">一套设计变量，两种主题</h2>
          <p class="mt-1.5 text-body-regular text-text-secondary">
            给 <Code>&lt;html&gt;</Code> 加上 <Code>.dark</Code>。同一批语义变量被重新映射，所以每个组件都会跟着变——右上角的开关切换的是整个演示站。<!-- check-copy:ignore -->
          </p>
        </div>
        <MeiThemeToggle appearance="segmented" />
      </div>

      <div class="grid border-t border-separator-border sm:grid-cols-3">
        <div class="p-4 sm:border-e sm:border-separator-border sm:p-5">
          <span class="text-caption-1-semibold text-text-tertiary">01</span>
          <h3 class="mt-2 text-body-medium text-text-primary">每个主题各映射一次</h3>
          <p class="mt-1 text-sm leading-5 text-text-secondary">
            浅色值写在 <Code>:root</Code> 规则里，暗色值写在 <Code>.dark</Code> 规则里，变量名不变。<!-- check-copy:ignore -->
          </p>
        </div>
        <div class="border-t border-separator-border p-4 sm:border-e sm:border-t-0 sm:p-5">
          <span class="text-caption-1-semibold text-text-tertiary">02</span>
          <h3 class="mt-2 text-body-medium text-text-primary">只用语义颜色</h3>
          <p class="mt-1 text-sm leading-5 text-text-secondary">
            组件里写的是 <Code>bg-background-primary-default</Code> 这样的令牌，从不直接写基元色。<!-- check-copy:ignore -->
          </p>
        </div>
        <div class="border-t border-separator-border p-4 sm:border-t-0 sm:p-5">
          <span class="text-caption-1-semibold text-text-tertiary">03</span>
          <h3 class="mt-2 text-body-medium text-text-primary">保持集中</h3>
          <p class="mt-1 text-sm leading-5 text-text-secondary">
            组件里没有逐个的 <Code>dark:</Code> 覆盖，换主题时改动只发生在一处。<!-- check-copy:ignore -->
          </p>
        </div>
      </div>

      <!-- 局部暗色岛：自己就是一个 .mei-ui，带上 data-mei-theme="dark" 之后，浅色页面里也只有它是暗的 -->
      <div class="mei-ui border-t border-separator-border bg-background-primary-default" data-mei-theme="dark">
        <div class="flex flex-wrap items-center gap-x-6 gap-y-4 p-4 sm:p-5">
          <MeiButton size="small">新建项目</MeiButton>
          <MeiButton variant="secondary" size="small">筛选</MeiButton>
          <MeiButton variant="ghost" size="small">幽灵</MeiButton>
          <MeiCheckbox default-selected>记住我</MeiCheckbox>
          <MeiSwitch default-selected>自动同步</MeiSwitch>
          <MeiRadioGroup v-model="plan" aria-label="套餐" class="gap-3">
            <MeiRadio value="pro">专业版</MeiRadio>
          </MeiRadioGroup>
          <div class="w-full max-w-[220px]">
            <MeiInput placeholder="搜索项目" aria-label="搜索项目" />
          </div>
        </div>
      </div>

      <div class="flex flex-col gap-3 border-t border-separator-border bg-background-secondary-default px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p class="text-sm text-text-secondary">
          上面最后一行是一块强制暗色的岛：<Code>&lt;div class="mei-ui" data-mei-theme="dark"&gt;</Code>。反过来（暗色页面里嵌一块浅色岛）不支持。<!-- check-copy:ignore -->
        </p>
        <a
          class="group inline-flex w-fit items-center gap-1.5 text-sm font-medium text-accent-500 hover:text-accent-600"
          href="#/theme-toggle"
        >
          查看主题切换组件
          <RiArrowRightLine class="size-4" />
        </a>
      </div>
    </section>

    <section class="overflow-hidden rounded-2xl border border-border-component-detail-container bg-background-primary-default">
      <div class="flex flex-col gap-5 p-5 sm:p-6">
        <div class="max-w-lg">
          <h2 class="text-title-2-medium text-text-primary">一种口音，每一处主操作</h2>
          <p class="mt-1.5 text-body-regular text-text-secondary">
            每个交互表面——主按钮渐变、幽灵按钮、链接按钮、复选框、单选框、开关、滑块、选项卡、选中的侧边栏项、聚焦环、日期区间——都读同一组
            <Code>--mei-color-accent-50…950</Code>，默认是蓝色。选一种色相（或完全自定义的颜色），预览会实时换色；图表色和状态色刻意不动。
          </p>
          <p class="mt-1.5 text-body-regular text-text-secondary">
            自定义颜色落在 <Code>--mei-color-accent-500</Code> 上：主按钮的渐变从这一档开始，聚焦环也用它，其余十档围绕它生成。按钮上叠的是白色文字，
            所以请选足够深、让文字清晰可读的颜色。
          </p>
        </div>

        <!-- 预览岛：口音的 11 个变量写在这一个元素上 -->
        <div
          ref="island"
          class="mei-ui flex flex-wrap items-center gap-x-6 gap-y-4 rounded-xl border border-border-button-default bg-background-primary-default p-4"
          :style="accentStyle"
        >
          <MeiButton>新建项目</MeiButton>
          <MeiButton variant="ghost">幽灵</MeiButton>
          <MeiLinkButton :trailing-icon="RiArrowRightLine">了解更多</MeiLinkButton>
          <MeiCheckbox default-selected>记住我</MeiCheckbox>
          <MeiSwitch default-selected>自动同步</MeiSwitch>
          <div class="w-full max-w-[200px]">
            <MeiSlider :default-value="62" thumb-label="音量" />
          </div>
          <button type="button" class="flex items-center gap-2 rounded-2lg bg-button-ghost-background px-3 py-2 text-body-medium text-button-ghost-foreground">
            <RiHomeLine class="size-5" />
            仪表盘
          </button>
          <!-- 键盘聚焦环：平时只在键盘聚焦时出现，这里常驻以便看清它跟着口音走 -->
          <span class="inline-flex rounded-2lg ring-2 ring-border-focus-ring ring-offset-2 ring-offset-background-primary-default">
            <MeiButton variant="secondary">聚焦态</MeiButton>
          </span>
          <span class="inline-flex rounded-full bg-badge-new-background px-2 py-0.5 text-caption-1-semibold text-badge-new-text">新</span>
        </div>

        <div class="flex flex-wrap items-center gap-4">
          <div class="flex flex-wrap items-center gap-2" role="group" aria-label="预设口音">
            <button
              v-for="entry in PRESETS"
              :key="entry.id"
              type="button"
              :aria-label="`${entry.label}口音`"
              :aria-pressed="preset === entry.id"
              :title="entry.label"
              class="size-10 cursor-pointer rounded-full outline-none transition-transform duration-150 ease-out hover:scale-110 focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-offset-2"
              :style="{ background: `radial-gradient(closest-side circle at 50% 50%, var(--mei-color-${entry.id}-400) 0%, var(--mei-color-${entry.id}-700) 100%)` }"
              @click="preset = entry.id"
            />
          </div>
          <span aria-hidden="true" class="h-5 w-px bg-separator-border" />
          <label
            class="relative block size-10 cursor-pointer overflow-hidden rounded-full outline-none transition-transform duration-150 ease-out hover:scale-110 focus-within:ring-2 focus-within:ring-border-focus-ring focus-within:ring-offset-2"
            :style="{
              background: isCustom
                ? `radial-gradient(closest-side circle at 50% 50%, ${custom} 0%, color-mix(in oklab, ${custom} 60%, black) 100%)`
                : 'conic-gradient(from 0deg, #f87171, #fbbf24, #a3e635, #34d399, #22d3ee, #60a5fa, #a78bfa, #f472b6, #f87171)',
            }"
          >
            <input v-model="custom" type="color" aria-label="自定义颜色" title="自定义颜色" class="absolute inset-0 size-full cursor-pointer opacity-0" @input="onCustomInput" />
          </label>
          <button
            type="button"
            class="flex cursor-pointer items-center gap-1 rounded-md px-1 py-0.5 text-caption-1-medium text-text-tertiary transition-colors hover:text-text-primary"
            @click="resetAccent"
          >
            <RiRestartLine class="size-3.5" />
            重置
          </button>
        </div>
      </div>

      <div class="flex flex-col gap-3 border-t border-separator-border bg-background-secondary-default px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p class="text-sm text-text-secondary">
          当前：{{ preset ? `预设 ${presetLabel}` : `自定义 ${custom}` }}。把 11 个口音变量的覆盖贴到引入 <Code>@mei/ui/styles.css</Code> 之后即可换色。
        </p>
        <div class="flex items-center gap-4">
          <button
            type="button"
            class="flex cursor-pointer items-center justify-center gap-1.5 rounded-2lg border border-border-button-default px-2 py-1.5 text-caption-1-medium text-text-secondary transition-colors hover:bg-background-primary-hover hover:text-text-primary"
            @click="copyAccentCss"
          >
            <RiFileCopyLine class="size-4" />
            复制覆盖 CSS
          </button>
        </div>
      </div>
    </section>

    <section v-for="group in tokenGroups" :key="group.title" class="flex flex-col gap-3">
      <div class="flex flex-col gap-1">
        <h2 class="text-title-2-medium text-text-primary">{{ group.title }}</h2>
        <p class="max-w-2xl text-body-regular text-text-secondary">{{ group.description }}</p>
      </div>
      <div class="overflow-x-auto rounded-xl border border-border-button-default">
        <div class="min-w-[720px]">
          <div class="grid grid-cols-[40px_1.2fr_1fr_0.65fr_0.65fr] items-center gap-4 border-b border-separator-border px-4 py-2.5">
            <span aria-hidden="true" class="text-caption-1-semibold tracking-wide text-text-tertiary uppercase" />
            <span class="text-caption-1-semibold tracking-wide text-text-tertiary uppercase">令牌</span>
            <span class="text-caption-1-semibold tracking-wide text-text-tertiary uppercase">常用工具类</span>
            <span class="text-caption-1-semibold tracking-wide text-text-tertiary uppercase">浅色</span>
            <span class="text-caption-1-semibold tracking-wide text-text-tertiary uppercase">深色</span>
          </div>
          <div
            v-for="row in group.rows"
            :key="row.name"
            class="grid grid-cols-[40px_1.2fr_1fr_0.65fr_0.65fr] items-center gap-4 border-b border-separator-border px-4 py-3 last:border-b-0"
          >
            <span
              aria-hidden="true"
              class="inline-block size-6 shrink-0 rounded-md border border-border-button-default"
              :style="{ backgroundColor: `var(${row.token})` }"
            />
            <code class="min-w-0 truncate font-mono text-[13px] text-text-primary" :title="row.token">{{ row.token }}</code>
            <code class="min-w-0 truncate font-mono text-[13px] text-text-secondary" :title="row.utility">{{ row.utility }}</code>
            <code class="min-w-0 truncate font-mono text-[13px] text-text-secondary" :title="row.light">{{ row.light }}</code>
            <code class="min-w-0 truncate font-mono text-[13px] text-text-secondary" :title="row.dark">{{ row.dark || '同浅色' }}</code>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

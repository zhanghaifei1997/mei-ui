<script setup lang="ts">
import { defineComponent, h } from 'vue';
import { useFormat } from '@mei/ui';

/** 行内代码片段：说明文字里的类名 */
const Code = defineComponent({
  name: 'DemoCode',
  setup(_, { slots }) {
    return () => h('code', { class: 'rounded-md bg-background-secondary-default px-1.5 py-0.5 font-mono text-[13px] text-text-primary' }, slots.default?.());
  },
});

/**
 * 十三个字号系列 × 四种字重。类名全部写成字面量：Tailwind 按字面量收集类名，动态拼出来的不会生成。
 * size 一列与 src/styles/typography.css 里 @theme 的声明一致；prefix 是这一系列类名的前缀。
 */
const FAMILIES: { title: string; prefix: string; size: string; description: string; classes: string[] }[] = [
  {
    title: '大标题',
    prefix: 'text-large-title',
    size: '64px / 80px',
    description: '数字大屏与营销页的巨型标题。',
    classes: ['text-large-title-regular', 'text-large-title-medium', 'text-large-title-semibold', 'text-large-title-bold'],
  },
  {
    title: '显示 1',
    prefix: 'text-display-1',
    size: '56px / 72px',
    description: '整页主视觉标题。',
    classes: ['text-display-1-regular', 'text-display-1-medium', 'text-display-1-semibold', 'text-display-1-bold'],
  },
  {
    title: '显示 2',
    prefix: 'text-display-2',
    size: '48px / 64px',
    description: '大区块的标题。',
    classes: ['text-display-2-regular', 'text-display-2-medium', 'text-display-2-semibold', 'text-display-2-bold'],
  },
  {
    title: '显示 3',
    prefix: 'text-display-3',
    size: '40px / 54px',
    description: '页面级标题。',
    classes: ['text-display-3-regular', 'text-display-3-medium', 'text-display-3-semibold', 'text-display-3-bold'],
  },
  {
    title: '显示 4',
    prefix: 'text-display-4',
    size: '32px / 44px',
    description: '弹层与分区的标题。',
    classes: ['text-display-4-regular', 'text-display-4-medium', 'text-display-4-semibold', 'text-display-4-bold'],
  },
  {
    title: '标题 1',
    prefix: 'text-title-1',
    size: '24px / 34px',
    description: '页面里最大的一级标题。',
    classes: ['text-title-1-regular', 'text-title-1-medium', 'text-title-1-semibold', 'text-title-1-bold'],
  },
  {
    title: '标题 2',
    prefix: 'text-title-2',
    size: '20px / 26px',
    description: '卡片与区块的标题。',
    classes: ['text-title-2-regular', 'text-title-2-medium', 'text-title-2-semibold', 'text-title-2-bold'],
  },
  {
    title: '标题 3',
    prefix: 'text-title-3',
    size: '18px / 24–26px',
    description: '小卡片、列表项的标题；中等字重及以上行高是 26px。',
    classes: ['text-title-3-regular', 'text-title-3-medium', 'text-title-3-semibold', 'text-title-3-bold'],
  },
  {
    title: '列标题',
    prefix: 'text-headline',
    size: '16px / 22px',
    description: '紧凑的行内标题与强调文本。',
    classes: ['text-headline-regular', 'text-headline-medium', 'text-headline-semibold', 'text-headline-bold'],
  },
  {
    title: '正文',
    prefix: 'text-body',
    size: '14px / 20px',
    description: '默认正文。',
    classes: ['text-body-regular', 'text-body-medium', 'text-body-semibold', 'text-body-bold'],
  },
  {
    title: '正文 2',
    prefix: 'text-body-2',
    size: '13px / 18px',
    description: '表格、工具栏等紧凑区域里的正文。',
    classes: ['text-body-2-regular', 'text-body-2-medium', 'text-body-2-semibold', 'text-body-2-bold'],
  },
  {
    title: '说明文字 1',
    prefix: 'text-caption-1',
    size: '12px / 16px · 字距 0.15px',
    description: '说明、标签、时间戳。',
    classes: ['text-caption-1-regular', 'text-caption-1-medium', 'text-caption-1-semibold', 'text-caption-1-bold'],
  },
  {
    title: '说明文字 2',
    prefix: 'text-caption-2',
    size: '11px / 15px · 字距 0.2px',
    description: '徽标与极小的注释。',
    classes: ['text-caption-2-regular', 'text-caption-2-medium', 'text-caption-2-semibold', 'text-caption-2-bold'],
  },
];

const WEIGHT_LABELS: Record<string, string> = {
  regular: '常规 · 400',
  medium: '中等 · 500',
  semibold: '半粗 · 600',
  bold: '粗体 · 700',
};

const rowsOf = (family: (typeof FAMILIES)[number]) =>
  family.classes.map((cls) => {
    const weight = cls.slice(cls.lastIndexOf('-') + 1);
    return { cls, label: WEIGHT_LABELS[weight] ?? weight };
  });

// 典型搭配里的示例金额：走岛的货币格式，不带小数
const format = useFormat();
const revenue = format.currency(128420, { maximumFractionDigits: 0 });
</script>

<template>
  <div class="flex flex-col gap-12">
    <section class="flex flex-col gap-3">
      <h2 class="text-title-2-medium text-text-primary">系统如何运作</h2>
      <div class="flex max-w-3xl flex-col gap-3 text-body-regular text-text-secondary">
        <p>
          每种风格都是一个复合工具类，一次设好字号、行高、字距和字重，定义在 <Code>src/styles/typography.css</Code>。
          <!-- check-copy:ignore -->
          例如 <Code>text-body-medium</Code>：不需要手动去拼 <Code>text-sm</Code>、<Code>font-medium</Code> 和 <Code>leading-5</Code>——一个类就保证与 Figma 文本样式完全一致的度量。
        </p>
        <p>
          命名是 <Code>text-{系列}-{字重}</Code>，13 个系列 × 4 种字重（常规 400、中等 500、半粗 600、粗体 700）。颜色和字号分开写，
          <!-- check-copy:ignore -->
          所以一个典型的标签是 <Code>text-body-medium text-text-secondary</Code>：一个类管度量，一个类管颜色。
        </p>
        <p>
          MeiUI 发布的 <Code>@mei/ui/styles.css</Code> 只带库内组件实际用到的字号类。要在自己的页面里用完整的字阶，有两条路：走 Tailwind
          <!-- check-copy:ignore -->
          入口（<Code>@import "@mei/ui/tailwind.css"</Code>，由项目自己的 Tailwind 按需生成），或者按各小节标注的度量自己声明。
        </p>
      </div>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="text-title-2-medium text-text-primary">典型搭配</h2>
      <p class="max-w-2xl text-body-regular text-text-secondary">字号类与文字颜色类成对使用。同一张指标卡里用到四个系列：</p>
      <div class="rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[320px] flex-col gap-3 rounded-2xl bg-background-secondary-default p-4">
          <p class="text-body-medium text-text-secondary">总收入</p>
          <p class="text-title-1-medium text-text-primary tabular-nums">{{ revenue }}</p>
          <p class="text-caption-1-medium text-text-tertiary">2 分钟前更新</p>
        </div>
      </div>
    </section>

    <section v-for="family in FAMILIES" :key="family.prefix" class="flex flex-col gap-3">
      <div class="flex flex-col gap-1">
        <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 class="text-title-2-medium text-text-primary">{{ family.title }}<span class="ms-2 font-mono text-body-regular text-text-tertiary">{{ family.prefix }}</span></h2>
          <span class="font-mono text-[13px] text-text-tertiary">{{ family.size }}</span>
        </div>
        <p class="max-w-2xl text-body-regular text-text-secondary">{{ family.description }}</p>
      </div>
      <div class="overflow-hidden rounded-xl border border-border-button-default">
        <div
          v-for="row in rowsOf(family)"
          :key="row.cls"
          class="flex flex-col gap-2 border-b border-separator-border px-4 py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
        >
          <p :class="[row.cls, 'min-w-0 text-text-primary']">汉字排版讲究疏密有致，行气贯通。</p>
          <div class="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
            <code class="font-mono text-[13px] whitespace-nowrap text-text-secondary">{{ row.cls }}</code>
            <span class="text-caption-1-medium whitespace-nowrap text-text-tertiary">{{ row.label }}</span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

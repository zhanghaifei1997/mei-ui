<script setup lang="ts">
import { MeiButton, MeiIconButton, MeiTooltip, MeiTooltipTrigger, RiInformationLine } from '@mei/ui';

const placements = [
  { placement: 'top', label: '上方' },
  { placement: 'bottom', label: '下方' },
  { placement: 'left', label: '左侧' },
  { placement: 'right', label: '右侧' },
] as const;
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">四个方向的箭头</h2>
      <div class="flex min-h-[300px] flex-wrap items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="grid grid-cols-2 place-items-center gap-x-28 gap-y-16">
          <MeiTooltipTrigger v-for="item in placements" :key="item.placement" default-open>
            <MeiButton variant="secondary">{{ item.label }}</MeiButton>
            <MeiTooltip :placement="item.placement">提示框出现在{{ item.label }}</MeiTooltip>
          </MeiTooltipTrigger>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-16 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-14">
        <MeiTooltipTrigger default-open>
          <MeiIconButton :icon="RiInformationLine" aria-label="说明" />
          <MeiTooltip size="sm">说明文字 / 中等字重（12px）</MeiTooltip>
        </MeiTooltipTrigger>
        <MeiTooltipTrigger default-open>
          <MeiIconButton :icon="RiInformationLine" aria-label="说明" />
          <MeiTooltip size="md" placement="top">正文 / 中等字重（14px）</MeiTooltip>
        </MeiTooltipTrigger>
        <MeiTooltipTrigger default-open>
          <MeiButton variant="secondary">无箭头</MeiButton>
          <MeiTooltip :show-arrow="false" placement="bottom">没有小箭头的提示框</MeiTooltip>
        </MeiTooltipTrigger>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">悬停或键盘聚焦时出现</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiTooltipTrigger>
          <MeiButton variant="secondary">把指针移上来</MeiButton>
          <MeiTooltip size="md">一条有用的提示</MeiTooltip>
        </MeiTooltipTrigger>
        <MeiTooltipTrigger :delay="300" :close-delay="150">
          <MeiButton variant="ghost">延迟 300ms</MeiButton>
          <MeiTooltip>稍等片刻后出现</MeiTooltip>
        </MeiTooltipTrigger>
        <MeiTooltipTrigger placement="right">
          <MeiIconButton :icon="RiInformationLine" aria-label="说明" />
          <MeiTooltip placement="right">出现在右侧</MeiTooltip>
        </MeiTooltipTrigger>
      </div>
    </section>
  </div>
</template>

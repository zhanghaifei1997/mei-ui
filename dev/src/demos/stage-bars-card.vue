<script setup lang="ts">
import { ref } from 'vue';
import { RiBuildingLine, RiEyeLine, RiFlashlightLine, RiTeamLine, RiUserAddLine, RiVipCrownLine, MeiStageBarsCard, type StageBarsStage } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 StageBarsCard，未使用其源码。
const stages: StageBarsStage[] = [
  { label: '访问量', value: 3640, icon: RiEyeLine },
  { label: '注册', value: 1980, icon: RiUserAddLine },
  { label: '活跃', value: 1240, icon: RiFlashlightLine },
  { label: '专业版', value: 610, icon: RiVipCrownLine },
  { label: '团队', value: 260, icon: RiTeamLine },
  { label: '企业', value: 90, icon: RiBuildingLine, color: 'chart-1' },
];
const hovered = ref<number | null>(null);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">整卡</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">每个阶段一根圆头胶囊，宽度是相对第一阶段的比例；标签列按最长的名字对齐，右端是数值和百分比。悬停某一行（或它的图块），其余变淡。</p>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[560px]">
          <MeiStageBarsCard title="转化漏斗" :stages="stages" :delta="0.024" range="过去 7 天" tiles @hover="(index) => (hovered = index)" />
        </div>
        <p class="max-w-[240px] text-caption-1-regular text-text-tertiary">悬停第 {{ hovered === null ? '（无）' : hovered }} 行</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">变体</h2>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[560px]"><MeiStageBarsCard title="转化率" mono :stages="stages.slice(0, 4)" range="过去 30 天" :delta="-0.012" /></div>
        <div class="w-full max-w-[560px]"><MeiStageBarsCard title="无图标" :show-icons="false" :stages="stages.slice(0, 3)" /></div>
      </div>
    </section>
  </div>
</template>

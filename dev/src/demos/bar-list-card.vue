<script setup lang="ts">
import { computed, ref } from 'vue';
import { RiGlobalLine, RiLinksLine, RiMacbookLine, RiPhoneLine, RiSearchLine, RiTabletLine, MeiBarListCard, formatInteger, type BarListItem, type BarListTab } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 BarListCard，未使用其源码。
const tabs: BarListTab[] = [
  { id: 'devices', label: '设备', items: [{ label: '桌面', value: 2840, icon: RiMacbookLine }, { label: '手机', value: 1460, icon: RiPhoneLine }, { label: '平板', value: 390, icon: RiTabletLine }] },
  { id: 'sources', label: '来源', items: [{ label: '直接访问', value: 4210, icon: RiLinksLine }, { label: '搜索引擎', value: 2680, icon: RiSearchLine }, { label: '社交媒体', value: 1320, icon: RiGlobalLine }] },
  { id: 'browsers', label: '浏览器', items: [{ label: 'Chrome', value: 2140 }, { label: 'Safari', value: 1180 }, { label: 'Firefox', value: 420 }, { label: 'Edge', value: 310 }] },
];
const pages: BarListItem[] = [
  { label: '/pricing', value: 9420 },
  { label: '/docs/getting-started', value: 8130 },
  { label: '/blog/launch', value: 6710 },
  { label: '/changelog', value: 5380 },
  { label: '/about', value: 2940 },
  { label: '/careers', value: 2210 },
  { label: '/legal/terms', value: 1180 },
];
const tab = ref('devices');
const tabLabel = computed(() => tabs.find((entry) => entry.id === tab.value)?.label ?? '');
const picked = ref('（无）');
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">选项卡列表</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">每一行是一条带底色的排名：底色条按相对最大项的占比铺开，右端是它在总数里的份额。下划线选项卡在列表之间切换。</p>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[480px]"><MeiBarListCard v-model:tab="tab" metric-label="访客" :tabs="tabs" @select="(item) => (picked = item.label)" /></div>
        <p class="max-w-[240px] text-caption-1-regular text-text-tertiary">当前 {{ tabLabel }} · 选中 {{ picked }}</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">单列表与单色</h2>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[480px]"><MeiBarListCard title="页面" metric-label="浏览量" metric="count" :items="pages" :limit="4" :format="formatInteger" /></div>
        <div class="w-full max-w-[480px]"><MeiBarListCard title="浏览器" metric-label="会话数" mono :items="tabs[2]!.items" /></div>
      </div>
    </section>
  </div>
</template>

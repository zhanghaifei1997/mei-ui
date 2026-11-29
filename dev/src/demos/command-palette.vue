<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  MeiButton,
  MeiCommandPalette,
  MeiCommandPaletteItem,
  MeiCommandPaletteSection,
  RiCornerDownLeftLine,
  RiFileTextLine,
  RiHome5Line,
  RiSettings3Line,
  RiUserLine,
} from '@mei/ui';

// 受控：一开始就打开，截图能直接看到；Esc 或执行命令后由面板自己把它置回 false
const open = ref(true);
const last = ref('（尚未执行）');
const run = (key: string | number) => {
  last.value = String(key);
};

// 自定义搜索：面板不自己过滤（filter=null），这里的排序说了算；输入框受控
const CUSTOMERS = [
  { id: 'c1', name: '马晓雅', city: '杭州' },
  { id: 'c2', name: '林晓雨', city: '苏州' },
  { id: 'c3', name: '陈亦凡', city: '成都' },
  { id: 'c4', name: '张思远', city: '深圳' },
  { id: 'c5', name: '王雨桐', city: '北京' },
  { id: 'c6', name: '吴倩文', city: '上海' },
];
const searchOpen = ref(false);
const query = ref('');
const lastSearch = ref('（尚未执行）');
const results = computed(() => {
  const needle = query.value.trim().toLowerCase();
  const hits = CUSTOMERS.filter((customer) => [customer.name, customer.city].some((part) => part.toLowerCase().includes(needle)));
  // 名字里命中的排在城市里命中的前面
  return hits.sort((a, b) => Number(b.name.toLowerCase().includes(needle)) - Number(a.name.toLowerCase().includes(needle)));
});
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">命令面板</h2>
      <div class="flex min-h-[360px] flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <p class="text-body-regular text-text-secondary">按 <kbd>⌘K</kbd> / <kbd>Ctrl K</kbd> 打开，方向键移动，回车执行，Esc 先清空再关闭。最近执行：{{ last }}</p>
        <div class="flex gap-3">
          <MeiButton @click="open = true">打开面板</MeiButton>
          <MeiButton variant="secondary" @click="open = true">带搜索词打开</MeiButton>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">自定义搜索</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        <code class="font-mono">:filter="null"</code>：面板不再自己过滤，子项按你自己的算法排好序传进来；输入框受控，空状态换文案。这一页已经有一个面板占着
        ⌘K，所以第二个用 <code class="font-mono">:shortcut="false"</code>。
      </p>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiButton variant="secondary" @click="searchOpen = true">查找客户</MeiButton>
        <p class="text-caption-1-medium text-text-tertiary">输入：{{ query || '（空）' }} · 匹配 {{ results.length }} 条（名字命中排前面）· 最近执行：{{ lastSearch }}</p>
      </div>
    </section>

    <MeiCommandPalette v-model:open="open" shortcut="k" default-input-value="" @action="run">
      <MeiCommandPaletteSection title="导航">
        <MeiCommandPaletteItem id="home" :icon="RiHome5Line" description="仪表盘" shortcut="⌘1">仪表盘</MeiCommandPaletteItem>
        <MeiCommandPaletteItem id="projects" :icon="RiFileTextLine" description="工作区" shortcut="⌘2">项目</MeiCommandPaletteItem>
        <MeiCommandPaletteItem id="people" :icon="RiUserLine" description="工作区">成员</MeiCommandPaletteItem>
      </MeiCommandPaletteSection>
      <MeiCommandPaletteSection title="操作">
        <MeiCommandPaletteItem id="new-doc" :icon="RiFileTextLine" shortcut="⌘N">新建文档</MeiCommandPaletteItem>
        <MeiCommandPaletteItem id="settings" :icon="RiSettings3Line" shortcut="⌘,">打开设置</MeiCommandPaletteItem>
        <MeiCommandPaletteItem id="import" :icon="RiCornerDownLeftLine" is-disabled>从 Figma 导入</MeiCommandPaletteItem>
      </MeiCommandPaletteSection>
    </MeiCommandPalette>

    <MeiCommandPalette
      v-model:open="searchOpen"
      v-model:input-value="query"
      :shortcut="false"
      aria-label="查找客户"
      placeholder="搜索客户…"
      :filter="null"
      empty-state="没有匹配的客户。"
      @action="(key) => (lastSearch = String(key))"
    >
      <MeiCommandPaletteItem v-for="customer in results" :key="customer.id" :id="customer.id" :text-value="customer.name" :description="customer.city">
        {{ customer.name }}
      </MeiCommandPaletteItem>
    </MeiCommandPalette>
  </div>
</template>

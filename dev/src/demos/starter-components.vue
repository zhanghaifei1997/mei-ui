<script setup lang="ts">
import { MeiStarterComponentsPage, toast, type CatalogEntry } from '@mei/ui';
import { starterDemoNav } from '../template-nav';

// 移植自 BoardUI 免费层的 app/components/page.tsx 与 ComponentsCatalog（MIT）：
// 标题行里是 全部 / 移植 / 原创 的筛选，下面按 Foundations、Base、Blocks、Charts、Templates 分组列出每一项。
// 上游的卡片链到 boardui.com；这里每张卡片打开对应条目在演示站里的页面。
const toDemo = (entry: CatalogEntry) => `#/${entry.href.replace('/components/', '')}`;
</script>

<template>
  <div>
    <MeiStarterComponentsPage
      contained
      :nav-items="starterDemoNav"
      :href-for="toDemo"
      @create="toast('新建工单', { duration: 1200 })"
      @filter="toast('筛选', { duration: 1200 })"
      @notification-action="(id, action) => toast(`通知 ${id} → ${action}`, { duration: 1400 })"
    />
  </div>
</template>

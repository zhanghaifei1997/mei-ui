<script setup lang="ts">
import { ref } from 'vue';
import { MeiStarterDashboardPage, toast } from '@mei/ui';
import { starterDemoNav } from '../template-nav';

// 移植自 BoardUI 免费层的 app/dashboard/page.tsx（MIT）：指标卡、两张免费图表并排，然后是客户表。
const last = ref('（还没点）');
const onCreate = () => {
  last.value = '新建工单';
  toast('新建工单', { duration: 1200 });
};
const onFilter = () => {
  last.value = '筛选';
  toast('筛选', { duration: 1200 });
};
</script>

<template>
  <div>
    <MeiStarterDashboardPage
      contained
      :nav-items="starterDemoNav"
      @create="onCreate"
      @filter="onFilter"
      @notification-action="(id, action) => toast(`通知 ${id} → ${action}`, { duration: 1400 })"
    />
    <p class="mt-2 text-caption-1-medium text-text-tertiary">最近操作：{{ last }} · 标题默认是「欢迎回来，张海」，传 <code class="font-mono">heading="自定义标题"</code> 可以换掉。</p>
  </div>
</template>

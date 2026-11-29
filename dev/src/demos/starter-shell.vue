<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  MeiButton,
  MeiLinkButton,
  MeiNotificationBell,
  MeiStatCards,
  MeiStarterAppShell,
  RiArrowRightLine,
  RiDownloadLine,
  toast,
  type NotificationCenterItem,
} from '@mei/ui';
import { starterDemoNav } from '../template-nav';

// 移植自 BoardUI 免费层的 AppShell 与 NotificationBell（MIT）。
const last = ref('（还没点）');
const selected = ref('dashboard');

// 自己的收件箱：未读数跟着数据走
const inbox = ref<NotificationCenterItem[]>([
  {
    id: 'build',
    category: 'activity',
    group: '今天',
    title: '构建通过',
    description: '修掉不稳定测试后，主分支又变绿了。',
    timestamp: '5 分钟',
    unread: true,
    status: 'success',
    actions: [{ id: 'open', label: '查看运行', variant: 'secondary' }],
  },
  { id: 'note', category: 'mentions', group: '昨天', title: '浦丽娅留了条备注', description: '空状态的文案在文档里。', timestamp: '1 天前' },
]);
const unreadOf = computed(() => inbox.value.filter((item) => item.unread).length);
const markRead = (id: string) => {
  inbox.value = inbox.value.map((item) => (item.id === id ? { ...item, unread: false } : item));
};
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">外壳</h2>
      <!-- check-copy:ignore -->
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">起步模板的页面骨架：侧边栏、面包屑（团队 · 成员 · 页面）、标题行和右侧操作区。lg 以下侧边栏变成抽屉，由标题旁的菜单按钮打开。右侧默认是通知铃铛、「筛选」和「新建工单」；留空的 <code class="font-mono">#actions</code> 插槽可以换成任意内容。</p>
      <MeiStarterAppShell
        contained
        :nav-items="starterDemoNav"
        :selected="selected"
        title="仪表盘"
        heading="欢迎回来，张海"
        class="rounded-3xl border border-border-button-default"
        @create="last = '新建工单'"
        @filter="last = '筛选'"
        @notification-action="(id, action) => { last = `通知 ${id} → ${action}`; toast(last, { duration: 1400 }); }"
      >
        <MeiStatCards variant="footer" />
        <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div v-for="card in ['最近订单', '活跃客户', '待处理工单']" :key="card" class="rounded-2xl border border-border-button-default bg-background-primary-default p-4">
            <p class="text-body-medium text-text-secondary">{{ card }}</p>
            <p class="mt-1 text-title-1-medium text-text-primary">—</p>
          </div>
        </div>
      </MeiStarterAppShell>
      <p class="mt-2 text-caption-1-medium text-text-tertiary">最近操作：{{ last }}</p>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">自定义操作区与选中项</h2>
      <div class="mb-3 flex flex-wrap items-center gap-2">
        <MeiButton size="small" :variant="selected === 'components' ? 'primary' : 'secondary'" @click="selected = 'components'">选中「组件与区块」</MeiButton>
        <MeiButton size="small" :variant="selected === 'chat' ? 'primary' : 'secondary'" @click="selected = 'chat'">选中「聊天」</MeiButton>
      </div>
      <MeiStarterAppShell contained :nav-items="starterDemoNav" :selected="selected" title="组件与区块" heading="组件与区块" class="rounded-3xl border border-border-button-default">
        <template #actions>
          <MeiLinkButton :leading-icon="RiDownloadLine" @click="last = '导出目录'">导出目录</MeiLinkButton>
          <MeiButton variant="secondary" size="medium" @click="last = '次要按钮'">次要按钮</MeiButton>
          <MeiButton size="medium" :trailing-icon="RiArrowRightLine" @click="last = '发布'">发布</MeiButton>
        </template>
        <!-- check-copy:ignore -->
        <p class="max-w-2xl text-body-regular text-text-secondary">操作区换成 <code class="font-mono">#actions</code> 插槽里的三个按钮；侧边栏高亮的是 <code class="font-mono">selected</code> 指定的那一行。</p>
        <p class="text-caption-1-medium text-text-tertiary">最近操作：{{ last }}</p>
      </MeiStarterAppShell>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">通知铃铛</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">图标上叠未读数，点开是通知中心。不传数据时用起步模板自带的五条通知（三条未读）。</p>
      <div class="flex min-h-72 flex-wrap items-center justify-center gap-12 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col items-center gap-3">
          <MeiNotificationBell @action="(id, action) => toast(`通知 ${id} → ${action}`, { duration: 1400 })" />
          <span class="text-caption-1-medium text-text-tertiary">默认收件箱</span>
        </div>
        <div class="flex flex-col items-center gap-3">
          <MeiNotificationBell :notifications="inbox" @action="(id, action) => { toast(`通知 ${id} → ${action}`, { duration: 1400 }); markRead(id); }" />
          <span class="text-caption-1-medium text-text-tertiary">自己的收件箱 · 未读 {{ unreadOf }}</span>
        </div>
      </div>
    </section>
  </div>
</template>

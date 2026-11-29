<script setup lang="ts">
import { ref } from 'vue';
import {
  MeiNotificationCenter,
  MeiSegmentedControl,
  MeiSegmentedControlItem,
  RiDownloadCloud2Line,
  RiGitPullRequestLine,
  RiShieldCheckLine,
  RiUserAddLine,
  type NotificationCenterItem,
  type NotificationCenterTab,
} from '@mei/ui';

// 原站演示的六条通知：头像或状态图标、未读点、每条自己的操作
const notifications: NotificationCenterItem[] = [
  {
    id: 'mention-notes',
    category: 'mentions',
    group: '今天',
    title: '黎维娅提到了你',
    description: '仪表盘上线前，能帮忙看一下新的空状态吗？',
    timestamp: '2 分钟',
    unread: true,
    avatar: { src: '/avatars/livia-saris.webp', alt: '黎维娅' },
    actions: [
      { id: 'reply', label: '回复', variant: 'primary' },
      { id: 'view', label: '查看会话', variant: 'secondary' },
    ],
  },
  {
    id: 'backup-ready',
    category: 'system',
    group: '今天',
    title: '工作区备份已就绪',
    description: '7 月 23 日的备份已成功完成，可以下载了。',
    timestamp: '18 分钟',
    unread: true,
    status: 'success',
    icon: RiDownloadCloud2Line,
    actions: [{ id: 'download', label: '下载', variant: 'secondary' }],
  },
  {
    id: 'project-invite',
    category: 'activity',
    group: '今天',
    title: '你已加入「星海」项目',
    description: '马丽娅把你添加为编辑者，现在你可以访问项目的全部文件。',
    timestamp: '1 小时',
    unread: true,
    icon: RiUserAddLine,
    status: 'information',
  },
  {
    id: 'pull-request',
    category: 'mentions',
    group: '本周早些时候',
    title: '江登请你评审',
    description: '合并请求 #284 更新了通知偏好流程。',
    timestamp: '周一',
    avatar: { src: '/avatars/jaydon-aminoff.webp', alt: '江登' },
    actions: [{ id: 'review', label: '评审更改', variant: 'secondary' }],
  },
  {
    id: 'security-check',
    category: 'system',
    group: '本周早些时候',
    title: '安全检查已完成',
    description: '未发现泄露的凭据或有漏洞的依赖。',
    timestamp: '周日',
    status: 'success',
    icon: RiShieldCheckLine,
  },
  {
    id: 'deploy-failed',
    category: 'system',
    group: '本周早些时候',
    title: '预览环境部署失败',
    description: '构建在校验应用路由时中断了。',
    timestamp: '周六',
    unread: true,
    status: 'error',
    icon: RiGitPullRequestLine,
    actions: [
      { id: 'retry', label: '重试', variant: 'primary' },
      { id: 'logs', label: '查看日志', variant: 'secondary' },
    ],
  },
];

// 过滤：受控的标签页
const activeTab = ref<NotificationCenterTab>('mentions');

// 通知数据和操作：四种状态各一条
const statuses: NotificationCenterItem[] = [
  { id: 's-neutral', category: 'activity', group: '今天', title: '中性', description: '默认图标，用于没有自己状态的事项。', timestamp: '1 分钟', status: 'neutral' },
  { id: 's-information', category: 'activity', group: '今天', title: '信息', description: '值得知道的事，不需要处理。', timestamp: '2 分钟', status: 'information' },
  { id: 's-success', category: 'system', group: '今天', title: '成功', description: '事情按预期完成了。', timestamp: '3 分钟', status: 'success' },
  { id: 's-error', category: 'system', group: '今天', title: '错误', description: '有事情需要你现在处理。', timestamp: '4 分钟', status: 'error', unread: true },
];

const lastAction = ref('（尚未点击）');
const onAction = (notificationId: string, actionId: string) => {
  lastAction.value = `${notificationId} · ${actionId}`;
};
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">通知</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiNotificationCenter :notifications="notifications" @action="onAction" />
        <div class="flex min-w-56 flex-col gap-3">
          <p class="text-body-regular text-text-secondary">
            点「全部标为已读」清掉未读点；点某条里的操作，这一条同时被标记为已读。标签页上的数字是各类的数量。
          </p>
          <p class="font-mono text-caption-1-regular text-text-secondary">最近点击 → {{ lastAction }}</p>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">过滤</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col gap-3">
          <p class="text-caption-1-medium text-text-tertiary">default-tab="mentions"</p>
          <MeiNotificationCenter :notifications="notifications" default-tab="mentions" />
        </div>

        <!-- 受控的筛选 -->
        <div class="flex flex-col gap-3">
          <p class="text-caption-1-medium text-text-tertiary">v-model:tab（页面上用按钮改它，面板跟着走）</p>
          <MeiSegmentedControl v-model="activeTab" aria-label="筛选" class="w-full">
            <MeiSegmentedControlItem id="all" class="flex-1">全部</MeiSegmentedControlItem>
            <MeiSegmentedControlItem id="mentions" class="flex-1">提及</MeiSegmentedControlItem>
            <MeiSegmentedControlItem id="system" class="flex-1">系统</MeiSegmentedControlItem>
          </MeiSegmentedControl>
          <MeiNotificationCenter v-model:tab="activeTab" :notifications="notifications" />
        </div>

        <!-- 空列表 -->
        <div class="flex flex-col gap-3">
          <p class="text-caption-1-medium text-text-tertiary">空状态（:notifications="[]"）</p>
          <MeiNotificationCenter :notifications="[]" title="收件箱" empty-message="这里还没有内容。" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">通知数据和操作</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiNotificationCenter :notifications="statuses" />
        <!-- check-copy:ignore -->
        <pre class="max-w-xl overflow-x-auto rounded-2lg bg-background-secondary-default p-4 font-mono text-caption-1-regular text-text-primary"><code>const notification = {
  id: "deploy-failed",
  category: "system", // mentions | system | activity
  group: "本周早些时候",
  title: "预览环境部署失败",
  description: "构建在校验应用路由时中断了。",
  timestamp: "周六",
  unread: true,
  status: "error", // neutral | information | success | error
  actions: [
    { id: "retry", label: "重试", variant: "primary" },
    { id: "logs", label: "查看日志", variant: "secondary" },
  ],
};</code></pre>
      </div>
    </section>
  </div>
</template>

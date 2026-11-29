<script setup lang="ts">
import { ref } from 'vue';
import { MeiButton, MeiDirectionProvider, MeiNotification, MeiNotificationViewport, RiSparklingFill } from '@mei/ui';

interface Shown {
  id: number;
  variant: 'success' | 'information' | 'error' | 'avatar' | 'actions';
}

const variants = {
  success: { status: 'success' as const, title: '更改已保存', description: '工作区设置已更新。' },
  information: { status: 'information' as const, title: '有新版本可用', description: '刷新页面即可用上最新的仪表盘更新。' },
  error: { status: 'error' as const, title: '上传失败', description: '请检查文件大小后重试。' },
  avatar: { title: '黎维娅', timestamp: '刚刚', description: '在发布清单里提到了你。', avatar: { src: '/avatars/livia-saris.webp', alt: '黎维娅', presence: 'busy' as const } },
  actions: {
    status: 'information' as const,
    title: '备份已就绪',
    description: '最新一次工作区备份可以下载了。',
    actions: [{ label: '暂不', variant: 'secondary' as const, onClick: () => dismissLast() }, { label: '下载', onClick: () => dismissLast() }],
  },
};

let next = 1;
const shown = ref<Shown[]>([]);
const push = (variant: Shown['variant']) => {
  shown.value = [...shown.value, { id: next++, variant }];
};
const dismissLast = () => {
  shown.value = shown.value.slice(0, -1);
};
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[268px]">
          <MeiNotification status="success" title="部署完成" description="boardui.com 已在生产环境上线。" timestamp="2 分钟前" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">状态</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[340px]"><MeiNotification title="中性" description="一条带铃铛图标的普通通知。" /></div>
        <div class="w-full max-w-[340px]"><MeiNotification v-bind="variants.information" /></div>
        <div class="w-full max-w-[340px]"><MeiNotification v-bind="variants.success" /></div>
        <div class="w-full max-w-[340px]"><MeiNotification v-bind="variants.error" /></div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">图标和头像</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[340px]">
          <MeiNotification :icon="RiSparklingFill" title="自定义图标" description="可以换成任意一个图标。" />
        </div>
        <div class="w-full max-w-[340px]"><MeiNotification v-bind="variants.avatar" /></div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">操作按钮</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[340px]"><MeiNotification v-bind="variants.actions" /></div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">定时关闭与视口</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-wrap items-center justify-center gap-3">
          <MeiButton @click="push('success')">再弹一条</MeiButton>
          <MeiButton variant="secondary" @click="push('information')">信息</MeiButton>
          <MeiButton variant="secondary" @click="push('error')">错误</MeiButton>
          <MeiButton variant="secondary" @click="push('avatar')">带头像</MeiButton>
          <MeiButton variant="secondary" @click="push('actions')">带按钮</MeiButton>
        </div>
        <p class="text-caption-1-medium text-text-tertiary">通知堆栈出现在顶部居中，2.5 秒后自动离开；堆栈随条目增减平滑重排。</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">从右向左</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiDirectionProvider locale="ar">
          <div class="w-full max-w-[340px]">
            <MeiNotification status="information" title="إصدار جديد متاح" description="حدّث الصفحة لبدء استخدام أحدث التحديثات." close-label="إغلاق الإشعار" />
          </div>
        </MeiDirectionProvider>
      </div>
    </section>

    <MeiNotificationViewport position="top-center">
      <MeiNotification
        v-for="item in shown"
        :key="item.id"
        v-bind="variants[item.variant]"
        :auto-dismiss-duration="2500"
        :intro-delay="0"
        @dismiss="shown = shown.filter((entry) => entry.id !== item.id)"
      />
    </MeiNotificationViewport>
  </div>
</template>

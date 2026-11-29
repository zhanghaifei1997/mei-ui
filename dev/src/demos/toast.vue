<script setup lang="ts">
import { ref } from 'vue';
import { MeiButton, MeiNotification, MeiSegmentedControl, MeiSegmentedControlItem, RiDownload2Line, toast, useFormat } from '@mei/ui';

const last = ref('—');
const format = useFormat();

// 位置：Toaster 的 position 决定堆栈贴在哪条边或哪个角。演示站外壳里已经挂了一个（右下角），
// 同一页只有最先挂载的那个负责画，所以这里用静态卡片把六个位置摆出来。
const POSITIONS = [
  { id: 'top-start', label: 'top-start', class: 'top-4 left-4' },
  { id: 'top-center', label: 'top-center', class: 'top-4 left-1/2 -translate-x-1/2' },
  { id: 'top-end', label: 'top-end', class: 'top-4 right-4' },
  { id: 'bottom-start', label: 'bottom-start', class: 'bottom-4 left-4' },
  { id: 'bottom-center', label: 'bottom-center', class: 'bottom-4 left-1/2 -translate-x-1/2' },
  { id: 'bottom-end', label: 'bottom-end · 默认', class: 'bottom-4 right-4' },
] as const;
type Position = (typeof POSITIONS)[number]['id'];
const position = ref<Position | 'all'>('bottom-end');
const isDimmed = (id: Position) => (position.value === 'all' ? false : id !== position.value);
const exportCustomers = () =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, 2200);
  });

const showBasic = () => {
  toast('已保存', { duration: 2000 });
  last.value = "toast('已保存')";
};
const showStatus = (kind: 'success' | 'error' | 'info') => {
  toast[kind](
    kind === 'success' ? '更改已保存' : kind === 'error' ? '上传失败' : '有新版本可用',
    kind === 'success'
      ? { description: '工作区设置已更新。' }
      : kind === 'error'
        ? { description: '请检查文件大小后重试。' }
        : { description: '刷新页面即可用上最新的仪表盘更新。' },
  );
  last.value = `toast.${kind}(…)`;
};
const showActions = () => {
  toast.info('有可用更新', {
    description: '2.4 版已可以安装。',
    actions: [{ label: '安装' }, { label: '稍后', variant: 'secondary' }],
  });
  last.value = '带操作按钮';
};
const showSticky = () => {
  toast('同步中…', { duration: Number.POSITIVE_INFINITY, id: 'sync', dismissible: false });
  last.value = '常驻，不自动关闭';
  toast.dismiss('sync');
};
const showReplace = () => {
  toast('草稿已保存', { id: 'draft' });
  setTimeout(() => toast.update('draft', { title: '草稿已同步', status: 'success' }), 900);
  last.value = '同一个 id 替换';
};
const showOverflow = () => {
  for (let index = 1; index <= 5; index += 1) {
    setTimeout(() => toast(`第 ${index} 条通知`, { duration: 6000 }), index * 120);
  }
  last.value = '5 条同时到达，上限 3';
};

// 导出流程：info 常驻 → 完成后 update 成 success
const runExport = async () => {
  const id = toast.info('正在导出客户', {
    description: `正在准备 ${format.number(1284)} 行。`,
    icon: RiDownload2Line,
    duration: Number.POSITIVE_INFINITY,
    dismissible: false,
  });
  last.value = '导出中…';
  await exportCustomers();
  toast.update(id, {
    title: '导出完成',
    description: '客户数据.csv 已保存到你的下载目录。',
    status: 'success',
    icon: undefined,
    duration: 4000,
    dismissible: true,
  });
  last.value = '导出完成';
};
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">基础</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-wrap items-center justify-center gap-3">
          <MeiButton @click="showBasic">基础轻提示</MeiButton>
          <MeiButton variant="secondary" @click="showStatus('success')">成功</MeiButton>
          <MeiButton variant="secondary" @click="showStatus('error')">错误</MeiButton>
          <MeiButton variant="secondary" @click="showStatus('info')">信息</MeiButton>
        </div>
        <p class="text-caption-1-medium text-text-tertiary">轻提示出现在右下角（演示站外壳里已经全局挂载）· 上次：<code class="font-mono">{{ last }}</code></p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">更新轻提示</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-wrap items-center justify-center gap-3">
          <MeiButton @click="runExport">导出客户（信息 → 成功）</MeiButton>
          <MeiButton variant="secondary" @click="showReplace">同一 id 替换</MeiButton>
          <MeiButton variant="secondary" @click="showActions">操作按钮</MeiButton>
        </div>
        <p class="text-caption-1-medium text-text-tertiary">新时长会重新开始倒计时；按操作按钮也会关掉这条轻提示。</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">时长与数量上限</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-wrap items-center justify-center gap-3">
          <MeiButton @click="showOverflow">连发 5 条</MeiButton>
          <MeiButton variant="secondary" @click="showSticky">常驻后关闭</MeiButton>
          <MeiButton variant="secondary" @click="toast.dismiss()">全部关闭</MeiButton>
        </div>
        <p class="text-caption-1-medium text-text-tertiary">同屏 3 条，最旧的先走；指针或键盘焦点停在堆栈上时全部暂停倒计时。</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">位置</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        <!-- check-copy:ignore -->
        <code class="font-mono">&lt;MeiToaster position="top-center" /&gt;</code>：堆栈贴在上边居中。六种取值是三条边与三个角的两两组合，默认右下角。
      </p>
      <div class="flex min-h-[340px] flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiSegmentedControl v-model="position" aria-label="位置">
          <MeiSegmentedControlItem id="all">全部</MeiSegmentedControlItem>
          <MeiSegmentedControlItem v-for="entry in POSITIONS" :key="entry.id" :id="entry.id">{{ entry.id }}</MeiSegmentedControlItem>
        </MeiSegmentedControl>
        <div class="relative aspect-video w-full overflow-hidden rounded-2xl bg-background-secondary-default" aria-hidden="true">
          <MeiNotification
            v-for="entry in POSITIONS"
            :key="entry.id"
            :title="entry.id"
            description="轻提示堆栈贴在这里。"
            status="information"
            :dismissible="false"
            class="absolute w-[240px] transition-opacity duration-200"
            :class="[entry.class, isDimmed(entry.id) && 'opacity-25']"
          />
        </div>
      </div>
    </section>
  </div>
</template>

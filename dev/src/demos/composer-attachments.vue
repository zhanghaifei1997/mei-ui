<script setup lang="ts">
import { ref, shallowRef } from 'vue';
import {
  MeiButton,
  MeiComposerAttachmentStrip,
  MeiComposerAttachments,
  MeiComposerPanel,
  attachmentKindOf,
  toast,
  type ComposerAttachment,
} from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 Composer Attachments，未使用其源码。
const files = shallowRef<ComposerAttachment[]>([]);
const landed = ref(0);
let counter = 0;

// 像一个真实的"选了文件"：先全部排进队列（progress: 0），组件按顺序一个个上传
const attach = (picked: File[]) => {
  files.value = [
    ...files.value,
    ...picked.map(
      (file): ComposerAttachment => ({
        id: `file-${++counter}`,
        name: file.name,
        kind: attachmentKindOf(file),
        src: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
        progress: 0,
      }),
    ),
  ];
};

const pickFiles = (accept = '') =>
  new Promise<File[]>((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    if (accept) input.accept = accept;
    input.onchange = () => resolve([...(input.files ?? [])]);
    input.click();
  });
const attachFromDevice = () => pickFiles().then(attach);
const attachLink = () => toast('链接附件：这里只演示菜单', { duration: 1600 });
const addFakeImage = () => attach([new File(['x'], '流程图.png', { type: 'image/png' })]);
const addFakeDocs = () => attach([new File(['x'], '笔记.md'), new File(['x'], '方案.pdf'), new File(['x'], '数据.csv')]);

const landedNames = ref<string[]>([]);
const onUploaded = (file: ComposerAttachment) => {
  landed.value += 1;
  landedNames.value = [...landedNames.value, file.name];
};

/* ---------------------------------------------- 六种磁贴 */
const strip = ref<ComposerAttachment[]>([
  { id: 's1', name: '封面.jpg', kind: 'image', src: '/templates/settings-plan-art.jpg' },
  { id: 's2', name: '交接说明.docx', kind: 'document' },
  { id: 's3', name: '定价模型.xlsx', kind: 'spreadsheet' },
  { id: 's4', name: '启动会.key', kind: 'presentation' },
  { id: 's5', name: 'Composer.tsx', kind: 'code' },
  { id: 's6', name: '演示录像.mp4', kind: 'video' },
]);

/* ---------------------------------------------- 自己的上传器 */
const panelFiles = ref<ComposerAttachment[]>([
  { id: 'p1', name: '发布说明.pdf', kind: 'document', progress: 0 },
  { id: 'p2', name: '截图.png', kind: 'image', src: '/templates/settings-plan-art.jpg', progress: 0 },
  { id: 'p3', name: '指标.csv', kind: 'spreadsheet', progress: 0 },
]);
const uploadTimers = new Map<string, number>();
// 宿主的"上传"：每 180ms 推进一步，到 100 就把 progress 去掉（落地）
const startUploads = () => {
  for (const file of panelFiles.value) {
    if (file.progress === undefined || uploadTimers.has(file.id)) continue;
    const timer = window.setInterval(() => {
      const current = panelFiles.value.find((entry) => entry.id === file.id);
      if (!current) {
        window.clearInterval(timer);
        return;
      }
      const next = Math.min(100, (current.progress ?? 0) + 6 + Math.round(Math.random() * 14));
      panelFiles.value = panelFiles.value.map((entry) => (entry.id === file.id ? { ...entry, progress: next >= 100 ? undefined : next } : entry));
      if (next >= 100) {
        window.clearInterval(timer);
        uploadTimers.delete(file.id);
      }
    }, 180);
    uploadTimers.set(file.id, timer);
  }
};
const cancelUpload = (id: string) => {
  const timer = uploadTimers.get(id);
  if (timer) window.clearInterval(timer);
  uploadTimers.delete(id);
  panelFiles.value = panelFiles.value.filter((entry) => entry.id !== id);
};
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">上传队列</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        选几个文件：磁贴一个接一个落地，每个周围有一圈上传环，隔一小会儿再开始下一个。这里用计时器模拟上传，不走网络。
      </p>
      <div class="rounded-3xl border border-border-button-default bg-background-secondary-default p-8">
        <div class="mb-4 flex flex-wrap items-center gap-2">
          <MeiButton size="small" @click="attachFromDevice">选文件</MeiButton>
          <MeiButton size="small" variant="secondary" @click="addFakeImage">模拟选一张图</MeiButton>
          <MeiButton size="small" variant="secondary" @click="addFakeDocs">模拟选三个文档</MeiButton>
          <span class="text-caption-1-regular text-text-tertiary">已落地 {{ landed }} 个{{ landedNames.length ? `：${landedNames.join('、')}` : '' }}</span>
        </div>
        <MeiComposerAttachments
          v-model:attachments="files"
          :upload-duration="1100"
          :upload-gap="240"
          branch="main"
          :context="31"
          placeholder="给这些文件写点什么…"
          @attach="(source) => (source === 'device' ? attachFromDevice() : attachLink())"
          @upload-complete="onUploaded"
          @all-uploaded="toast('全部落地（all-uploaded）', { duration: 1600 })"
          @submit="({ text }) => toast(`已提交：${text || '（空）'}`, { duration: 1600 })"
        />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">六种磁贴</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        图片显示缩略图，其余按类型带图标。悬停出现移除按钮。
      </p>
      <div class="rounded-3xl border border-border-button-default bg-background-secondary-default p-8">
        <div class="mx-auto w-full max-w-[699px] rounded-3xl bg-foreground-full p-2.5 shadow-[0_1px_0.5px_rgba(0,0,0,0.02),0_4px_2px_rgba(0,0,0,0.02)]">
          <MeiComposerAttachmentStrip :attachments="strip" @remove="(id) => (strip = strip.filter((entry) => entry.id !== id))" />
          <p class="px-1.5 pt-3 pb-1 text-body-regular text-text-tertiary">随便问点什么…</p>
          <div class="flex h-9 items-center justify-between px-1.5">
            <div class="size-9 rounded-full bg-background-primary-active"></div>
            <div class="flex gap-2"><div class="size-9 rounded-full border border-border-button-default"></div><div class="size-9 rounded-full bg-linear-to-b from-accent-500 to-accent-600"></div></div>
          </div>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">带上你自己的上传器</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        真实上传时把进度事件喂给核心面板：<code class="font-mono">progress</code> 0–100 画环，<code class="font-mono">undefined</code> 表示已落地；移除磁贴时 <code class="font-mono">@remove-attachment</code> 告诉你是哪个。这里的进度由宿主的计时器驱动。<!-- check-copy:ignore -->
      </p>
      <div class="rounded-3xl border border-border-button-default bg-background-secondary-default p-8">
        <div class="mb-4 flex flex-wrap items-center gap-2">
          <MeiButton size="small" @click="startUploads">开始上传（宿主驱动进度）</MeiButton>
          <span class="text-caption-1-regular text-text-tertiary">已落地 {{ panelFiles.filter((file) => file.progress === undefined).length }} / {{ panelFiles.length }}</span>
        </div>
        <MeiComposerPanel
          :attachments="panelFiles"
          branch="main"
          :context="12"
          placeholder="给这些文件写点什么…"
          @remove-attachment="(id) => cancelUpload(id)"
          @submit="({ text }) => toast(`已提交：${text || '（空）'}`, { duration: 1600 })"
        />
      </div>
    </section>
  </div>
</template>

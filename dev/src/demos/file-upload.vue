<script setup lang="ts">
import { ref } from 'vue';
import { MeiFileUpload, RiFileCloudLine, formatBytes } from '@mei/ui';

const uploaded = ref('—');
const onSave = (file: File) => {
  uploaded.value = `${file.name}（${formatBytes(file.size)}）`;
};
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">基础</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[533px]">
          <MeiFileUpload @upload-complete="onSave" />
          <p class="mt-3 text-caption-1-medium text-text-tertiary">上传是模拟的；完成后触发完成事件（upload-complete）：{{ uploaded }}</p>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">验证</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[533px]">
          <MeiFileUpload :allowed-extensions="['pdf', 'png']" :max-bytes="4 * 1024 * 1024" />
          <p class="mt-3 text-caption-1-medium text-text-tertiary">拖入一个 .jpg 或超过 4MB 的文件：提示文字会变红，2.6 秒后恢复。</p>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">文件图标</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[533px]">
          <MeiFileUpload>
            <template #fileIcon>
              <RiFileCloudLine class="size-6 text-foreground-icon-secondary" aria-hidden="true" />
            </template>
          </MeiFileUpload>
        </div>
      </div>
    </section>
  </div>
</template>

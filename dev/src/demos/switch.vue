<script setup lang="ts">
import { ref } from 'vue';
import { MeiSwitch, MeiSwitchCard, RiMoonLine, RiNotification4Line } from '@mei/ui';

const enabled = ref(true);
const push = ref(true);
const dark = ref(false);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">形状</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-12 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col items-start gap-4">
          <MeiSwitch shape="pill" default-selected aria-label="胶囊形，开" />
          <MeiSwitch shape="pill" aria-label="胶囊形，关" />
        </div>
        <div class="flex flex-col items-start gap-4">
          <MeiSwitch shape="rectangle" default-selected aria-label="矩形，开" />
          <MeiSwitch shape="rectangle" aria-label="矩形，关" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-12 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col items-start gap-4">
          <MeiSwitch size="lg" default-selected aria-label="大，开" />
          <MeiSwitch size="lg" aria-label="大，关" />
        </div>
        <div class="flex flex-col items-start gap-4">
          <MeiSwitch size="md" default-selected aria-label="中，开" />
          <MeiSwitch size="md" aria-label="中，关" />
        </div>
        <div class="flex flex-col items-start gap-4">
          <MeiSwitch size="sm" default-selected aria-label="小，开" />
          <MeiSwitch size="sm" aria-label="小，关" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">状态和标签</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-12 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col items-start gap-4">
          <MeiSwitch v-model="enabled">受控（{{ enabled ? '开' : '关' }}）</MeiSwitch>
          <MeiSwitch is-disabled default-selected>禁用，开</MeiSwitch>
          <MeiSwitch is-disabled>禁用，关</MeiSwitch>
          <MeiSwitch>自动同步到云端</MeiSwitch>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">开关卡片</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-md flex-col gap-4">
          <MeiSwitchCard v-model="push" :icon="RiNotification4Line" title="推送通知" description="有需要你处理的事情时通知你。" />
          <MeiSwitchCard v-model="dark" :icon="RiMoonLine" title="深色模式" />
        </div>
      </div>
    </section>
  </div>
</template>

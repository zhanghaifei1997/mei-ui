<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  MeiButtonGroup,
  MeiButtonGroupItem,
  RiBold,
  RiFileList3Line,
  RiItalic,
  RiKanbanView2,
  RiLayoutGridLine,
  RiUnderline,
} from '@mei/ui';

const VIEWS = [
  { id: 'list', label: '列表', icon: RiFileList3Line },
  { id: 'board', label: '看板', icon: RiKanbanView2 },
  { id: 'grid', label: '网格', icon: RiLayoutGridLine },
];
const view = ref('list');
const viewLabel = computed(() => VIEWS.find((item) => item.id === view.value)?.label ?? '');

const FORMATTING = [
  { id: 'bold', label: '加粗', icon: RiBold },
  { id: 'italic', label: '斜体', icon: RiItalic },
  { id: 'underline', label: '下划线', icon: RiUnderline },
];
const active = ref<string[]>(['bold']);
const toggle = (id: string) => {
  active.value = active.value.includes(id) ? active.value.filter((item) => item !== id) : [...active.value, id];
};
const isOn = (id: string) => active.value.includes(id);
const sampleStyle = computed(() => ({
  fontWeight: isOn('bold') ? 700 : undefined,
  fontStyle: isOn('italic') ? 'italic' : undefined,
  textDecorationLine: isOn('underline') ? 'underline' : undefined,
}));
</script>

<template>
  <div class="flex flex-col gap-8">
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">所选项目</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiButtonGroup aria-label="视图">
          <MeiButtonGroupItem
            v-for="item in VIEWS"
            :key="item.id"
            :leading-icon="item.icon"
            :selected="view === item.id"
            @click="view = item.id"
          >
            {{ item.label }}
          </MeiButtonGroupItem>
        </MeiButtonGroup>
        <p class="text-caption-1-medium text-text-tertiary">单选：selected 由状态驱动，同时设置 aria-pressed。当前：{{ viewLabel }}</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">仅图标</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <!-- 图标项是正方形——每一项都要有 aria-label -->
        <MeiButtonGroup size="small" aria-label="文字格式">
          <MeiButtonGroupItem
            v-for="item in FORMATTING"
            :key="item.id"
            icon-only
            :leading-icon="item.icon"
            :aria-label="item.label"
            :selected="active.includes(item.id)"
            @click="toggle(item.id)"
          />
        </MeiButtonGroup>
        <p class="text-body-medium text-text-primary" :style="sampleStyle">选中的项会像悬停时一样保持按下状态。</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸与禁用</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiButtonGroup aria-label="时间范围">
          <MeiButtonGroupItem selected>每天</MeiButtonGroupItem>
          <MeiButtonGroupItem>每周</MeiButtonGroupItem>
          <MeiButtonGroupItem>每月</MeiButtonGroupItem>
          <MeiButtonGroupItem>每年</MeiButtonGroupItem>
        </MeiButtonGroup>
        <MeiButtonGroup size="small" aria-label="时间范围">
          <MeiButtonGroupItem selected>每天</MeiButtonGroupItem>
          <MeiButtonGroupItem>每周</MeiButtonGroupItem>
          <MeiButtonGroupItem disabled>每月</MeiButtonGroupItem>
          <MeiButtonGroupItem>每年</MeiButtonGroupItem>
        </MeiButtonGroup>
      </div>
    </section>
  </div>
</template>

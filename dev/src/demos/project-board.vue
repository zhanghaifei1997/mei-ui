<script setup lang="ts">
import { ref } from 'vue';
import { MeiProjectBoard, PROJECT_BOARD_COLUMNS, toast, type KanbanCard, type KanbanColumn, type KanbanComment } from '@mei/ui';
import { templateNav } from '../template-nav';

// 原创实现：对标 BoardUI Pro 的 Project Board，未使用其源码。这里用 v-model 接住拖动、面板里改属性、新建和删除之后的新看板。
const columns = ref<KanbanColumn[]>(PROJECT_BOARD_COLUMNS.map((column) => ({ ...column, cards: column.cards.map((card) => ({ ...card })) })));
const last = ref('（还没操作）');
const say = (what: string) => {
  last.value = what;
  toast(what, { duration: 1600 });
};
const open = (card: KanbanCard) => say(`打开工单：${card.code ?? card.id}`);
const update = (card: KanbanCard) => say(`修改工单：${card.code ?? card.id}`);
const create = (card: KanbanCard) => say(`新建工单：${card.code ?? card.id}`);
const remove = (card: KanbanCard) => say(`删除工单：${card.code ?? card.id}`);
const comment = (card: KanbanCard, entry: KanbanComment) => say(`评论 ${card.code ?? card.id}：${entry.text}`);
</script>

<template>
  <div>
    <MeiProjectBoard
      v-model:columns="columns"
      :nav-items="templateNav"
      :crumbs="[{ label: 'MeiUI 团队' }, { label: '项目看板' }]"
      @new-ticket="say('新建工单')"
      @filter="say('筛选')"
      @inbox="say('打开项目收件箱')"
      @notifications="say('通知')"
      @open-card="open"
      @update-card="update"
      @create-ticket="create"
      @remove-card="remove"
      @comment="comment"
    />
    <p class="mt-4 text-caption-1-regular text-text-tertiary">共 {{ columns.reduce((sum, column) => sum + column.cards.length, 0) }} 张工单 · 最近操作：{{ last }}</p>
  </div>
</template>

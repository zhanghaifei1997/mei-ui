<script setup lang="ts">
import { ref } from 'vue';
import { MeiHrManagement, toast } from '@mei/ui';
import { templateNav } from '../template-nav';

// 原创实现：对标 BoardUI Pro 的 HR Management，未使用其源码。
const last = ref('（还没操作）');
const say = (what: string) => {
  last.value = what;
  toast(what, { duration: 1600 });
};
</script>

<template>
  <div>
    <MeiHrManagement :nav-items="templateNav" :crumbs="[{ label: 'MeiUI 团队' }, { label: '人力资源' }]" @invite="say('邀请同事')" @filter="say('筛选')" @notifications="say('通知')" @employee="(row) => say(`打开 ${row.name}`)" @person="(person) => say(`查看 ${person.name}`)" />
    <p class="mt-4 text-caption-1-regular text-text-tertiary">最近操作：{{ last }}</p>
  </div>
</template>

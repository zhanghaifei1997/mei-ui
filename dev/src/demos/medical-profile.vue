<script setup lang="ts">
import { ref } from 'vue';
import { MeiMedicalProfile, calendarDate, toast, useFormat } from '@mei/ui';
import { templateNav } from '../template-nav';

// 整屏是原创实现（对标 BoardUI Pro 的 Medical Profile，未使用其源码）；
// 病人卡和提醒流用的是免费层的 MeiPatientInfoCard 与 MeiImportantAlertsCard（按源码移植）。
const format = useFormat();
const last = ref('（还没操作）');
const say = (what: string) => {
  last.value = what;
  toast(what, { duration: 1600 });
};
</script>

<template>
  <div>
    <MeiMedicalProfile
      :nav-items="templateNav"
      :crumbs="[{ label: 'MeiUI 团队' }, { label: '病历' }]"
      @share="say('分享')"
      @edit="say('编辑档案')"
      @photo="say('添加照片')"
      @notifications="say('通知')"
      @patient-row="(row) => say(`打开 ${row.name} 的病历`)"
      @date-change="(day) => say(`选中 ${format.date(calendarDate(day.date))}`)"
    />
    <p class="mt-4 text-caption-1-regular text-text-tertiary">最近操作：{{ last }} · 提醒卡右上角的周标签可以往前翻周，数字随之重新计数</p>
  </div>
</template>

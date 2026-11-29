<script setup lang="ts">
import { ref } from 'vue';
import {
  MeiButton,
  MeiDirectionProvider,
  MeiTag,
  MeiTagGroup,
  RiBookOpenLine,
  RiBugLine,
  RiSparklingLine,
  type TagItem,
} from '@mei/ui';

const skills = ref<TagItem[]>([
  { id: 'react', label: 'React' },
  { id: 'typescript', label: 'TypeScript' },
  { id: 'vue', label: 'Vue', color: 'lime' },
]);
const drop = (keys: Set<string | number>) => {
  skills.value = skills.value.filter((skill) => !keys.has(skill.id));
};
const period = ref(new Set<string | number>(['week']));
const rtlSkills = ref<TagItem[]>([
  { id: 'design', label: 'التصميم' },
  { id: 'code', label: 'البرمجة' },
]);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">可移除的标签</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[320px]">
          <MeiTagGroup label="技能" :items="skills" :on-remove="drop" empty-state="还没有技能。" />
        </div>
        <div class="flex flex-col items-center gap-3">
          <MeiTagGroup label="标签">
            <MeiTag id="bug" color="rose" :icon="RiBugLine">缺陷</MeiTag>
            <MeiTag id="feature" color="lime" :icon="RiSparklingLine">新功能</MeiTag>
            <MeiTag id="docs" color="cyan" :icon="RiBookOpenLine">文档</MeiTag>
          </MeiTagGroup>
          <MeiButton variant="secondary" size="small" @click="skills = [{ id: 'react', label: 'React' }, { id: 'typescript', label: 'TypeScript' }, { id: 'vue', label: 'Vue', color: 'lime' }]">
            重置技能
          </MeiButton>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">颜色和尺寸</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[320px]">
          <MeiTagGroup label="颜色">
            <MeiTag id="neutral">中性</MeiTag>
            <MeiTag id="blue" color="blue">蓝色</MeiTag>
            <MeiTag id="purple" color="purple">紫色</MeiTag>
            <MeiTag id="rose" color="rose">玫红</MeiTag>
            <MeiTag id="amber" color="yellow">琥珀</MeiTag>
            <MeiTag id="cyan" color="cyan">青色</MeiTag>
            <MeiTag id="disabled" is-disabled>禁用</MeiTag>
          </MeiTagGroup>
        </div>
        <div class="w-full max-w-[320px]">
          <MeiTagGroup v-model="period" label="小尺寸" size="small" selection-mode="single" hint="单选：选中项填充强调色">
            <MeiTag id="day">今天</MeiTag>
            <MeiTag id="week">本周</MeiTag>
            <MeiTag id="month">本月</MeiTag>
          </MeiTagGroup>
        </div>
        <div class="w-full max-w-[320px]">
          <MeiTagGroup label="多选" selection-mode="multiple" :default-selected-keys="['design', 'css']">
            <MeiTag id="design">设计</MeiTag>
            <MeiTag id="css">CSS</MeiTag>
            <MeiTag id="a11y">无障碍</MeiTag>
          </MeiTagGroup>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">从右向左</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiDirectionProvider locale="ar">
          <MeiTagGroup label="المهارات" :items="rtlSkills" :on-remove="(keys) => (rtlSkills = rtlSkills.filter((s) => !keys.has(s.id)))" />
        </MeiDirectionProvider>
      </div>
    </section>
  </div>
</template>

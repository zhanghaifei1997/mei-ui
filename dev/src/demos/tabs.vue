<script setup lang="ts">
import { ref } from 'vue';
import {
  MeiTab,
  MeiTabList,
  MeiTabPanel,
  MeiTabs,
  MeiPillTab,
  MeiPillTabList,
  RiGlobalLine,
  RiInfinityLine,
  RiLayoutGridLine,
  RiLineChartLine,
  RiNotification4Line,
} from '@mei/ui';

const section = ref('components');
const view = ref('changes');
const scope = ref('首页');
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiTabs default-value="components" class="w-full max-w-[420px]">
          <MeiTabList aria-label="分区">
            <MeiTab value="components" :count="48">组件</MeiTab>
            <MeiTab value="blocks" :count="6">区块</MeiTab>
            <MeiTab value="charts">图表</MeiTab>
          </MeiTabList>
        </MeiTabs>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">带面板</h2>
      <div class="flex min-h-52 flex-col items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiTabs v-model="section" class="w-full max-w-[520px]">
          <MeiTabList aria-label="组件库">
            <MeiTab value="components" :icon="RiLayoutGridLine" :count="48">组件</MeiTab>
            <MeiTab value="blocks" :icon="RiLayoutGridLine" is-disabled>区块</MeiTab>
            <MeiTab value="charts" :icon="RiLineChartLine">图表</MeiTab>
          </MeiTabList>
          <MeiTabPanel value="components" class="text-body-regular text-text-secondary">
            48 个组件：按钮、输入框、浮层和表格。用方向键在标签之间移动。
          </MeiTabPanel>
          <MeiTabPanel value="blocks" class="text-body-regular text-text-secondary">这个例子里「区块」被禁用了。</MeiTabPanel>
          <MeiTabPanel value="charts" class="text-body-regular text-text-secondary">订单和收入图表卡。</MeiTabPanel>
        </MeiTabs>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">纵向</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiTabs default-value="notifications" orientation="vertical" class="w-full max-w-[420px]">
          <MeiTabList aria-label="设置" class="flex-col border-b-0">
            <MeiTab value="account">账户</MeiTab>
            <MeiTab value="notifications" :icon="RiNotification4Line">通知</MeiTab>
            <MeiTab value="billing">账单</MeiTab>
          </MeiTabList>
          <MeiTabPanel value="notifications" class="text-body-regular text-text-secondary">邮件、推送和 Slack。</MeiTabPanel>
        </MeiTabs>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">胶囊标签</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col items-center gap-2">
          <MeiPillTabList>
            <MeiPillTab :icon="RiInfinityLine" :is-selected="view === 'changes'" @select="view = 'changes'">变更</MeiPillTab>
            <MeiPillTab :icon="RiGlobalLine" :is-selected="view === 'browser'" @select="view = 'browser'">浏览器</MeiPillTab>
          </MeiPillTabList>
          <span class="text-caption-1-medium text-text-tertiary">蓝色 · 面板切换</span>
        </div>
        <div class="flex flex-col items-center gap-2">
          <MeiPillTabList>
            <MeiPillTab v-for="item in ['首页', '已分配', '提及']" :key="item" variant="gray" :is-selected="scope === item" @select="scope = item">
              {{ item }}
            </MeiPillTab>
          </MeiPillTabList>
          <span class="text-caption-1-medium text-text-tertiary">灰色 · 范围 / 筛选</span>
        </div>
      </div>
    </section>
  </div>
</template>

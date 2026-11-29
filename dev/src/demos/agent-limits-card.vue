<script setup lang="ts">
import { ref } from 'vue';
import { MeiAgentLimitsCard, MeiButton, type AgentUsageLimit } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 AgentLimitsCard，未使用其源码。
const limits: AgentUsageLimit[] = [
  { label: '5 小时额度', used: 0.38, resets: '2 小时 46 分钟后重置' },
  { label: '每周 · 全部模型', used: 0.03, resets: '周二 15:00 重置' },
  { label: '每周 · 高级模型', used: 0.05, resets: '周二 15:00 重置' },
];
const expanded = ref(true);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">展开的明细</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        上下文窗口按用途分段；点表头展开每一段的令牌数，工具组还能再点开看成员。标记为「延迟加载」的段只列出、不计入总数。
      </p>
      <div class="flex min-h-[320px] items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiAgentLimitsCard
          v-model:expanded="expanded"
          :context="{
            max: 1_000_000,
            segments: [
              { label: '对话消息', tokens: 486_000 },
              { label: '系统工具', tokens: 92_000 },
              { label: 'MCP 工具', tokens: 71_000 },
              { label: '技能', tokens: 38_000, color: 'var(--color-chart-8)' },
              { label: 'MCP 工具（延迟加载）', tokens: 69_900, deferred: true },
            ],
            groups: [
              {
                label: 'MCP 工具',
                tokens: 140_900,
                items: [
                  { label: '浏览器', tokens: 62_400 },
                  { label: '文件系统', tokens: 41_300 },
                  { label: 'git', tokens: 37_200 },
                ],
              },
            ],
          }"
          plan="Max（5 倍）"
          plan-href="#"
          :limits="limits"
        />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">收起与只有限制</h2>
      <div class="flex flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiAgentLimitsCard
          :context="{ max: 200_000, segments: [{ label: '对话消息', tokens: 61_000 }, { label: '系统工具', tokens: 24_000 }] }"
          plan="Pro"
          :limits="limits.slice(0, 1)"
        />
        <MeiAgentLimitsCard :context="{ max: 200_000, segments: [{ label: '对话消息', tokens: 940 }, { label: '系统工具', tokens: 160 }] }" />
      </div>
      <div class="mt-4 flex justify-center">
        <MeiButton variant="secondary" size="small" @click="expanded = !expanded">切换上面第一张卡的明细</MeiButton>
      </div>
    </section>
  </div>
</template>

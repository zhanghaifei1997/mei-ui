<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { MeiAgentThinking, MeiComposerLoader, MeiSlider, RiArrowUpLine } from '@mei/ui';

/*
 * 上游文档里的 Composer（agent-chat/agent-composer）属于 Pro 模板，不在 MIT 免费层，这里没有移植。
 * 演示页用一个最简的占位输入条代替：背景透明、不带阴影——MeiComposerLoader 自己画药丸表面，光带叠在它上面。
 */

/* 在一次谈话中：发送 → 光带淡入 + 思考状态出现 → 回复到达 → 一切淡出 */
const waiting = ref(true);
let timer: ReturnType<typeof setTimeout> | undefined;
const reply = () => {
  waiting.value = false;
};
const send = () => {
  if (waiting.value) return;
  waiting.value = true; // 光带淡入，思考状态出现
  timer = setTimeout(reply, 3200); // 回复到达——一切淡出
};
onMounted(() => {
  timer = setTimeout(reply, 3200);
});
onUnmounted(() => clearTimeout(timer));

/* 编辑器本身：预设的几种表面 */
const presets: { title: string; note: string; props: Record<string, unknown> }[] = [
  { title: '默认', note: '颜色 4 色 · 速度 4.5s · 弧长 120° · 强度 0.7 · 光晕 16', props: {} },
  { title: '反向', note: '反方向转（reverse）', props: { reverse: true } },
  { title: '固定圆角', note: 'radius=26（省略则为完整药丸）', props: { radius: 26 } },
  { title: '只有光晕', note: 'bloom-only：没有线和内圈辉光，留给另一束光来领头', props: { bloomOnly: true } },
  { title: '两端渐隐', note: 'taper=0.6', props: { taper: 0.6 } },
  { title: '滤色叠加', note: 'blend="screen"：读起来像表面上的光', props: { blend: 'screen' } },
];

/* 出厂参数已调好，按需按表面覆盖 */
const speed = ref(4.5);
const arc = ref(120);
const intensity = ref(0.7);
const bloom = ref(16);
const bloomStrength = ref(0.3);
const line = ref(2.5);
const taper = ref(0);
const offset = ref(0);
const colors = ref(['#5eead4', '#46baec', '#e633a4', '#00faa7']);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">在一次谈话中</h2>
      <div class="flex min-h-52 flex-col justify-end gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="mx-auto flex w-full max-w-2xl flex-col gap-4">
          <!-- {waiting && <AgentThinking variant="infinity" />} -->
          <div class="flex min-h-6 items-center">
            <MeiAgentThinking v-if="waiting" variant="infinity" />
          </div>
          <!-- <ComposerLoader active={waiting}><Composer className="bg-transparent shadow-none" /></ComposerLoader> -->
          <MeiComposerLoader :active="waiting">
            <div class="flex w-full items-center gap-2 px-5 py-2.5">
              <span class="flex-1 text-body-regular text-text-tertiary">随便问点什么…</span>
              <button
                type="button"
                aria-label="发送"
                class="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-accent-500 text-text-white"
                @click="send"
              >
                <RiArrowUpLine class="size-5" aria-hidden="true" />
              </button>
            </div>
          </MeiComposerLoader>
          <p class="text-caption-1-medium text-text-tertiary">
            等待回复时加载器为激活状态：光带 450ms 淡入，思考状态同时出现；回复落地后一起淡出。点发送按钮可以重放。
          </p>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">编辑器本身</h2>
      <div class="flex min-h-52 flex-col gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div v-for="preset in presets" :key="preset.title" class="flex flex-wrap items-center gap-x-8 gap-y-3">
          <div class="w-40 shrink-0">
            <p class="text-body-medium text-text-primary">{{ preset.title }}</p>
            <p class="text-caption-1-medium text-text-tertiary">{{ preset.note }}</p>
          </div>
          <MeiComposerLoader class="min-w-0 flex-1" v-bind="preset.props">
            <div class="flex w-full items-center gap-2 px-5 py-2.5">
              <span class="flex-1 text-body-regular text-text-tertiary">随便问点什么…</span>
            </div>
          </MeiComposerLoader>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">调参</h2>
      <div class="flex min-h-52 flex-col gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiComposerLoader :colors="colors as [string, string, string, string]" :speed="speed" :arc="arc" :intensity="intensity" :bloom="bloom" :bloom-strength="bloomStrength" :line="line" :taper="taper" :offset="offset">
          <div class="flex w-full items-center gap-2 px-5 py-2.5">
            <span class="flex-1 text-body-regular text-text-tertiary">随便问点什么…</span>
            <button type="button" aria-label="发送" class="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-accent-500 text-text-white">
              <RiArrowUpLine class="size-5" aria-hidden="true" />
            </button>
          </div>
        </MeiComposerLoader>

        <div class="grid grid-cols-1 gap-x-10 gap-y-6 sm:grid-cols-2">
          <MeiSlider v-model="speed" label="每圈秒数" :thumb-labels="['每圈秒数']" :min-value="1" :max-value="10" :step="0.1" />
          <MeiSlider v-model="arc" label="弧长（度）" :thumb-labels="['弧长']" :min-value="30" :max-value="360" :step="5" />
          <MeiSlider v-model="intensity" label="强度" :thumb-labels="['强度']" :min-value="0" :max-value="1" :step="0.05" />
          <MeiSlider v-model="bloom" label="光晕（px）" :thumb-labels="['光晕']" :min-value="0" :max-value="40" :step="1" />
          <MeiSlider v-model="bloomStrength" label="光晕强度" :thumb-labels="['光晕强度']" :min-value="0" :max-value="1" :step="0.05" />
          <MeiSlider v-model="line" label="线宽（px）" :thumb-labels="['线宽']" :min-value="1" :max-value="6" :step="0.5" />
          <MeiSlider v-model="taper" label="两端渐隐" :thumb-labels="['两端渐隐']" :min-value="0" :max-value="1" :step="0.05" />
          <MeiSlider v-model="offset" label="偏移" :thumb-labels="['偏移']" :min-value="0" :max-value="1" :step="0.01" />
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <span class="text-body-medium text-text-secondary">四个渐变色（从左到右）</span>
          <label v-for="(color, index) in colors" :key="index" class="flex items-center gap-2">
            <input v-model="colors[index]" type="color" class="size-7 cursor-pointer rounded-full border border-border-button-default bg-transparent p-0" :aria-label="`颜色 ${index + 1}`" />
            <code class="font-mono text-caption-1-medium text-text-secondary">{{ colors[index] }}</code>
          </label>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  AGENT_FACES,
  AVATAR_COLORS,
  AVATAR_SHAPES,
  FOLD_CONFIG,
  MeiAgentAvatar,
  MeiButton,
  MeiSegmentedControl,
  MeiSegmentedControlItem,
  MeiSlider,
  type AgentFace,
  type AgentFoldShape,
  type AgentLookAt,
  type AgentShape,
} from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 AgentAvatar，未使用其源码。
const shape = ref<AgentShape>('cloud');
const face = ref<AgentFace>('thinking');
const color = ref('peach');
const talking = ref(false);
const shapeLabel = computed(() => AVATAR_SHAPES.find((entry) => entry.id === shape.value)?.label ?? '');
const faceLabel = computed(() => AGENT_FACES.find((entry) => entry.id === face.value)?.label ?? '');
const colorLabel = computed(() => AVATAR_COLORS.find((entry) => entry.id === color.value)?.label ?? color.value);

// config：纸的折法、错开的深度、眼睛的空闲目光
const FOLDS: { id: AgentFoldShape; label: string }[] = [
  { id: 'stack', label: '松散一叠' },
  { id: 'slender', label: '齐整一摞' },
  { id: 'fan', label: '扇开' },
  { id: 'corner', label: '探出一角' },
];
const LOOKS: { id: AgentLookAt; label: string }[] = [
  { id: 'center', label: '居中' },
  { id: 'wander', label: '游移' },
  { id: 'follow', label: '跟随' },
];
const fold = ref<AgentFoldShape>('slender');
const depth = ref(15);
const lookAt = ref<AgentLookAt>('wander');
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">九种形状 × 十六种表情</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">纸片质感（颗粒滤镜 + 叠纸边缘），空闲时轻轻漂浮、隔一会儿眨眼；鼠标悬停会歪一下头。</p>
      <div class="rounded-3xl border border-border-button-default bg-background-secondary-default p-8">
        <div class="flex flex-wrap items-center gap-x-10 gap-y-6">
          <label v-for="entry in AVATAR_SHAPES" :key="entry.id" class="flex cursor-pointer flex-col items-center gap-2">
            <input v-model="shape" type="radio" :value="entry.id" class="sr-only" />
            <MeiAgentAvatar :shape="entry.id" face="happy" color="peach" :size="72" :label="entry.label" :class="shape === entry.id && 'ring-2 ring-border-focus-ring ring-offset-4 ring-offset-background-secondary-default rounded-full'" />
            <span class="text-caption-1-regular text-text-secondary">{{ entry.label }}</span>
          </label>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">拼一拼</h2>
      <div class="flex flex-col gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex items-center gap-10">
          <MeiAgentAvatar :shape="shape" :face="face" :color="color" :size="200" :talking="talking" :label="`${shapeLabel}，${faceLabel}`" />
          <div class="flex flex-col gap-3">
            <MeiButton :variant="talking ? 'primary' : 'secondary'" @click="talking = !talking">{{ talking ? '不说话了' : '说话' }}</MeiButton>
            <p class="text-caption-1-regular text-text-tertiary">颜色：{{ colorLabel }}</p>
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <MeiButton v-for="entry in AGENT_FACES" :key="entry.id" size="small" :variant="face === entry.id ? 'primary' : 'secondary'" @click="face = entry.id">{{ entry.label }}</MeiButton>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button
            v-for="entry in AVATAR_COLORS"
            :key="entry.id"
            type="button"
            class="size-7 cursor-pointer rounded-full outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            :class="color === entry.id && 'ring-2 ring-border-focus-ring ring-offset-2 ring-offset-background-primary-default'"
            :style="{ background: `radial-gradient(circle closest-side, ${entry.light} 0%, ${entry.dark} 100%)` }"
            :aria-label="entry.label"
            :aria-pressed="color === entry.id"
            @click="color = entry.id"
          />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸与暗色</h2>
      <div class="flex flex-wrap items-end gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiAgentAvatar shape="star" face="excited" color="tangerine" :size="28" label="小" />
        <MeiAgentAvatar shape="heart" face="shy" color="rose" :size="40" label="中" />
        <MeiAgentAvatar shape="shield" face="focused" color="sky" :size="64" label="大" />
        <MeiAgentAvatar shape="flower" face="calm" color="mint" :size="96" :animated="false" label="静止" />
        <MeiAgentAvatar shape="diamond" face="amazed" color="#c4b5fd" :size="96" label="自定义颜色" />
        <div class="rounded-2xl bg-neutral-900 p-6">
          <MeiAgentAvatar shape="squircle" face="wink" color="cyan" :size="96" label="深色背景" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">折叠与目光</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        配置对象（config）管纸的折法和眼睛的空闲目光，没写的字段取 <code class="font-mono">FOLD_CONFIG</code> 的默认值。四种折法并排，深度滑块对它们一起生效；
        目光选「跟随」时，眼睛会跟着鼠标走。
      </p>
      <div class="flex flex-col gap-6 rounded-3xl border border-border-button-default bg-background-secondary-default p-8">
        <div class="flex flex-wrap items-end gap-x-10 gap-y-6">
          <button
            v-for="entry in FOLDS"
            :key="entry.id"
            type="button"
            class="flex cursor-pointer flex-col items-center gap-2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            :aria-pressed="fold === entry.id"
            @click="fold = entry.id"
          >
            <MeiAgentAvatar
              face="curious"
              color="peach"
              :size="110"
              :config="{ foldShape: entry.id, foldDepth: depth, lookAt }"
              :label="entry.label"
              :class="fold === entry.id && 'ring-2 ring-border-focus-ring ring-offset-4 ring-offset-background-secondary-default rounded-3xl'"
            />
            <span class="text-caption-1-regular text-text-secondary">{{ entry.label }}</span>
          </button>
        </div>
        <div class="flex flex-wrap items-center gap-6">
          <!-- 和文档片段同款：展开默认值再覆盖三个字段 -->
          <MeiAgentAvatar shape="cloud" face="happy" color="sky" :size="162" :config="{ ...FOLD_CONFIG, foldShape: fold, foldDepth: depth, lookAt }" label="自定义配置" />
          <div class="flex min-w-[260px] max-w-[360px] flex-1 flex-col gap-4">
            <div>
              <p class="mb-1.5 text-caption-1-medium text-text-secondary">深度 · {{ depth }}</p>
              <MeiSlider v-model="depth" :min-value="0" :max-value="30" :step="1" thumb-label="折叠深度" aria-label="折叠深度" />
            </div>
            <div>
              <p class="mb-1.5 text-caption-1-medium text-text-secondary">目光</p>
              <MeiSegmentedControl v-model="lookAt" aria-label="目光方向">
                <MeiSegmentedControlItem v-for="entry in LOOKS" :key="entry.id" :id="entry.id">{{ entry.label }}</MeiSegmentedControlItem>
              </MeiSegmentedControl>
            </div>
            <p class="text-caption-1-regular text-text-tertiary">foldShape：点上面任意一个头像切换；foldDepth：拖动深度滑块；lookAt：选目光方向。深度为 0 时几张纸完全对齐，看不到纸边。</p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

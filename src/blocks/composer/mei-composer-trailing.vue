<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * The controls at the end of a composer: the model picker, the microphone,
 * and send — which turns into stop while the agent is working. While the
 * microphone listens its icon gives way to a row of dancing bars.
 *
 * Internal: use it through MeiComposer and MeiComposerPanel.
 */
import type { ModelProvider } from './composer-types';

export interface ComposerTrailingProps {
  disabled?: boolean;
  /** Nothing to send yet. */
  canSend?: boolean;
  /** The agent is working: send becomes stop. */
  working?: boolean;
  /** The microphone is listening. */
  listening?: boolean;
  glass?: boolean;
  showModel?: boolean;
  showMic?: boolean;
  providers?: ModelProvider[];
  model?: string;
  defaultModel?: string;
  effort?: number;
  defaultEffort?: number;
  labels?: ComposerTrailingLabels;
}

export interface ComposerTrailingLabels {
  mic?: string;
  stopListening?: string;
  send?: string;
  stop?: string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { RiArrowUpLine, RiMicLine, RiStopFill } from '@/icons/generated/index';
import { cx } from '@/utils/cx';
import MeiModelPicker from './mei-model-picker.vue';

defineOptions({ name: 'MeiComposerTrailing' });

const props = withDefaults(defineProps<ComposerTrailingProps>(), {
  disabled: false,
  canSend: true,
  working: false,
  listening: false,
  glass: false,
  showModel: true,
  showMic: true,
  providers: () => [],
  model: undefined,
  defaultModel: 'openai/gpt-5-mini',
  effort: undefined,
  defaultEffort: 2,
  labels: undefined,
});
const emit = defineEmits<{
  send: [];
  stop: [];
  micToggle: [listening: boolean];
  'update:model': [model: string];
  modelChange: [model: string];
  'update:effort': [effort: number];
  effortChange: [effort: number];
}>();

/** Equalizer bars for the listening mic; each drifts on its own clock. */
const BARS = [
  { duration: '0.9s', delay: '0s', height: 'h-3' },
  { duration: '0.7s', delay: '-0.2s', height: 'h-4' },
  { duration: '1.1s', delay: '-0.5s', height: 'h-3.5' },
  { duration: '0.8s', delay: '-0.35s', height: 'h-2.5' },
] as const;

// The glass look lives on the controls themselves: each keeps its shape and
// picks up a translucent fill, a blur of what is behind it and a wet edge
const GLASS = 'mei-composer-glass';

const micClasses = computed(() =>
  cx(
    'relative flex size-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-border-button-default bg-foreground-full text-foreground-icon-primary shadow-xs outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:cursor-not-allowed disabled:opacity-50',
    props.listening && 'border-accent-500 text-accent-600',
    props.glass && GLASS,
  ),
);
const sendClasses = computed(() =>
  cx(
    'relative flex size-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-linear-to-b from-accent-500 to-accent-600 text-foreground-full shadow-xs outline-none transition-opacity duration-150 hover:brightness-105 focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:cursor-not-allowed disabled:opacity-40',
    props.glass && GLASS,
  ),
);
</script>

<template>
  <div class="flex shrink-0 items-center gap-4">
    <MeiModelPicker
      v-if="props.showModel"
      :providers="props.providers"
      :model="props.model"
      :default-model="props.defaultModel"
      :effort="props.effort"
      :default-effort="props.defaultEffort"
      :class="props.glass && GLASS"
      @update:model="(value) => emit('update:model', value)"
      @change="(value) => emit('modelChange', value)"
      @update:effort="(value) => emit('update:effort', value)"
      @effort-change="(value) => emit('effortChange', value)"
    />

    <div class="flex items-center gap-2 pl-1.5">
      <button
        v-if="props.showMic"
        type="button"
        :aria-pressed="props.listening"
        :aria-label="props.listening ? (props.labels?.stopListening ?? '停止聆听') : (props.labels?.mic ?? '语音输入')"
        :disabled="props.disabled"
        :class="micClasses"
        @click="emit('micToggle', !props.listening)"
      >
        <RiMicLine v-if="!props.listening" class="size-5" aria-hidden="true" />
        <!-- The class is the MIT stylesheet's own bar animation (globals.css) -->
        <span v-else class="flex h-5 items-center gap-[2px]" aria-hidden="true">
          <span
            v-for="bar in BARS"
            :key="bar.delay"
            class="bui-composer-mic-bar w-[2.5px] origin-center rounded-full bg-accent-500"
            :class="bar.height"
            :style="{ animationDuration: bar.duration, animationDelay: bar.delay }"
          />
        </span>
      </button>

      <button v-if="props.working" type="button" :aria-label="props.labels?.stop ?? '停止'" class="relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-foreground-icon-primary text-foreground-full shadow-xs outline-none transition-colors duration-150 hover:bg-foreground-icon-secondary focus-visible:ring-2 focus-visible:ring-border-focus-ring" @click="emit('stop')">
        <RiStopFill class="size-5" aria-hidden="true" />
      </button>
      <button
        v-else
        type="button"
        :aria-label="props.labels?.send ?? '发送消息'"
        :disabled="props.disabled || !props.canSend"
        :class="sendClasses"
        @click="emit('send')"
      >
        <RiArrowUpLine class="size-5" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

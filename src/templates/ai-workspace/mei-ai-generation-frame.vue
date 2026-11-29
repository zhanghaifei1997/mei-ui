<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's generation frame.
 *
 * What an image generation looks like while it happens. The frame opens into
 * the conversation; its canvas fills with rings spreading from the middle
 * while a countdown runs; then the picture is uncovered from the centre
 * outward through a soft-edged hole. Under it, a row to copy the prompt or
 * say whether the result was good, and one to try again.
 *
 *   <MeiAiGenerationFrame :prompt="prompt" :src="url" alt="…" :duration="4000" @revealed="ready" />
 *   <MeiAiGenerationFrame :prompt="prompt" :progress="0.62" stage-label="正在细化光影" />
 *
 * `running` plays the sequence again from the start (a new picture); with
 * `src` already given and `playing` off, the picture is simply shown.
 *
 * The wait can be the model's or the timer's. With `progress` the host reports
 * how far along the picture is and what is being done to it, and the frame
 * follows; without it the canvas counts down for `duration` and asks for the
 * picture with `ready`. Either way `src` uncovers it.
 */
export interface AiGenerationFrameProps {
  prompt: string;
  /** The finished picture. Leave it out while it is still being made: the frame keeps waiting. */
  src?: string;
  alt?: string;
  /** How long the canvas ripples before the picture appears, ms, when no `progress` is given. Default 4200. */
  duration?: number;
  /** Play the sequence on mount and whenever it is set again to `true`. Default on. */
  playing?: boolean;
  /** How far along the picture is, 0–1, as the model reports it. Given, the frame follows it instead of its countdown. */
  progress?: number;
  /** What the model is doing right now, shown under the progress ("正在细化光影"). */
  stageLabel?: string;
  /** The picture's box, as a width / height pair. Default 4 / 3. */
  aspect?: string;
  /** `false` hides "下载". Default true. */
  showDownload?: boolean;
  /** The saved file's name; the alt text, or the picture's own, when left out. */
  downloadName?: string;
  ariaLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import { RiCheckLine, RiDownload2Line, RiFileCopyLine, RiRefreshLine, RiThumbDownLine, RiThumbUpLine } from '@/icons/generated/index';
import { downloadUrl } from '@/utils/download';

defineOptions({ name: 'MeiAiGenerationFrame' });

const props = withDefaults(defineProps<AiGenerationFrameProps>(), {
  src: undefined,
  alt: '',
  duration: 4200,
  playing: true,
  progress: undefined,
  stageLabel: undefined,
  aspect: '4 / 3',
  showDownload: true,
  downloadName: undefined,
  ariaLabel: undefined,
});
const emit = defineEmits<{
  /** The countdown is over: the host hands over the picture with `src`. Not fired while `progress` drives the wait. */
  ready: [];
  /** The picture has been uncovered. */
  revealed: [];
  copy: [prompt: string];
  feedback: [verdict: 'up' | 'down'];
  regenerate: [];
  /** "下载" was pressed. The frame saves the picture itself first (a new tab when the browser will not let it). */
  download: [src: string];
}>();

/* The sequence: opening, rippling (with a countdown or the model's progress), uncovering, done */
type Stage = 'opening' | 'rippling' | 'revealing' | 'done';
const stage = ref<Stage>(props.playing ? 'opening' : 'done');
const left = ref(0);
const copied = ref(false);
const verdict = ref<'up' | 'down' | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;
let ticker: ReturnType<typeof setInterval> | undefined;

/** The model's progress as a whole percent, or null while the timer drives the wait. */
const percent = computed(() => (props.progress === undefined ? null : Math.round(Math.min(1, Math.max(0, props.progress)) * 100)));

const clear = () => {
  clearTimeout(timer);
  clearInterval(ticker);
};
/** From the top: the frame opens, the canvas ripples for `duration`, then the countdown asks for the picture. */
const play = () => {
  clear();
  verdict.value = null;
  // The host reports the progress: no countdown to run
  if (percent.value !== null) {
    stage.value = 'rippling';
    return;
  }
  stage.value = 'opening';
  timer = setTimeout(() => {
    stage.value = 'rippling';
    const until = performance.now() + props.duration;
    left.value = Math.ceil(props.duration / 1000);
    ticker = setInterval(() => {
      const remaining = until - performance.now();
      left.value = Math.max(0, Math.ceil(remaining / 1000));
      if (remaining <= 0) {
        clearInterval(ticker);
        emit('ready');
      }
    }, 200);
  }, 420);
};
watch(
  () => props.playing,
  (playing) => {
    if (playing) play();
    else {
      clear();
      stage.value = props.src ? 'done' : 'rippling';
    }
  },
);
// Progress arrives after the countdown started: the model takes over from the timer
watch(percent, (value) => {
  if (value !== null && stage.value !== 'done') {
    clear();
    stage.value = 'rippling';
  }
});
// The picture arrives: uncover it
watch(
  () => props.src,
  (src) => {
    if (!src) return;
    clear();
    stage.value = 'revealing';
    timer = setTimeout(() => {
      stage.value = 'done';
      emit('revealed');
    }, 900);
  },
);
if (props.playing) play();
onUnmounted(clear);

const status = computed(() => {
  if (stage.value === 'opening') return '准备画布';
  if (stage.value === 'rippling') return props.stageLabel ?? (percent.value !== null ? `生成中 ${percent.value}%` : '生成中');
  if (stage.value === 'revealing') return '正在呈现';
  return '';
});
const copy = async () => {
  emit('copy', props.prompt);
  try {
    await navigator.clipboard?.writeText(props.prompt);
    copied.value = true;
    setTimeout(() => (copied.value = false), 1600);
  } catch {
    // The browser said no: the prompt stays there to copy by hand
  }
};
const rate = (value: 'up' | 'down') => {
  verdict.value = value;
  emit('feedback', value);
};
const download = async () => {
  if (!props.src) return;
  emit('download', props.src);
  // The alt text is the picture's name when no other is given ("王冠云.png")
  await downloadUrl(props.src, props.downloadName ?? (props.alt || undefined));
};
</script>

<template>
  <figure class="mei-ai-frame flex min-w-0 flex-col gap-2" :aria-label="props.ariaLabel ?? props.prompt">
    <div class="relative w-full overflow-hidden rounded-2xl bg-background-primary-default" :style="{ aspectRatio: props.aspect }">
      <!-- The canvas while the picture is made: rings from the middle, the countdown or the model's progress in the middle of them -->
      <div v-if="stage !== 'done' || !props.src" class="absolute inset-0" aria-hidden="true">
        <span v-for="(delay, index) in [0, 0.8, 1.6]" :key="index" class="mei-ai-ripple absolute top-1/2 left-1/2 aspect-square w-[130%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-border-focus-ring" :style="{ animationDelay: `${delay}s` }" />
        <span v-if="stage === 'rippling' && percent !== null" class="absolute inset-0 flex flex-col items-center justify-center gap-1 text-center text-title-1-medium text-foreground-icon-tertiary tabular-nums">
          {{ percent }}%
          <span v-if="props.stageLabel" class="text-body-medium text-text-secondary">{{ props.stageLabel }}</span>
        </span>
        <span v-else-if="stage === 'rippling'" class="mei-ai-countdown absolute inset-0 flex items-center justify-center text-title-1-medium text-foreground-icon-tertiary tabular-nums">{{ left }} 秒</span>
      </div>
      <!-- The model's progress, along the bottom edge -->
      <div v-if="percent !== null && stage === 'rippling'" role="progressbar" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100" class="absolute inset-x-0 bottom-0 h-1 bg-background-tertiary-default">
        <div class="h-full bg-accent-500 transition-[width] duration-300 ease-out" :style="{ width: `${percent}%` }" />
      </div>

      <!-- The picture, uncovered from the centre -->
      <img v-if="props.src" :src="props.src" :alt="props.alt" class="absolute inset-0 size-full object-cover" :class="stage === 'revealing' && 'mei-ai-reveal'" />

      <span v-if="status" class="sr-only" role="status">{{ status }}</span>
    </div>

    <!-- What can be done with it -->
    <div v-if="stage === 'done' && props.src" class="flex flex-wrap items-center gap-1.5">
      <MeiButton size="xs" variant="ghost" :leading-icon="copied ? RiCheckLine : RiFileCopyLine" @click="copy">{{ copied ? '已复制' : '复制提示词' }}</MeiButton>
      <MeiButton v-if="props.showDownload" size="xs" variant="ghost" :leading-icon="RiDownload2Line" @click="download">下载</MeiButton>
      <MeiButton size="xs" :variant="verdict === 'up' ? 'primary' : 'ghost'" :leading-icon="RiThumbUpLine" :aria-pressed="verdict === 'up'" @click="rate('up')">不错</MeiButton>
      <MeiButton size="xs" :variant="verdict === 'down' ? 'primary' : 'ghost'" :leading-icon="RiThumbDownLine" :aria-pressed="verdict === 'down'" @click="rate('down')">不符合要求</MeiButton>
      <MeiButton size="xs" variant="ghost" class="ml-auto" :leading-icon="RiRefreshLine" @click="emit('regenerate')">重新生成</MeiButton>
    </div>
    <figcaption class="line-clamp-2 text-caption-1-regular text-text-tertiary">{{ props.prompt }}</figcaption>
  </figure>
</template>

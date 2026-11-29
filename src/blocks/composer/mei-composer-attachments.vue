<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's
 * ComposerWithAttachments.
 *
 * A two-row composer panel with a simulated upload queue. Files added to
 * `attachments` with a `progress` of 0 are queued: their tiles land one by
 * one, each with a ring that draws itself over `upload-duration`, a pause of
 * `upload-gap` before the next one starts, and `upload-complete` as each
 * lands. When the last one has landed, `all-uploaded` fires once.
 *
 * The upload is simulated — there is no network here. Feed real progress by
 * writing `progress` on each attachment yourself and leave this component's
 * queue out (`running` off), or use MeiComposerPanel's `attachments` directly.
 *
 *   const files = ref<ComposerAttachment[]>([]);
 *   function attach(picked: File[]) {
 *     files.value = [...files.value, ...picked.map((file) => ({ id: crypto.randomUUID(), name: file.name, kind: attachmentKindOf(file), progress: 0 }))];
 *   }
 *   <MeiComposerAttachments v-model:attachments="files" :upload-duration="1100" :upload-gap="240" @all-uploaded="ready" />
 */
import type { ComposerAttachment } from './composer-types';

export interface ComposerAttachmentsProps {
  /** The files (`v-model:attachments`): queued ones carry `progress: 0`. */
  attachments?: ComposerAttachment[];
  defaultAttachments?: ComposerAttachment[];
  /** One simulated upload, ms. Default 1100. */
  uploadDuration?: number;
  /** Pause before the next ring starts, ms. Default 240. */
  uploadGap?: number;
  /** Run the queue. Off leaves queued files waiting. Default true. */
  running?: boolean;
  /** Pause before the first tile lands, ms. Default 120. */
  startDelay?: number;
  removeLabel?: (name: string) => string;
}
</script>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { useControllable } from '@/aria/controllable';
import MeiComposerPanel from './mei-composer-panel.vue';
import type { ComposerSubmit } from './mei-composer.vue';

defineOptions({ name: 'MeiComposerAttachments', inheritAttrs: false });

const props = withDefaults(defineProps<ComposerAttachmentsProps>(), {
  attachments: undefined,
  defaultAttachments: () => [],
  uploadDuration: 1100,
  uploadGap: 240,
  running: true,
  startDelay: 120,
  removeLabel: undefined,
});
const emit = defineEmits<{
  'update:attachments': [attachments: ComposerAttachment[]];
  attachmentsChange: [attachments: ComposerAttachment[]];
  uploadComplete: [attachment: ComposerAttachment];
  allUploaded: [];
  /** A queued attachment was removed before its tile landed. */
  removeAttachment: [id: string];
  /** Forwarded from the panel, declared here so listeners type-check. */
  attach: [source: 'device' | 'link' | 'repository'];
  submit: [submission: ComposerSubmit];
  learnMore: [];
}>();

const attachments = useControllable(
  () => props.attachments,
  () => props.defaultAttachments,
  (next) => {
    emit('update:attachments', next);
    emit('attachmentsChange', next);
  },
);
const patch = (id: string, changes: Partial<ComposerAttachment>) => {
  attachments.value = attachments.value.map((entry) => (entry.id === id ? { ...entry, ...changes } : entry));
};

/** Files whose tile is on screen: a tile appears when its upload starts. */
const started = reactive(new Set<string>());
const visible = computed(() => attachments.value.filter((entry) => started.has(entry.id)));

/* ------------------------------------------------------- the queue */

let run = 0;
let frame = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
/** A queue is running: calls to `pump` while it is only add files for it to pick up. */
let pumping = false;
const stop = () => {
  run += 1;
  pumping = false;
  cancelAnimationFrame(frame);
  clearTimeout(timer);
};
const wait = (ms: number, current: number) =>
  new Promise<boolean>((resolve) => {
    timer = setTimeout(() => resolve(current === run), ms);
  });
/** Eased 0→1 over `ms`, calling `step` with the progress so far. */
const animate = (ms: number, current: number, step: (t: number) => void) =>
  new Promise<boolean>((resolve) => {
    const startedAt = performance.now();
    const tick = (now: number) => {
      if (current !== run) return resolve(false);
      const t = Math.min(1, (now - startedAt) / ms);
      // Ease-out: a upload is mostly waiting, then it lands quickly
      step(1 - (1 - t) * (1 - t));
      if (t < 1) frame = requestAnimationFrame(tick);
      else resolve(true);
    };
    frame = requestAnimationFrame(tick);
  });

const pump = async () => {
  // Already running: the loop comes round for the new files by itself
  if (pumping) return;
  pumping = true;
  const current = ++run;
  try {
    if (!(await wait(props.startDelay, current))) return;
    for (;;) {
      if (current !== run || !props.running) return;
      const next = attachments.value.find((entry) => !started.has(entry.id));
      if (!next) return;
      started.add(next.id);
      const alive = await animate(props.uploadDuration, current, (t) => patch(next.id, { progress: Math.round(t * 100) }));
      if (!alive) return;
      patch(next.id, { progress: undefined });
      emit('uploadComplete', { ...next, progress: undefined });
      // The queue may have grown while this one uploaded: drained only when nothing waits
      if (!attachments.value.some((entry) => !started.has(entry.id))) emit('allUploaded');
      if (!(await wait(props.uploadGap, current))) return;
    }
  } finally {
    // A queue that was stopped has handed the flag to whoever runs next
    if (current === run) pumping = false;
  }
};

onMounted(pump);
onUnmounted(stop);
// Watched one by one, so a progress update (the same count) is not taken for
// "files were added"; switching `running` off lets the upload in flight land
// and pauses the queue after it, on picks the next file up
watch([() => attachments.value.length, () => props.running], () => pump());

const remove = (id: string) => {
  const wasStarted = started.has(id);
  started.delete(id);
  attachments.value = attachments.value.filter((entry) => entry.id !== id);
  if (!wasStarted) emit('removeAttachment', id);
};

/** Forget every upload and queue all the files again. */
const restart = () => {
  stop();
  started.clear();
  attachments.value = attachments.value.map((entry) => ({ ...entry, progress: 0 }));
  pump();
};
defineExpose({ restart });
</script>

<template>
  <MeiComposerPanel
    v-bind="$attrs"
    :attachments="visible"
    :remove-label="props.removeLabel"
    @remove-attachment="remove"
    @attach="(source) => emit('attach', source)"
    @submit="(submission) => emit('submit', submission)"
    @learn-more="emit('learnMore')"
  />
</template>

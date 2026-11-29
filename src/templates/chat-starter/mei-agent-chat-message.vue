<script lang="ts">
/**
 * Ported from BoardUI 'components/application/agent-chat/agent-chat-message.tsx' (MIT),
 * grown from a plain-text bubble into a message made of parts.
 *
 * One turn in the transcript. A message is a list of parts — text, a reasoning
 * trace, tool calls, files — and each is drawn in order:
 *
 *   - text: paragraphs (or the host's own rich-text renderer through the
 *     `markdown` slot), each softening in out of a blur as it first appears
 *     and then only growing, so nothing already on screen ever re-animates;
 *   - reasoning: collapsible, open while it streams, folded once it is done;
 *   - tool calls: a card per call — running, complete or failed — with its
 *     input and output behind a disclosure;
 *   - files: the host's `file` slot, else an image when it is one.
 *
 *   <MeiAgentMessage :role="message.role" :parts="message.parts" :streaming="busy" />
 *   <MeiAgentMessage role="user" text="你好" />                      <!-- plain text still works -->
 *   <MeiAgentMessage :parts="parts" :actions="['copy']">
 *     <template #markdown="{ text }"><MarkdownIt :source="text" /></template>
 *   </MeiAgentMessage>
 *
 * MeiUI does not render markdown itself: no markdown library is forced on a
 * host. Give the `markdown` slot a renderer and every text part goes through
 * it; the slot receives the text so far and whether it is still streaming.
 *
 * The action row is deliberately mounted at all times and revealed on hover or
 * focus. Rendering it only on hover would make it unreachable by keyboard and
 * would shift the layout as the pointer moves across the transcript.
 */
import type { AgentMessagePart } from './agent-chat-types';

export type AgentMessageAction = 'copy' | 'read' | 'retry';

export interface AgentMessageProps {
  role: string;
  /** Plain text — the original API. The same as `parts: [{ type: 'text', text }]`. */
  text?: string;
  /** The message, part by part. When both are given, `parts` wins. */
  parts?: AgentMessagePart[];
  /** True while this message is still being streamed. */
  streaming?: boolean;
  /** When the message first appeared, for the hover timestamp. */
  at?: number;
  /** Which of the built-in actions the action row offers; `false` hides the row. Default copy and read aloud. */
  actions?: AgentMessageAction[] | false;
  /** Display names for tools (`toolName` → label). A tool not listed shows its name. */
  toolLabels?: Record<string, string>;
}

export interface AgentMessageMarkdownSlot {
  /** The text of one text part, complete so far. */
  text: string;
  /** This part is still arriving. */
  streaming: boolean;
  /** Index of the part in the message. */
  index: number;
}

export interface AgentMessageToolSlot {
  part: Extract<AgentMessagePart, { type: 'tool' }>;
  index: number;
}

export interface AgentMessageFileSlot {
  part: Extract<AgentMessagePart, { type: 'file' }>;
  index: number;
}

export interface AgentMessageActionsSlot {
  /** The message's text parts, joined. */
  text: string;
  streaming: boolean;
  copy: () => Promise<void>;
}
</script>

<script setup lang="ts">
import { computed, onUnmounted, ref, useId, watch } from 'vue';
import MeiSpinnerGlyph from '@/base/spinner/mei-spinner-glyph.vue';
import { ChevronDownSmall } from '@/foundations/icons/chevrons';
import {
  RiCheckboxCircleFill,
  RiCheckLine,
  RiErrorWarningFill,
  RiFileCopyLine,
  RiLightbulbLine,
  RiRefreshLine,
  RiToolsLine,
  RiVolumeMuteLine,
  RiVolumeUpLine,
} from '@/icons/generated/index';
import { useFormat } from '@/foundations/format';
import { agentMessageText } from './agent-chat-types';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiAgentMessage' });

const props = withDefaults(defineProps<AgentMessageProps>(), {
  text: undefined,
  parts: undefined,
  streaming: false,
  at: undefined,
  actions: () => ['copy', 'read'],
  toolLabels: () => ({}),
});
const emit = defineEmits<{ copy: [text: string]; read: [text: string]; retry: [] }>();
const slots = defineSlots<{
  markdown?: (scope: AgentMessageMarkdownSlot) => unknown;
  tool?: (scope: AgentMessageToolSlot) => unknown;
  file?: (scope: AgentMessageFileSlot) => unknown;
  actions?: (scope: AgentMessageActionsSlot) => unknown;
}>();

const format = useFormat();
const baseId = useId();

type TextPart = Extract<AgentMessagePart, { type: 'text' }>;
type ToolPart = Extract<AgentMessagePart, { type: 'tool' }>;
type FilePart = Extract<AgentMessagePart, { type: 'file' }>;

/** The parts to draw: `parts` when given, else the plain `text`. */
const list = computed<AgentMessagePart[]>(() => props.parts ?? (props.text !== undefined && props.text !== '' ? [{ type: 'text', text: props.text }] : []));
const isUser = computed(() => props.role === 'user');
const textParts = computed<TextPart[]>(() => list.value.filter((part): part is TextPart => part.type === 'text'));
const fileParts = computed<FilePart[]>(() => list.value.filter((part): part is FilePart => part.type === 'file'));
/** Everything said, for copy, read-aloud and the transcript: the text parts only. */
const fullText = computed(() => agentMessageText(list.value));
/** The last text part is the one still growing while the message streams. */
const lastTextIndex = computed(() => {
  for (let index = list.value.length - 1; index >= 0; index--) {
    if (list.value[index]?.type === 'text') return index;
  }
  return -1;
});

/*
 * Paragraphs, each softening in once as it first appears.
 *
 * The animation deliberately lives at the line level rather than the word
 * level (upstream's reasoning): animating words looks worse in practice — a
 * token arrives as a fragment, the blur-in plays on that fragment, and then
 * the fragment mutates to the finished word with no transition. A line mounts
 * exactly once (keyed by its index) and then only grows, so nothing ever
 * restarts or snaps. The entrance itself is the `mei-chat-line` CSS animation.
 */
const paragraphsOf = (text: string) => text.split('\n').filter((line) => line.trim() !== '');

/* ---------------------------------------------------------- reasoning */

/** Open while a trace is streaming; folded the moment it is done, until opened again. */
const openReasoning = ref(new Set<number>());

watch(
  list,
  (parts) => {
    let next: Set<number> | null = null;
    for (const [index, part] of parts.entries()) {
      if (part.type !== 'reasoning') continue;
      const streaming = part.state === 'streaming';
      if (streaming && !openReasoning.value.has(index)) (next ??= new Set(openReasoning.value)).add(index);
      if (!streaming && openReasoning.value.has(index)) (next ??= new Set(openReasoning.value)).delete(index);
    }
    if (next) openReasoning.value = next;
  },
  { immediate: true, flush: 'sync' },
);

const toggleReasoning = (index: number) => {
  const next = new Set(openReasoning.value);
  if (next.has(index)) next.delete(index);
  else next.add(index);
  openReasoning.value = next;
};

/* ------------------------------------------------------------- tools */

const openTools = ref(new Set<number>());
const toggleTool = (index: number) => {
  const next = new Set(openTools.value);
  if (next.has(index)) next.delete(index);
  else next.add(index);
  openTools.value = next;
};

const toolLabel = (part: ToolPart) => props.toolLabels[part.toolName] ?? part.toolName;
const toolStatus = (part: ToolPart) => (part.state === 'running' ? '运行中' : part.state === 'error' ? '失败' : '已完成');
const pretty = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value, null, 2));

/* ----------------------------------------------------------- actions */

const copied = ref(false);
const speaking = ref(false);
let copiedTimer: ReturnType<typeof setTimeout> | undefined;

// The check mark gives way to the copy icon again after a moment
watch(copied, (value) => {
  clearTimeout(copiedTimer);
  if (value) copiedTimer = setTimeout(() => (copied.value = false), 1600);
});

// Speech keeps running if the component goes away mid-sentence, so it is
// cancelled on unmount rather than left talking over the next screen.
onUnmounted(() => window.speechSynthesis?.cancel());

const copy = async () => {
  try {
    await navigator.clipboard.writeText(fullText.value);
    copied.value = true;
  } catch {
    // Clipboard access can be refused (insecure origin, denied permission).
    // Silently leaving the icon unchanged is better than a thrown error.
  }
  emit('copy', fullText.value);
};

const toggleSpeech = () => {
  const synth = typeof window === 'undefined' ? undefined : window.speechSynthesis;
  if (!synth) return;
  if (speaking.value) {
    synth.cancel();
    speaking.value = false;
    return;
  }
  const utterance = new SpeechSynthesisUtterance(fullText.value);
  utterance.lang = 'zh-CN';
  utterance.onend = () => (speaking.value = false);
  utterance.onerror = () => (speaking.value = false);
  synth.cancel();
  synth.speak(utterance);
  speaking.value = true;
  emit('read', fullText.value);
};

const actionsClass = computed(() =>
  cx(
    'flex items-center gap-1 transition-opacity duration-150',
    // Revealed on hover, and whenever a control inside has keyboard focus.
    props.streaming ? 'pointer-events-none opacity-0' : 'opacity-0 group-hover/message:opacity-100 focus-within:opacity-100',
  ),
);
const shownActions = computed(() => (props.actions === false ? [] : props.actions));

const timestamp = computed(() => (props.at ? new Date(props.at).toISOString() : null));
</script>

<template>
  <!-- The visitor's message: a bubble on the right. -->
  <div v-if="isUser" class="ms-auto flex w-fit max-w-[75%] flex-col items-end gap-1.5">
    <p v-for="(part, index) in textParts" :key="index" class="rounded-2xl bg-background-primary-default px-3 py-[11px] text-start text-body-regular break-words whitespace-pre-wrap text-text-primary shadow-card">
      {{ part.text }}
    </p>
    <template v-for="(part, index) in fileParts" :key="`file-${index}`">
      <img v-if="part.mediaType.startsWith('image/')" :src="part.url" :alt="part.name ?? '附件图片'" class="max-h-60 rounded-2xl" />
      <a v-else :href="part.url" target="_blank" rel="noreferrer" class="text-body-regular text-accent-600 break-all hover:underline">{{ part.name ?? part.url }}</a>
    </template>
  </div>

  <div v-else-if="list.length > 0" class="group/message flex flex-col gap-1 px-1">
    <div class="flex flex-col gap-3">
      <template v-for="(part, index) in list" :key="index">
        <!-- Reasoning trace: open while it streams, folded once done -->
        <div v-if="part.type === 'reasoning'" class="rounded-2lg border border-separator-border bg-background-primary-default/60">
          <button
            type="button"
            class="flex w-full cursor-pointer items-center gap-1.5 px-3 py-2 text-start text-body-2-medium text-text-tertiary outline-none hover:text-text-secondary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            :aria-expanded="openReasoning.has(index)"
            :aria-controls="`${baseId}-reasoning-${index}`"
            @click="toggleReasoning(index)"
          >
            <RiLightbulbLine class="size-4 shrink-0" aria-hidden="true" />
            <span>思考过程</span>
            <MeiSpinnerGlyph v-if="part.state === 'streaming'" size="sm" class="ms-auto text-foreground-icon-tertiary" />
            <ChevronDownSmall v-else :class="cx('ms-auto size-3.5 transition-transform duration-150', openReasoning.has(index) && 'rotate-180')" aria-hidden="true" />
          </button>
          <p v-if="openReasoning.has(index)" :id="`${baseId}-reasoning-${index}`" class="px-3 pb-3 text-body-2-regular text-text-secondary whitespace-pre-wrap">{{ part.text }}</p>
        </div>

        <!-- A tool call: running, complete or failed, its input and output behind a disclosure -->
        <slot v-else-if="part.type === 'tool'" name="tool" :part="part" :index="index">
          <div class="rounded-2lg border border-border-button-default bg-background-primary-default">
            <button
              type="button"
              class="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-start outline-none hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              :aria-expanded="openTools.has(index)"
              :aria-controls="`${baseId}-tool-${index}`"
              @click="toggleTool(index)"
            >
              <RiToolsLine class="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
              <span class="min-w-0 flex-1 truncate text-body-2-medium text-text-primary">{{ toolLabel(part) }}</span>
              <MeiSpinnerGlyph v-if="part.state === 'running'" size="sm" class="text-foreground-icon-tertiary" />
              <RiCheckboxCircleFill v-else-if="part.state === 'complete'" class="size-4 shrink-0 text-notification-success-foreground" aria-hidden="true" />
              <RiErrorWarningFill v-else class="size-4 shrink-0 text-text-error-primary" aria-hidden="true" />
              <span class="text-caption-1-regular text-text-tertiary">{{ toolStatus(part) }}</span>
              <ChevronDownSmall :class="cx('size-3.5 text-foreground-icon-tertiary transition-transform duration-150', openTools.has(index) && 'rotate-180')" aria-hidden="true" />
            </button>
            <div v-if="openTools.has(index)" :id="`${baseId}-tool-${index}`" class="flex flex-col gap-2 border-t border-separator-border px-3 py-2">
              <div v-if="part.input !== undefined" class="flex flex-col gap-0.5">
                <span class="text-caption-1-medium text-text-tertiary">输入</span>
                <pre class="overflow-x-auto rounded-md bg-background-secondary-default p-2 font-mono text-caption-1-regular text-text-secondary whitespace-pre-wrap">{{ pretty(part.input) }}</pre>
              </div>
              <div v-if="part.error" class="text-body-2-regular text-text-error-primary">{{ part.error }}</div>
              <div v-else-if="part.output !== undefined" class="flex flex-col gap-0.5">
                <span class="text-caption-1-medium text-text-tertiary">输出</span>
                <pre class="overflow-x-auto rounded-md bg-background-secondary-default p-2 font-mono text-caption-1-regular text-text-secondary whitespace-pre-wrap">{{ pretty(part.output) }}</pre>
              </div>
            </div>
          </div>
        </slot>

        <!-- A file: the host's rendering, else an image -->
        <slot v-else-if="part.type === 'file'" name="file" :part="part" :index="index">
          <img v-if="part.mediaType.startsWith('image/')" :src="part.url" :alt="part.name ?? '图片'" class="max-h-80 w-fit rounded-2xl" />
          <a v-else :href="part.url" target="_blank" rel="noreferrer" class="text-body-regular text-accent-600 break-all hover:underline">{{ part.name ?? part.url }}</a>
        </slot>

        <!-- Text: the host's rich-text renderer, else paragraphs -->
        <slot v-else-if="part.type === 'text' && part.text !== ''" name="markdown" :text="part.text" :streaming="streaming && index === lastTextIndex" :index="index">
          <p v-for="(paragraph, line) in paragraphsOf(part.text)" :key="line" class="mei-chat-line text-body-regular break-words text-text-primary">
            {{ paragraph }}<span v-if="streaming && index === lastTextIndex && line === paragraphsOf(part.text).length - 1" class="mei-chat-caret" aria-hidden="true" />
          </p>
        </slot>
      </template>
    </div>

    <!-- The action row: the host's, or copy / read aloud / retry -->
    <slot v-if="actions !== false" name="actions" :text="fullText" :streaming="streaming" :copy="copy">
      <div :class="actionsClass">
        <button
          v-if="shownActions.includes('copy')"
          type="button"
          :aria-label="copied ? '已复制' : '复制消息'"
          :title="copied ? '已复制' : '复制消息'"
          class="flex size-7 cursor-pointer items-center justify-center rounded-md text-foreground-icon-tertiary transition-colors hover:bg-background-primary-default hover:text-foreground-icon-secondary focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:outline-none"
          @click="copy"
        >
          <RiCheckLine v-if="copied" class="size-4" aria-hidden="true" />
          <RiFileCopyLine v-else class="size-4" aria-hidden="true" />
        </button>

        <button
          v-if="shownActions.includes('read')"
          type="button"
          :aria-label="speaking ? '停止朗读' : '朗读'"
          :title="speaking ? '停止朗读' : '朗读'"
          class="flex size-7 cursor-pointer items-center justify-center rounded-md text-foreground-icon-tertiary transition-colors hover:bg-background-primary-default hover:text-foreground-icon-secondary focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:outline-none"
          @click="toggleSpeech"
        >
          <RiVolumeMuteLine v-if="speaking" class="size-4" aria-hidden="true" />
          <RiVolumeUpLine v-else class="size-4" aria-hidden="true" />
        </button>

        <button
          v-if="shownActions.includes('retry')"
          type="button"
          aria-label="重新生成"
          title="重新生成"
          class="flex size-7 cursor-pointer items-center justify-center rounded-md text-foreground-icon-tertiary transition-colors hover:bg-background-primary-default hover:text-foreground-icon-secondary focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:outline-none"
          @click="emit('retry')"
        >
          <RiRefreshLine class="size-4" aria-hidden="true" />
        </button>

        <time v-if="at && timestamp" :datetime="timestamp" class="ms-1 text-caption-1-regular text-text-tertiary">
          {{ format.relativeTime(at) }}
        </time>
      </div>
    </slot>
  </div>
</template>

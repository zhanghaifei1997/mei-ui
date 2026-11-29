<script lang="ts">
/**
 * Ported from BoardUI 'components/application/agent-chat/agent-composer.tsx' (MIT).
 *
 * The free composer: a pill with a text field and circular controls, plus the
 * thin status row beneath it.
 *
 * It matches the proportions of the Pro composer on purpose, so a starter
 * looks like it belongs to the same product — the fixed-height pill, 8px
 * padding with 36px circles sitting flush inside it, and the 10px gap rhythm
 * across the row.
 *
 *   <MeiAgentComposer v-model="draft" :busy="busy" :message-count="messages.length"
 *                    :model="model" provider="Anthropic" @submit="send" @stop="stop" />
 *
 * What it submits is a payload, not just a string — `submit` carries the
 * plain text, the files that finished uploading, and the two as message
 * parts ready for `useAgentChat().sendMessage`:
 *
 *   const { text, files, parts } = payload;   // text: string, files: file parts
 *
 * Attachments are off until the host provides an upload: pass `:upload` and
 * the attach button appears; the composer draws the progress ring, the preview
 * and the remove button, and the host only supplies the transfer:
 *
 *   const upload = async (file, { onProgress }) => {
 *     const body = await putFile(file, onProgress);          // the host's storage
 *     return { url: body.url, mediaType: file.type, name: file.name };
 *   };
 *   <MeiAgentComposer :upload="{ upload, accept: 'image/*' }" @submit="sendMessage($event.parts)" />
 *
 * Everything around the field can be replaced or hidden: `show-status`,
 * `#leading` (before the field) and `#trailing` (after the send button).
 */
import type { AgentMessagePart } from './agent-chat-types';

export interface AgentComposerFile {
  /** Where the host now serves the file from. */
  url: string;
  mediaType: string;
  name?: string;
}

export interface AgentComposerUpload {
  /** Uploads one file and resolves with what the message will carry. Report progress through `onProgress` (0–1). */
  upload: (
    file: File,
    context: { onProgress: (fraction: number) => void; signal: AbortSignal },
  ) => Promise<AgentComposerFile> | AgentComposerFile;
  /** The file input's `accept`. Default: anything. */
  accept?: string;
  /** Most attachments at once. Default 4. */
  maxFiles?: number;
  /** Largest file in bytes. Default 10 MB. */
  maxSizeBytes?: number;
}

export interface AgentComposerSubmit {
  /** The typed text, trimmed. */
  text: string;
  /** The attachments, uploaded. */
  files: Array<{ type: 'file'; url: string; mediaType: string; name?: string }>;
  /** Text and files as message parts — what `useAgentChat().sendMessage` takes. */
  parts: AgentMessagePart[];
}

export interface AgentComposerProps {
  busy: boolean;
  /** Model id reported by the runtime, e.g. "openai/gpt-5-nano". */
  model?: string | null;
  provider?: string | null;
  messageCount: number;
  /** Turns attachments on. Off while left out. */
  upload?: AgentComposerUpload;
  /** `false` hides the status row under the pill. Default true. */
  showStatus?: boolean;
  /** Placeholder of the text field. Default "随便问点什么". */
  placeholder?: string;
}

/** Text parts joined, files left out: what a plain-text host or a clipboard wants. */
export function composerToText(parts: AgentMessagePart[]): string {
  return parts
    .filter((part) => part.type === 'text')
    .map((part) => (part as { text: string }).text)
    .join('');
}

/** A string as the parts `sendMessage` takes. */
export function composerFromText(text: string): AgentMessagePart[] {
  const trimmed = text.trim();
  return trimmed ? [{ type: 'text', text: trimmed }] : [];
}

const DEFAULT_MAX_FILES = 4;
const DEFAULT_MAX_BYTES = 10 * 1024 * 1024;
</script>

<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, useAttrs, useId, watch } from 'vue';
import MeiComposerLoader from '@/blocks/composer-loader/mei-composer-loader.vue';
import { RiArrowUpLine, RiAttachment2, RiCloseLine, RiErrorWarningFill, RiFileTextLine, RiInfinityLine, RiSparklingLine, RiStopFill } from '@/icons/generated/index';
import { formatBytes } from '@/foundations/format';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiAgentComposer', inheritAttrs: false });

const props = withDefaults(defineProps<AgentComposerProps>(), { model: null, provider: null, upload: undefined, showStatus: true, placeholder: '随便问点什么' });
const value = defineModel<string>({ default: '' });
const emit = defineEmits<{ submit: [payload: AgentComposerSubmit]; stop: []; error: [message: string] }>();
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
// An id rather than a fixed one: two composers can share a page
const inputId = useId();
const listId = `${inputId}-attachments`;

/* ------------------------------------------------------- attachments */

interface Attachment {
  id: string;
  name: string;
  mediaType: string;
  /** A local object URL for the preview while the file is not on the host yet. */
  preview: string;
  progress: number;
  status: 'uploading' | 'ready' | 'error';
  error?: string;
  file?: AgentComposerFile;
}

const attachments = ref<Attachment[]>([]);
const fileInput = ref<HTMLInputElement | null>(null);
const dragOver = ref(false);
const uploadError = ref('');
const controllers = new Map<string, AbortController>();

const maxFiles = computed(() => props.upload?.maxFiles ?? DEFAULT_MAX_FILES);
const maxSizeBytes = computed(() => props.upload?.maxSizeBytes ?? DEFAULT_MAX_BYTES);
const canAttach = computed(() => props.upload !== undefined && attachments.value.length < maxFiles.value);

const remove = (id: string) => {
  controllers.get(id)?.abort();
  controllers.delete(id);
  const gone = attachments.value.find((item) => item.id === id);
  if (gone) URL.revokeObjectURL(gone.preview);
  attachments.value = attachments.value.filter((item) => item.id !== id);
};

const addFiles = async (files: FileList | File[]) => {
  const upload = props.upload;
  if (!upload) return;
  uploadError.value = '';
  const room = maxFiles.value - attachments.value.length;
  const incoming = Array.from(files).slice(0, Math.max(0, room));
  if (Array.from(files).length > room) uploadError.value = `最多添加 ${maxFiles.value} 个附件`;
  for (const file of incoming) {
    if (file.size > maxSizeBytes.value) {
      uploadError.value = `「${file.name}」超过 ${formatBytes(maxSizeBytes.value)}`;
      emit('error', uploadError.value);
      continue;
    }
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const entry: Attachment = { id, name: file.name, mediaType: file.type || 'application/octet-stream', preview: URL.createObjectURL(file), progress: 0, status: 'uploading' };
    attachments.value = [...attachments.value, entry];
    const controller = new AbortController();
    controllers.set(id, controller);
    const patch = (change: Partial<Attachment>) => {
      attachments.value = attachments.value.map((item) => (item.id === id ? { ...item, ...change } : item));
    };
    try {
      const result = await upload.upload(file, {
        signal: controller.signal,
        onProgress: (fraction) => patch({ progress: Math.min(1, Math.max(0, fraction)) }),
      });
      patch({ status: 'ready', progress: 1, file: result, mediaType: result.mediaType || entry.mediaType, name: result.name ?? entry.name });
    } catch (error) {
      if (controller.signal.aborted) return;
      const message = error instanceof Error ? error.message : '上传失败';
      patch({ status: 'error', error: message });
      uploadError.value = `「${file.name}」上传失败`;
      emit('error', message);
    } finally {
      controllers.delete(id);
    }
  }
};

const onPick = (event: Event) => {
  const input = event.target as HTMLInputElement;
  if (input.files) void addFiles(input.files);
  // So picking the same file twice in a row still fires `change`
  input.value = '';
};

const onDrop = (event: DragEvent) => {
  dragOver.value = false;
  if (!canAttach.value || !event.dataTransfer?.files.length) return;
  event.preventDefault();
  void addFiles(event.dataTransfer.files);
};

onUnmounted(() => {
  for (const controller of controllers.values()) controller.abort();
  for (const item of attachments.value) URL.revokeObjectURL(item.preview);
});

/* --------------------------------------------------------------- field */

const textarea = ref<HTMLTextAreaElement | null>(null);
/** Grows with the text up to a cap, then scrolls. */
const resize = async () => {
  await nextTick();
  const element = textarea.value;
  if (!element) return;
  element.style.height = '0px';
  element.style.height = `${Math.min(element.scrollHeight, 160)}px`;
};
watch(value, resize, { immediate: true });

const readyFiles = computed(() => attachments.value.filter((item) => item.status === 'ready' && item.file));
const canSend = computed(() => !props.busy && (value.value.trim().length > 0 || readyFiles.value.length > 0));

const submit = (event?: Event) => {
  event?.preventDefault();
  if (!canSend.value) return;
  const text = value.value.trim();
  const files = readyFiles.value.map((item) => ({ type: 'file' as const, ...item.file!, name: item.name || item.file!.name }));
  const parts: AgentMessagePart[] = [...files, ...(text ? [{ type: 'text' as const, text }] : [])];
  emit('submit', { text, files, parts });
  // The draft is the host's to clear (it is the `v-model`); the attachments are ours
  for (const item of attachments.value) URL.revokeObjectURL(item.preview);
  attachments.value = [];
  uploadError.value = '';
};

const onKeydown = (event: KeyboardEvent) => {
  // Enter sends, Shift+Enter breaks the line; an IME's Enter confirms its candidate instead
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    submit();
  }
};

/** "openai/gpt-5-nano" reads better in a short slot as "gpt-5-nano". */
function shortModel(model: string) {
  const slash = model.lastIndexOf('/');
  return slash === -1 ? model : model.slice(slash + 1);
}

const statusLabel = computed(() => (props.messageCount === 0 ? '新对话' : `${props.messageCount} 条消息`));

const isImage = (item: Attachment) => item.mediaType.startsWith('image/');
const progressStyle = (item: Attachment) => ({ background: `conic-gradient(var(--mei-color-accent-500) ${Math.round(item.progress * 100)}%, color-mix(in oklab, var(--mei-color-background-full) 70%, transparent) 0)` });
</script>

<template>
  <div v-bind="restAttrs" :class="cx('flex w-full flex-col gap-2.5', attrs.class as string | undefined)" @dragover.prevent="dragOver = canAttach" @dragleave="dragOver = false" @drop="onDrop">
    <!-- radius omitted: MeiComposerLoader defaults to a full pill, matching the form. -->
    <MeiComposerLoader :active="busy">
      <!-- The pill sits one step lighter than the chat surface behind it in
           both themes, so a single token works without a dark override. Its
           controls then step back down to secondary. While busy the form
           steps aside (transparent) and lets the light show. -->
      <form
        :class="
          cx(
            'flex min-h-[52px] w-full items-end gap-2.5 rounded-[26px] p-2 transition-colors',
            busy ? 'bg-transparent' : 'bg-background-primary-default shadow-xs',
            dragOver && 'ring-2 ring-border-focus-ring',
          )
        "
        @submit="submit"
      >
        <slot name="leading">
          <!-- Attachments: only where the host uploads them -->
          <template v-if="props.upload">
            <input ref="fileInput" type="file" class="sr-only" :accept="props.upload.accept" multiple tabindex="-1" aria-label="选择附件" @change="onPick" />
            <button
              type="button"
              :aria-label="canAttach ? '添加附件' : '附件已达上限'"
              :title="canAttach ? '添加附件' : `最多 ${maxFiles} 个附件`"
              :disabled="!canAttach"
              class="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-ai-chat-composer-add-background text-foreground-icon-primary transition-colors duration-150 ease hover:bg-ai-chat-composer-add-hover-background disabled:cursor-not-allowed disabled:opacity-40"
              @click="fileInput?.click()"
            >
              <RiAttachment2 class="size-5" aria-hidden="true" />
            </button>
          </template>
        </slot>

        <div class="flex min-h-9 min-w-0 flex-1 flex-col justify-center gap-1.5">
          <ul v-if="attachments.length > 0" :id="listId" class="flex flex-wrap gap-1.5 pt-1" aria-label="附件">
            <li
              v-for="item in attachments"
              :key="item.id"
              :class="cx('relative flex h-9 items-center gap-1.5 rounded-2lg border border-border-button-default pe-7 ps-1.5 text-body-2-regular', item.status === 'error' && 'border-text-error-primary')"
            >
              <img v-if="isImage(item)" :src="item.preview" :alt="item.name" class="size-6 rounded-md object-cover" />
              <RiFileTextLine v-else class="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
              <span class="max-w-[10rem] truncate text-text-primary" :title="item.name">{{ item.name }}</span>
              <!-- Progress ring while the file is on its way up -->
              <span
                v-if="item.status === 'uploading'"
                class="absolute start-6 top-0.5 size-3 rounded-full border-2 border-background-primary-default"
                :style="progressStyle(item)"
                aria-hidden="true"
              />
              <RiErrorWarningFill v-else-if="item.status === 'error'" class="absolute start-6 top-0.5 size-3 text-text-error-primary" aria-hidden="true" />
              <button type="button" :aria-label="`移除 ${item.name}`" :title="`移除 ${item.name}`" class="absolute end-0.5 flex size-6 cursor-pointer items-center justify-center rounded-full text-foreground-icon-tertiary hover:bg-background-secondary-hover hover:text-foreground-icon-secondary" @click="remove(item.id)">
                <RiCloseLine class="size-4" aria-hidden="true" />
              </button>
            </li>
          </ul>
          <div class="flex items-center gap-2.5">
            <label class="sr-only" :for="inputId">消息</label>
            <textarea
              :id="inputId"
              ref="textarea"
              v-model="value"
              rows="1"
              :placeholder="props.placeholder"
              autocomplete="off"
              class="max-h-40 min-h-5 min-w-0 flex-1 resize-none bg-transparent py-1.5 text-body-regular text-text-primary caret-text-primary outline-none placeholder:text-text-tertiary"
              @keydown="onKeydown"
            />
          </div>
        </div>

        <!-- Static where the Pro composer puts its model picker: the model is
             set on the server, so there is nothing to switch at runtime. -->
        <span
          v-if="model"
          class="flex h-8 shrink-0 items-center gap-1 self-center rounded-xl py-1.5 pe-2 ps-2 text-body-2-medium text-text-secondary"
          :title="`由 ${model} 回答`"
        >
          <RiSparklingLine class="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
          <span class="hidden max-w-[10rem] truncate sm:inline">{{ shortModel(model) }}</span>
        </span>

        <div class="flex shrink-0 items-center gap-2 self-center ps-1.5">
          <slot name="trailing" />
          <button
            v-if="busy"
            type="button"
            aria-label="停止生成"
            class="flex size-9 cursor-pointer items-center justify-center rounded-full bg-background-secondary-default text-foreground-icon-secondary transition-colors hover:bg-background-secondary-hover"
            @click="emit('stop')"
          >
            <RiStopFill class="size-5" aria-hidden="true" />
          </button>
          <button
            v-else
            type="submit"
            aria-label="发送消息"
            :disabled="!canSend"
            class="flex size-9 cursor-pointer items-center justify-center rounded-full bg-button-primary text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RiArrowUpLine class="size-5" aria-hidden="true" />
          </button>
        </div>
      </form>
    </MeiComposerLoader>

    <p v-if="uploadError" role="alert" class="px-1 text-caption-1-regular text-text-error-primary">{{ uploadError }}</p>

    <div v-if="props.showStatus" class="flex min-h-[26px] w-full items-center justify-between gap-3">
      <div class="flex min-w-0 items-center gap-3">
        <span class="flex min-w-0 items-center gap-1">
          <RiInfinityLine class="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
          <span class="truncate text-body-2-medium text-text-secondary">{{ provider ?? '未配置' }}</span>
        </span>
      </div>
      <div class="flex items-center gap-3">
        <span class="flex items-center gap-1">
          <RiSparklingLine class="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
          <span class="whitespace-nowrap text-body-2-medium text-text-secondary">{{ statusLabel }}</span>
        </span>
      </div>
    </div>
  </div>
</template>

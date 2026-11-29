<script lang="ts">
/**
 * Ported from BoardUI `components/base/file-upload/file-upload.tsx` (MIT).
 *
 * Figma sources: Board UI → "Upload file" (node 4105:25269),
 * "Upload in progress" (node 4107:27192), and the complete state
 * (node 4107:30456).
 *
 * Interactive drag-and-drop file upload with validation, a perimeter progress
 * indicator, animated content transitions, and a completion event. The upload
 * is simulated so the component is backend-agnostic; listen to `@upload-complete`
 * and hand the file to the application's upload/storage layer. The `file-icon`
 * slot replaces the icon shown while a file uploads.
 *
 *   <MeiFileUpload @upload-complete="store" />
 *   <MeiFileUpload :allowed-extensions="['csv', 'pdf']" :max-bytes="2 * 1024 * 1024" />
 */
export const FILE_UPLOAD_DEFAULT_MAX_BYTES = 8 * 1024 * 1024;
export const FILE_UPLOAD_DEFAULT_EXTENSIONS: readonly string[] = ['pdf', 'jpg', 'jpeg', 'png', 'xlsx'];

export interface FileUploadProps {
  /** Accepted filename extensions without dots. */
  allowedExtensions?: readonly string[];
  /** Maximum accepted file size in bytes. */
  maxBytes?: number;
}

export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    const mb = bytes / (1024 * 1024);
    return `${mb >= 10 ? Math.round(mb) : Math.round(mb * 10) / 10} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Rounded-rect progress path beginning at top-center and running clockwise. */
export function ringPath(width: number, height: number, inset: number, radius: number): string {
  const x0 = inset;
  const y0 = inset;
  const x1 = width - inset;
  const y1 = height - inset;
  const arc = (endX: number, endY: number) => `A ${radius} ${radius} 0 0 1 ${endX} ${endY}`;

  return [
    `M ${width / 2} ${y0}`,
    `H ${x1 - radius}`,
    arc(x1, y0 + radius),
    `V ${y1 - radius}`,
    arc(x1 - radius, y1),
    `H ${x0 + radius}`,
    arc(x0, y1 - radius),
    `V ${y0 + radius}`,
    arc(x0 + radius, y0),
    'Z',
  ].join(' ');
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, watch } from 'vue';
import { RiFileExcel2Line, RiFileImageLine, RiFileTextLine, RiUploadCloud2Line } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiFileUpload', inheritAttrs: false });

const props = withDefaults(defineProps<FileUploadProps>(), {
  allowedExtensions: () => FILE_UPLOAD_DEFAULT_EXTENSIONS,
  maxBytes: FILE_UPLOAD_DEFAULT_MAX_BYTES,
});
const emit = defineEmits<{ uploadComplete: [file: File] }>();
const slots = defineSlots<{ fileIcon?: (props: { file: File }) => unknown }>();
const attrs = useAttrs();

type UploadPhase = 'idle' | 'uploading' | 'complete';
type StaggerState = 'shown' | 'hiding' | 'hidden';

const extensionFor = (fileName: string) => fileName.split('.').pop()?.toLowerCase() ?? '';

// `file` is a File object, not reactive state; derive what the template reads from it
const fileExtension = computed(() => (file.value ? extensionFor(file.value.name) : ''));
const fileName = computed(() => file.value?.name ?? '');
const fileSizeLabel = computed(() => (file.value ? formatFileSize(file.value.size) : ''));

const fileIcon = computed(() => {
  const extension = fileExtension.value;
  if (extension === 'xlsx') return RiFileExcel2Line;
  if (['jpg', 'jpeg', 'png'].includes(extension)) return RiFileImageLine;
  return RiFileTextLine;
});

/**
 * Drives the Transitions.dev text-reveal states defined in globals.css:
 * shown while active; when it stops being active it first hides over 200ms.
 */
function useStaggerState(active: () => boolean) {
  const state = ref<StaggerState>(active() ? 'shown' : 'hidden');
  let timer: ReturnType<typeof setTimeout> | undefined;
  watch(active, (now, before) => {
    clearTimeout(timer);
    if (now) {
      state.value = 'shown';
    } else if (before) {
      state.value = 'hiding';
      timer = setTimeout(() => {
        if (state.value === 'hiding') state.value = 'hidden';
      }, 200);
    }
  });
  onBeforeUnmount(() => clearTimeout(timer));
  return state;
}

const phase = ref<UploadPhase>('idle');
const progress = ref(0);
const file = ref<File | null>(null);
const rejection = ref<string | null>(null);
const dragOver = ref(false);

const inputRef = ref<HTMLInputElement | null>(null);
const boxRef = ref<HTMLElement | null>(null);
const box = ref({ width: 533, height: 164 });
const timers: ReturnType<typeof setTimeout>[] = [];
let observer: ResizeObserver | undefined;

onMounted(() => {
  const element = boxRef.value;
  if (!element) return;
  observer = new ResizeObserver(([entry]) => {
    if (!entry) return;
    const { width, height } = entry.contentRect;
    if (width > 0) box.value = { width, height };
  });
  observer.observe(element);
});
onBeforeUnmount(() => {
  observer?.disconnect();
  timers.forEach(clearTimeout);
});

const startUpload = (nextFile: File) => {
  const extension = extensionFor(nextFile.name);
  if (!props.allowedExtensions.map((value) => value.toLowerCase()).includes(extension)) {
    rejection.value = `只支持 ${props.allowedExtensions.map((value) => value.toUpperCase()).join('、')} 格式的文件`;
    timers.push(setTimeout(() => (rejection.value = null), 2600));
    return;
  }
  if (nextFile.size > props.maxBytes) {
    rejection.value = `文件不能超过 ${formatFileSize(props.maxBytes)}`;
    timers.push(setTimeout(() => (rejection.value = null), 2600));
    return;
  }

  file.value = nextFile;
  progress.value = 0;
  phase.value = 'uploading';

  // The upload is simulated: a few percent every 90ms until the perimeter is full
  let value = 0;
  const tick = () => {
    value = Math.min(100, value + 2 + Math.random() * 5);
    progress.value = Math.round(value);
    if (value < 100) {
      timers.push(setTimeout(tick, 90));
      return;
    }

    phase.value = 'complete';
    timers.push(
      setTimeout(() => {
        emit('uploadComplete', nextFile);
        phase.value = 'idle';
        file.value = null;
      }, 1600),
    );
  };
  timers.push(setTimeout(tick, 250));
};

const busy = computed(() => phase.value !== 'idle');
const progressPath = computed(() => ringPath(box.value.width, box.value.height, 1, 15));
const idleReveal = useStaggerState(() => !busy.value);
const busyReveal = useStaggerState(() => busy.value);
const uploadingLine = useStaggerState(() => phase.value === 'uploading');
const completeLine = useStaggerState(() => phase.value === 'complete');
const allowedLabel = computed(() =>
  props.allowedExtensions
    .filter((extension) => extension.toLowerCase() !== 'jpeg')
    .map((extension) => extension.toUpperCase())
    .join('、'),
);

const staggerContainer = (state: StaggerState) => cx('t-stagger', state === 'shown' && 'is-shown', state === 'hiding' && 'is-hiding');
const staggerLine = (state: StaggerState) =>
  cx(
    state === 'shown' &&
      'translate-y-0 opacity-100 blur-0 [transition:opacity_var(--stagger-dur)_var(--stagger-ease),translate_var(--stagger-dur)_var(--stagger-ease),filter_var(--stagger-dur)_var(--stagger-ease)]',
    state === 'hiding' && 'translate-y-0 opacity-0 blur-0 [transition:opacity_200ms_ease]',
    state === 'hidden' && 'translate-y-3 opacity-0 blur-[3px] transition-none',
  );

const openPicker = () => {
  if (!busy.value) inputRef.value?.click();
};
const onKeydown = (event: KeyboardEvent) => {
  if (!busy.value && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    inputRef.value?.click();
  }
};
const onDragOver = (event: DragEvent) => {
  event.preventDefault();
  if (!busy.value) dragOver.value = true;
};
const onDrop = (event: DragEvent) => {
  event.preventDefault();
  dragOver.value = false;
  const droppedFile = event.dataTransfer?.files?.[0];
  if (droppedFile && !busy.value) startUpload(droppedFile);
};
const onInputChange = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const selectedFile = input.files?.[0];
  input.value = '';
  if (selectedFile) startUpload(selectedFile);
};

const classes = computed(() =>
  cx(
    'group relative h-[164px] w-full shrink-0 rounded-2xl outline-none',
    'transition-colors duration-300 ease-out',
    busy.value ? 'bg-background-primary-default' : 'cursor-pointer bg-background-secondary-default',
    'focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-border-focus-ring',
    attrs.class as string | undefined,
  ),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const dashArray = computed(() => `${busy.value ? (progress.value >= 100 ? 102 : progress.value) : 0} 200`);
</script>

<template>
  <div
    ref="boxRef"
    v-bind="restAttrs"
    role="button"
    :tabindex="busy ? -1 : 0"
    :aria-label="'上传文件'"
    :class="classes"
    @click="openPicker"
    @keydown="onKeydown"
    @dragover="onDragOver"
    @dragleave="dragOver = false"
    @drop="onDrop"
  >
    <input
      ref="inputRef"
      type="file"
      aria-label="选择要上传的文件"
      :accept="props.allowedExtensions.map((extension) => `.${extension}`).join(',')"
      class="sr-only"
      :tabindex="-1"
      @change="onInputChange"
    />

    <div
      aria-hidden="true"
      :class="cx(
        'pointer-events-none absolute inset-0 rounded-2xl border-2 border-dashed',
        dragOver ? 'border-border-button-active' : 'border-border-checkbox-default group-hover:border-border-button-active',
        'transition-[opacity,border-color] duration-300 ease-out',
        busy ? 'opacity-0' : 'opacity-100',
      )"
    />

    <svg
      aria-hidden="true"
      :viewBox="`0 0 ${box.width} ${box.height}`"
      preserveAspectRatio="none"
      :class="cx('pointer-events-none absolute inset-0 size-full transition-opacity duration-300 ease-out', busy ? 'opacity-100' : 'opacity-0')"
    >
      <rect
        :x="1"
        :y="1"
        :width="box.width - 2"
        :height="box.height - 2"
        :rx="15"
        fill="none"
        stroke="var(--mei-color-border-button-default)"
        :stroke-width="2"
      />
      <path
        :d="progressPath"
        fill="none"
        stroke="var(--mei-color-accent-400)"
        :stroke-width="2"
        stroke-linecap="round"
        :pathLength="100"
        :stroke-dasharray="dashArray"
        class="transition-[stroke-dasharray] duration-200 ease-linear"
      />
    </svg>

    <div
      aria-hidden="true"
      :class="cx(
        'absolute -top-[9.5px] left-1/2 -translate-x-1/2 rounded-md bg-accent-400 px-1.5 py-0.5',
        'text-caption-1-medium whitespace-nowrap text-white tabular-nums',
        '[transition:opacity_160ms_ease-out,filter_160ms_ease-out,translate_300ms_ease-out]',
        busy ? 'translate-y-0 opacity-100 blur-0' : '-translate-y-2.5 opacity-0 blur-[2px]',
      )"
    >
      {{ progress }}%
    </div>

    <div :class="cx('absolute inset-0 flex flex-col items-center justify-center gap-3.5', staggerContainer(idleReveal), busy && 'pointer-events-none')">
      <span class="t-stagger-line t-stagger-line--1 flex size-10 items-center justify-center rounded-full bg-file-upload-icon-background p-2.5">
        <RiUploadCloud2Line
          class="size-6 shrink-0 text-file-upload-icon-foreground transition-colors duration-150 ease group-hover:text-file-upload-icon-foreground-hover"
          aria-hidden="true"
        />
      </span>
      <div class="flex flex-col items-center gap-2 text-center">
        <p :class="cx('t-stagger-line t-stagger-line--2 text-body-medium', rejection ? 'text-text-error-primary' : 'text-text-secondary')">
          <template v-if="rejection">{{ rejection }}</template>
          <template v-else>拖放文件到这里，或 <span class="text-accent-500">选择文件</span></template>
        </p>
        <p class="t-stagger-line t-stagger-line--3 text-body-2-regular text-text-tertiary">
          {{ allowedLabel }}（不超过 {{ formatFileSize(props.maxBytes) }}）
        </p>
      </div>
    </div>

    <div :class="cx('absolute inset-0 flex flex-col items-center justify-center', staggerContainer(busyReveal), !busy && 'pointer-events-none')">
      <span class="t-stagger-line t-stagger-line--1 flex size-10 items-center justify-center rounded-full border border-border-button-default bg-background-primary-default p-2">
        <slot v-if="file" name="fileIcon" :file="file">
          <component :is="fileIcon" class="size-6 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
        </slot>
      </span>
      <p class="t-stagger-line t-stagger-line--2 mt-3.5 max-w-[90%] truncate text-body-medium text-text-primary">{{ fileName }}</p>
      <div class="t-stagger-line t-stagger-line--3 relative mt-1 h-[18px] w-full">
        <p :class="cx('absolute inset-x-0 text-center text-body-2-regular text-text-secondary', staggerLine(uploadingLine))">
          上传中 {{ fileSizeLabel }}…
        </p>
        <p :class="cx('absolute inset-x-0 text-center text-body-2-regular text-text-secondary', staggerLine(completeLine))">
          上传成功
        </p>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's ComposerAttachmentTile.
 *
 * One attachment above a prompt: a tile with the file's kind — an image shows
 * itself, everything else a document icon — its name under it, and while it
 * uploads a ring drawing itself around the tile with the percent inside.
 * Removing it is a small button that appears when the tile is hovered.
 *
 *   <MeiComposerAttachmentTile :attachment="file" @remove="remove(file.id)" />
 */
import type { ComposerAttachment } from './composer-types';

export interface ComposerAttachmentTileProps {
  attachment: ComposerAttachment;
  /** Accessible name pattern of the remove button. Default "移除 <name>". */
  removeLabel?: (name: string) => string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { useFormat } from '@/foundations/format';
import {
  RiCloseLine,
  RiFileCodeLine,
  RiFileExcel2Line,
  RiFileLine,
  RiFilePpt2Line,
  RiFileWordLine,
  RiImageLine,
  RiMovieLine,
} from '@/icons/generated/index';
import { cx } from '@/utils/cx';
import type { ComposerAttachmentKind } from './composer-types';

defineOptions({ name: 'MeiComposerAttachmentTile' });

const props = withDefaults(defineProps<ComposerAttachmentTileProps>(), {
  removeLabel: undefined,
});
const emit = defineEmits<{ remove: [id: string] }>();
const format = useFormat();

/** The icon each kind of document carries; images show the image instead. */
const KIND_ICONS: Record<ComposerAttachmentKind, typeof RiFileLine> = {
  image: RiImageLine,
  document: RiFileWordLine,
  spreadsheet: RiFileExcel2Line,
  presentation: RiFilePpt2Line,
  code: RiFileCodeLine,
  video: RiMovieLine,
};

/** The ring is drawn on a 56px tile with an 11px corner radius. */
const RING = 56;
const CORNER = 11;
const RING_LENGTH = 4 * (RING - 2 * CORNER) + 2 * Math.PI * CORNER;

const uploading = computed(() => typeof props.attachment.progress === 'number');
const percent = computed(() => Math.max(0, Math.min(100, Math.round(props.attachment.progress ?? 100))));
const removeName = computed(() => (props.removeLabel ? props.removeLabel(props.attachment.name) : `移除 ${props.attachment.name}`));
</script>

<template>
  <div class="group/attachment relative flex w-14 shrink-0 flex-col items-center gap-0.5" :data-uploading="uploading || undefined">
    <div
      :class="
        cx(
          'relative size-14 overflow-hidden rounded-xl border border-border-button-default',
          // An image fills its tile, so the border would only cut the picture
          props.attachment.kind === 'image' && props.attachment.src ? 'border-transparent' : 'bg-background-primary-hover',
        )
      "
    >
      <img v-if="props.attachment.kind === 'image' && props.attachment.src" :src="props.attachment.src" :alt="props.attachment.name" class="size-full object-cover" />
      <span v-else class="absolute top-1.5 left-1.5 flex size-6 items-center justify-center text-foreground-icon-secondary">
        <component :is="KIND_ICONS[props.attachment.kind]" class="size-6" aria-hidden="true" />
      </span>

      <!-- While uploading: the percent in the accent colour, and the ring drawing round the tile -->
      <span v-if="uploading" class="absolute top-1 right-1 text-[9px]/4 font-medium text-accent-500 tabular-nums" aria-hidden="true">{{ format.percent(percent) }}</span>
      <svg v-if="uploading" class="pointer-events-none absolute inset-0 size-full" :viewBox="`0 0 ${RING} ${RING}`" fill="none" aria-hidden="true">
        <rect
          :x="0.5"
          :y="0.5"
          :width="RING - 1"
          :height="RING - 1"
          :rx="CORNER"
          class="text-accent-500"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          :stroke-dasharray="`${(RING_LENGTH * percent) / 100} ${RING_LENGTH}`"
        />
      </svg>

      <!-- Removing: on a blurred disc, shown on hover and keyboard focus.
           Over an image it sits on the picture, so the disc is lighter. -->
      <button
        type="button"
        :aria-label="removeName"
        class="absolute top-1 right-1 flex size-4 cursor-pointer items-center justify-center rounded-full outline-none backdrop-blur-[2px] transition-opacity duration-150 focus-visible:ring-2 focus-visible:ring-border-focus-ring group-hover/attachment:opacity-100"
        :class="
          uploading
            ? 'opacity-0'
            : props.attachment.kind === 'image'
              ? 'bg-foreground-full/50 text-foreground-icon-primary opacity-0'
              : 'bg-foreground-icon-hover/50 text-foreground-icon-secondary opacity-0'
        "
        @click="emit('remove', props.attachment.id)"
      >
        <RiCloseLine class="size-2.5" aria-hidden="true" />
      </button>
    </div>
    <span class="max-w-14 truncate text-[11px]/[15px] font-medium text-foreground-icon-secondary" :title="props.attachment.name">
      {{ props.attachment.name }}
    </span>
  </div>
</template>

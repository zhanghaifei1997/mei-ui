<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's
 * ComposerAttachmentStrip.
 *
 * A row of attachment tiles above a prompt. Tiles that are still uploading
 * land one by one; each animates in as it starts.
 *
 *   <MeiComposerAttachmentStrip :attachments="files" @remove="remove" />
 */
import type { ComposerAttachment } from './composer-types';

export interface ComposerAttachmentStripProps {
  attachments: ComposerAttachment[];
  /** Accessible name of the list. */
  ariaLabel?: string;
  removeLabel?: (name: string) => string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import MeiComposerAttachmentTile from './mei-composer-attachment-tile.vue';

defineOptions({ name: 'MeiComposerAttachmentStrip', inheritAttrs: false });

const props = withDefaults(defineProps<ComposerAttachmentStripProps>(), {
  ariaLabel: undefined,
  removeLabel: undefined,
});
const emit = defineEmits<{ remove: [id: string] }>();
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const label = computed(() => props.ariaLabel ?? '附件');
</script>

<template>
  <ul v-bind="restAttrs" :aria-label="label" :class="cx('flex flex-wrap gap-1.5 px-0.5 pt-0.5 pb-0', attrs.class as string | undefined)">
    <li v-for="attachment in props.attachments" :key="attachment.id" class="mei-trail-enter list-none">
      <MeiComposerAttachmentTile
        :attachment="attachment"
        :remove-label="props.removeLabel"
        @remove="(id) => emit('remove', id)"
      />
    </li>
  </ul>
</template>

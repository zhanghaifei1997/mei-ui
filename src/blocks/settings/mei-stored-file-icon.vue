<script lang="ts">
/**
 * Ported from BoardUI 'components/application/settings/settings-storage.tsx' (`StoredFileIcon`, MIT).
 * The file-type glyph of a stored file, from the registry-packaged artwork
 * (the dark documents artwork swaps in under dark mode).
 */
export type FileKind = 'document' | 'spreadsheet' | 'video';

export interface StoredFileIconProps {
  kind: FileKind;
}

export const FILE_ICONS: Record<FileKind, { light: string; dark?: string }> = {
  document: { light: '/ai-chat/plugin-documents.svg', dark: '/ai-chat/plugin-documents-dark.svg' },
  spreadsheet: { light: '/ai-chat/plugin-spreadsheets.svg' },
  video: { light: '/ai-chat/plugin-videos.svg' },
};
</script>

<script setup lang="ts">
import { computed } from 'vue';

defineOptions({ name: 'MeiStoredFileIcon' });

const props = defineProps<StoredFileIconProps>();
const icons = computed(() => FILE_ICONS[props.kind]);
</script>

<template>
  <template v-if="icons.dark">
    <img :src="icons.light" alt="" class="theme-asset-light size-6 shrink-0 object-contain" />
    <img :src="icons.dark" alt="" class="theme-asset-dark size-6 shrink-0 object-contain" />
  </template>
  <img v-else :src="icons.light" alt="" class="size-6 shrink-0 object-contain" />
</template>

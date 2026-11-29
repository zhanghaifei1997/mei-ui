<script lang="ts">
/**
 * Ported from BoardUI 'components/application/settings/settings-tools.tsx' (`ServerRow`, MIT).
 * One MCP server: a letter tile with a connection dot, its name and summary
 * (or an error line), a "…" menu, and an expandable list of the tools it exposes.
 */
import type { McpServer } from './mei-settings-tools.vue';

export interface ServerRowProps {
  server: McpServer;
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import MeiChip from '@/base/badges/mei-chip.vue';
import { ChevronUpDownSmall } from '@/foundations/icons/chevrons';
import { cx } from '@/utils/cx';
import MeiServerMenu from './mei-server-menu.vue';

defineOptions({ name: 'MeiServerRow' });

const props = defineProps<ServerRowProps>();
const expanded = ref(false);

/** 32px rounded letter tile with a connection dot pinned to its corner, ringed in the card background so it reads as punched-through. */
const tileClasses = computed(() => cx('flex size-8 items-center justify-center rounded-lg text-body-2-medium', props.server.tileClass));
</script>

<template>
  <div class="border-b border-separator-border py-2.5 pe-2.5 last:border-b-0">
    <div class="flex w-full items-center gap-2.5">
      <span class="relative flex size-8 shrink-0 items-center justify-center rounded-lg">
        <span :class="tileClasses">{{ server.initial }}</span>
        <span
          aria-hidden="true"
          :class="cx('absolute -bottom-0.5 -start-0.5 size-2.5 rounded-full ring-2 ring-background-secondary-default', server.status === 'connected' ? 'bg-green-500' : 'bg-red-600')"
        />
      </span>

      <div class="flex min-w-0 flex-1 flex-col">
        <div class="flex items-baseline gap-2">
          <p class="text-body-medium whitespace-nowrap text-text-primary">{{ server.name }}</p>
          <!-- Quiet inline text action -->
          <button
            type="button"
            class="cursor-pointer rounded-sm text-body-2-regular whitespace-nowrap text-text-tertiary outline-none transition-colors duration-150 ease hover:text-text-secondary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            退出登录
          </button>
        </div>
        <div v-if="server.status === 'connected'" class="flex items-center gap-1">
          <p class="truncate text-body-2-regular text-text-secondary">{{ server.summary }}</p>
          <button
            v-if="server.tools"
            type="button"
            :aria-label="`${expanded ? '收起' : '展开'} ${server.name} 的工具`"
            :aria-expanded="expanded"
            class="flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-xs text-foreground-icon-tertiary outline-none transition-colors duration-150 ease hover:text-foreground-icon-secondary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            @click="expanded = !expanded"
          >
            <ChevronUpDownSmall class="size-4" aria-hidden="true" />
          </button>
        </div>
        <div v-else class="flex items-center gap-1">
          <p class="text-body-2-regular whitespace-nowrap text-text-secondary">出错了</p>
          <span class="text-body-2-regular text-text-tertiary">–</span>
          <button
            type="button"
            class="cursor-pointer rounded-sm text-body-2-regular whitespace-nowrap text-text-tertiary outline-none transition-colors duration-150 ease hover:text-text-secondary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            查看输出
          </button>
        </div>
      </div>

      <MeiServerMenu :name="server.name" />
    </div>

    <!-- Expandable tool chips — same grid-rows grow transition as the Storage table's new-row entrance, but as a two-way toggle. -->
    <div v-if="server.tools" :class="cx('grid transition-[grid-template-rows,opacity] duration-300 ease-out', expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')">
      <div class="overflow-hidden">
        <div class="flex flex-wrap gap-1.5 pt-2 ps-[42px]">
          <MeiChip v-for="tool in server.tools" :key="tool" variant="caption" color="soft">{{ tool }}</MeiChip>
        </div>
      </div>
    </div>
  </div>
</template>

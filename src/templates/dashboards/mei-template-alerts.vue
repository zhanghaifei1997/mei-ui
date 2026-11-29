<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * A feed of things that need attention — a patient's alerts, an inbox of
 * incidents: a severity dot, a title, a line or two, when it happened. The
 * count sits by the title with a step either way when the feed has more than
 * a page; unread ones carry their dot's colour, read ones go grey until one
 * is hovered. Pressing one is the host's to act on.
 *
 *   <MeiTemplateAlerts :items="alerts" title="重要提醒" :page-size="3" @select="openAlert" />
 *
 * A generic, data-driven feed. The medical profile shows the free-tier
 * MeiImportantAlertsCard instead (ported, with its own seeded weeks).
 */
export interface TemplateAlert {
  id: string;
  title: string;
  body?: string;
  /** When it happened: a date or a timestamp, read as 3分钟前. Anything that is not a date reads as written. */
  when?: string;
  severity?: 'critical' | 'warning' | 'info' | 'success';
  read?: boolean;
}

export interface TemplateAlertsProps {
  items?: TemplateAlert[];
  title?: string;
  /** The number beside the title; default the unread count. */
  count?: number;
  /** Rows a page. Default 5; a feed longer than a page gets a step either way. */
  pageSize?: number;
  ariaLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import MeiCounter from '@/base/badges/mei-counter.vue';
import { useFormat } from '@/foundations/format';
import { RiArrowLeftSLine, RiArrowRightSLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiTemplateAlerts' });

const props = withDefaults(defineProps<TemplateAlertsProps>(), {
  items: () => [],
  title: undefined,
  count: undefined,
  pageSize: 5,
  ariaLabel: undefined,
});
const emit = defineEmits<{
  select: [alert: TemplateAlert];
}>();
const format = useFormat();

/** A severity's dot and the tint behind a hovered row. */
const SEVERITY = {
  critical: 'bg-red-500',
  warning: 'bg-amber-500',
  info: 'bg-accent-500',
  success: 'bg-lime-500',
} as const;

/* The page on show; a feed that shrinks starts again from the first */
const page = ref(0);
const pages = computed(() => Math.max(1, Math.ceil(props.items.length / props.pageSize)));
watch(pages, (count) => {
  if (page.value > count - 1) page.value = count - 1;
});
const rows = computed(() => props.items.slice(page.value * props.pageSize, (page.value + 1) * props.pageSize));
const unread = computed(() => props.items.filter((item) => !item.read).length);
const title = computed(() => props.title ?? '提醒');
const dotOf = (alert: TemplateAlert) => (alert.read ? 'bg-foreground-icon-quaternary' : SEVERITY[alert.severity ?? 'info']);
const textOf = (alert: TemplateAlert) => cx('truncate text-body-medium', alert.read ? 'text-text-tertiary' : 'text-text-primary');
/** How long ago it was once `when` is a date; as written otherwise. */
const whenOf = (alert: TemplateAlert) => format.relativeTime(alert.when) || alert.when;
const STEP = 'flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md text-foreground-icon-secondary outline-none transition-colors duration-150 hover:bg-background-primary-hover hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent';
</script>

<template>
  <div class="flex min-w-0 flex-col gap-3 rounded-2xl bg-background-secondary-default p-4" :aria-label="props.ariaLabel ?? title">
    <div class="flex items-center gap-2">
      <h2 class="text-body-medium text-foreground-icon-secondary">{{ title }}</h2>
      <MeiCounter :color="unread > 0 ? 'primary' : 'neutral'">{{ props.count ?? unread }}</MeiCounter>
      <div v-if="pages > 1" class="ml-auto flex items-center gap-1" role="group" aria-label="提醒分页">
        <button type="button" :class="STEP" aria-label="上一页" :disabled="page === 0" @click="page -= 1">
          <RiArrowLeftSLine class="size-4" aria-hidden="true" />
        </button>
        <button type="button" :class="STEP" aria-label="下一页" :disabled="page >= pages - 1" @click="page += 1">
          <RiArrowRightSLine class="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>

    <ul class="flex min-h-0 flex-1 flex-col">
      <li v-for="alert in rows" :key="alert.id">
        <button
          type="button"
          class="flex w-full cursor-pointer items-start gap-3 rounded-xl px-2 py-2 text-left outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          @click="emit('select', alert)"
        >
          <span class="mt-1.5 size-2 shrink-0 rounded-full" :class="dotOf(alert)" aria-hidden="true" />
          <span class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span :class="textOf(alert)">{{ alert.title }}</span>
            <span v-if="alert.body" class="line-clamp-2 text-caption-1-regular text-text-tertiary">{{ alert.body }}</span>
            <span v-if="alert.when" class="text-caption-2-medium text-foreground-icon-quaternary">{{ whenOf(alert) }}</span>
          </span>
        </button>
      </li>
    </ul>
  </div>
</template>

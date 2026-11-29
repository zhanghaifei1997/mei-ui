<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * The heading of a dashboard screen: the way there (a team, a folder, the
 * page), the screen's name, and on the right what can be done from here — a
 * bell with its count, the screen's own tools (the `tools` slot), a filter,
 * the one primary action. The `actions` slot replaces the lot.
 *
 *   <MeiPageHeader :crumbs="[{ label: 'Acme' }, { label: 'Finance' }]" title="Finance" action-label="Add transaction" :notifications="5" @action="add" />
 *
 * Internal: MeiAppShell draws it; a host building its own shell can too.
 */
import type { Component } from 'vue';

export interface PageHeaderCrumb {
  label: string;
  /** A mark before the label: an icon, an avatar. */
  icon?: Component;
  href?: string;
}

export interface PageHeaderProps {
  crumbs?: PageHeaderCrumb[];
  title: string;
  /** The primary action's text; without it there is no button. */
  actionLabel?: string;
  /** The quieter action beside the bell; without it there is no button. */
  filterLabel?: string;
  /** What the bell carries. Left out, it carries nothing. */
  notifications?: number;
  filterDisabled?: boolean;
  ariaLabel?: string;
}
</script>

<script setup lang="ts">
import MeiCounter from '@/base/badges/mei-counter.vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiIconButton from '@/base/buttons/mei-icon-button.vue';
import { RiAddLine, RiArrowRightSLine, RiFilter3Line, RiNotification3Line } from '@/icons/generated/index';

defineOptions({ name: 'MeiPageHeader' });

const props = withDefaults(defineProps<PageHeaderProps>(), {
  crumbs: () => [],
  actionLabel: undefined,
  filterLabel: undefined,
  notifications: undefined,
  filterDisabled: false,
  ariaLabel: undefined,
});
const emit = defineEmits<{
  action: [];
  filter: [];
  notifications: [];
  /** A crumb with an `href` was pressed: the host navigates. */
  navigate: [crumb: PageHeaderCrumb];
}>();
</script>

<template>
  <header class="flex flex-wrap items-center justify-between gap-x-4 gap-y-3" :aria-label="props.ariaLabel ?? props.title">
    <div class="flex min-w-0 flex-col gap-2">
      <!-- The way here -->
      <div v-if="props.crumbs.length">
        <nav aria-label="面包屑">
          <ol class="flex flex-wrap items-center gap-1">
            <li v-for="(crumb, index) in props.crumbs" :key="`${crumb.label}-${index}`" class="flex items-center gap-1">
              <component :is="crumb.icon" v-if="crumb.icon" class="size-4 shrink-0 text-foreground-icon-tertiary" aria-hidden="true" />
              <a v-if="crumb.href" :href="crumb.href" class="text-body-medium text-foreground-icon-tertiary underline-offset-4 hover:text-foreground-icon-primary hover:underline focus-visible:outline-2 focus-visible:outline-border-focus-ring" @click.prevent="emit('navigate', crumb)">{{ crumb.label }}</a>
              <span v-else class="text-body-medium text-foreground-icon-tertiary">{{ crumb.label }}</span>
              <RiArrowRightSLine v-if="index < props.crumbs.length - 1" class="size-4 shrink-0 text-foreground-icon-quaternary" aria-hidden="true" />
            </li>
          </ol>
        </nav>
      </div>
      <div class="flex items-center gap-2">
        <slot name="leading" />
        <h1 class="truncate text-title-1-semibold text-text-primary">{{ props.title }}</h1>
      </div>
    </div>

    <div class="flex shrink-0 items-center gap-2">
      <slot name="actions">
        <button
          v-if="props.notifications !== undefined"
          type="button"
          class="relative flex size-10 cursor-pointer items-center justify-center rounded-xl border border-border-button-default bg-foreground-full text-foreground-icon-primary shadow-[0_1px_2px_rgba(0,0,0,0.05)] outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          aria-label="通知"
          @click="emit('notifications')"
        >
          <RiNotification3Line class="size-5" aria-hidden="true" />
          <span v-if="props.notifications > 0" class="absolute -top-1.5 -right-1.5"><MeiCounter color="primary" class="bg-red-500">{{ props.notifications > 99 ? '99+' : props.notifications }}</MeiCounter></span>
        </button>
        <!-- The screen's own tools, between the bell and the buttons -->
        <slot name="tools" />
        <MeiButton v-if="props.filterLabel" variant="secondary" :leading-icon="RiFilter3Line" :disabled="props.filterDisabled" @click="emit('filter')">{{ props.filterLabel }}</MeiButton>
        <MeiButton v-if="props.actionLabel" :leading-icon="RiAddLine" @click="emit('action')">{{ props.actionLabel }}</MeiButton>
      </slot>
    </div>
  </header>
</template>

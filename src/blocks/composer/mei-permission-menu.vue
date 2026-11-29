<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's PermissionMenu.
 *
 * The pill in a composer that says how much the agent may do on its own. It
 * opens a menu of the modes — 自动、规划、全部放行 — each with a line on
 * what it means, the chosen one ticked, and a "了解更多" row at the end
 * (a link when `learnMoreHref` is given, a button otherwise).
 *
 * Used inside MeiComposerPanel and MeiComposer; on its own for a settings row.
 *
 *   <MeiPermissionMenu v-model:permission="permission" learn-more-href="/docs/permissions" />
 *   <MeiPermissionMenu :permission="permission" @change="setPermission" @learn-more="openHelp" />
 */
import type { ComposerPermission } from './composer-types';

export interface PermissionMenuProps {
  permission?: ComposerPermission;
  defaultPermission?: ComposerPermission;
  /** Where "了解更多" links to. Without it the row raises `learnMore` instead. */
  learnMoreHref?: string;
  /** Accessible name of the pill. Default "权限：<mode>". */
  ariaLabel?: string;
  labels?: PermissionMenuLabels;
}

export interface PermissionMenuLabels {
  /** The menu's heading. */
  title?: string;
  learnMore?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue';
import MeiDropdown from '@/base/dropdown/mei-dropdown.vue';
import MeiDropdownDivider from '@/base/dropdown/mei-dropdown-divider.vue';
import MeiDropdownGroup from '@/base/dropdown/mei-dropdown-group.vue';
import MeiDropdownItem from '@/base/dropdown/mei-dropdown-item.vue';
import MeiDropdownPopover from '@/base/dropdown/mei-dropdown-popover.vue';
import MeiDropdownTrigger from '@/base/dropdown/mei-dropdown-trigger.vue';
import { useControllable } from '@/aria/controllable';
import { RiCheckLine } from '@/icons/generated/index';
import { PERMISSION_MODES, permissionMode } from './composer-types';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiPermissionMenu', inheritAttrs: false });

const props = withDefaults(defineProps<PermissionMenuProps>(), {
  permission: undefined,
  defaultPermission: 'auto',
  learnMoreHref: undefined,
  ariaLabel: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  'update:permission': [value: ComposerPermission];
  change: [value: ComposerPermission];
  learnMore: [];
}>();
const attrs = useAttrs();

const permission = useControllable(
  () => props.permission,
  () => props.defaultPermission,
  (value) => {
    emit('update:permission', value);
    emit('change', value);
  },
);
const mode = computed(() => permissionMode(permission.value));

const open = ref(false);
const choose = (id: ComposerPermission) => {
  permission.value = id;
  open.value = false;
};

const triggerLabel = computed(() => props.ariaLabel ?? `权限：${mode.value.label}`);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const learnMoreText = computed(() => props.labels?.learnMore ?? '了解更多');
</script>

<template>
  <MeiDropdown v-model:is-open="open">
    <MeiDropdownTrigger
      v-bind="restAttrs"
      :aria-label="triggerLabel"
      :class="
        cx(
          'inline-flex h-[30px] shrink-0 cursor-pointer items-center gap-1 rounded-full py-[5px] pr-2.5 pl-2 outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring',
          open && 'bg-background-primary-hover',
          attrs.class as string | undefined,
        )
      "
    >
      <component :is="mode.icon" class="size-4 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
      <span class="whitespace-nowrap text-body-medium text-foreground-icon-secondary">{{ mode.label }}</span>
    </MeiDropdownTrigger>

    <MeiDropdownPopover :aria-label="props.labels?.title ?? '权限'" placement="top start" panel-class-name="w-[264px] p-2" dialog-class-name="gap-1.5">
      <MeiDropdownGroup :label="props.labels?.title ?? '权限'">
        <MeiDropdownItem
          v-for="entry in PERMISSION_MODES"
          :key="entry.id"
          :selected="entry.id === permission"
          class="items-start px-2 py-1.5"
          @select="choose(entry.id)"
        >
          <component :is="entry.icon" class="mt-px size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
          <span class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span class="truncate text-body-medium whitespace-nowrap text-text-primary">{{ entry.label }}</span>
            <span class="text-caption-1-regular text-text-tertiary">{{ entry.description }}</span>
          </span>
          <RiCheckLine v-if="entry.id === permission" class="mt-px size-4 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
        </MeiDropdownItem>
      </MeiDropdownGroup>

      <MeiDropdownDivider />

      <MeiDropdownGroup>
        <!-- A link is a link: not a button with a link inside it -->
        <a
          v-if="props.learnMoreHref"
          :href="props.learnMoreHref"
          class="flex w-full cursor-pointer items-center rounded-2lg px-2 py-1.5 text-body-medium whitespace-nowrap text-text-secondary outline-none transition-colors hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          @click="open = false"
        >
          {{ learnMoreText }}
        </a>
        <MeiDropdownItem v-else class="px-2 py-1.5" @select="emit('learnMore')">
          <span class="truncate text-body-medium whitespace-nowrap text-text-secondary">{{ learnMoreText }}</span>
        </MeiDropdownItem>
      </MeiDropdownGroup>
    </MeiDropdownPopover>
  </MeiDropdown>
</template>

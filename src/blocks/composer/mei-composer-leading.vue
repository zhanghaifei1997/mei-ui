<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * The controls at the start of a composer: the "add" button, which opens a
 * small menu of where an attachment can come from, and — in the two-row
 * panel — the permission pill.
 *
 * Internal: use it through MeiComposer and MeiComposerPanel.
 */
import type { ComposerPermission } from './composer-types';

export interface ComposerLeadingProps {
  disabled?: boolean;
  /** The liquid-glass look, while the agent works. */
  glass?: boolean;
  showPermission?: boolean;
  /** Controlled permission (`v-model:permission`). */
  permission?: ComposerPermission;
  defaultPermission?: ComposerPermission;
  /** Where the permission menu's "了解更多" row links. */
  learnMoreHref?: string;
  labels?: {
    attach?: string;
    upload?: string;
    link?: string;
    repository?: string;
    permissionTitle?: string;
    learnMore?: string;
  };
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import MeiDropdown from '@/base/dropdown/mei-dropdown.vue';
import MeiDropdownGroup from '@/base/dropdown/mei-dropdown-group.vue';
import MeiDropdownItem from '@/base/dropdown/mei-dropdown-item.vue';
import MeiDropdownPopover from '@/base/dropdown/mei-dropdown-popover.vue';
import MeiDropdownTrigger from '@/base/dropdown/mei-dropdown-trigger.vue';
import { useControllable } from '@/aria/controllable';
import { RiAddLine, RiFolderOpenLine, RiLinksLine, RiUploadCloudLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';
import MeiPermissionMenu from './mei-permission-menu.vue';

defineOptions({ name: 'MeiComposerLeading' });

const props = withDefaults(defineProps<ComposerLeadingProps>(), {
  disabled: false,
  glass: false,
  showPermission: true,
  // No default: undefined leaves the pill to keep its own state
  permission: undefined,
  defaultPermission: 'auto',
  learnMoreHref: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  attach: [source: 'device' | 'link' | 'repository'];
  'update:permission': [value: ComposerPermission];
  permissionChange: [value: ComposerPermission];
  learnMore: [];
}>();

const open = ref(false);
const permission = useControllable<ComposerPermission>(
  () => props.permission,
  () => props.defaultPermission,
  (value) => {
    emit('update:permission', value);
    emit('permissionChange', value);
  },
);
const SOURCES = [
  { id: 'device', icon: RiUploadCloudLine, label: () => props.labels?.upload ?? '从设备上传' },
  { id: 'link', icon: RiLinksLine, label: () => props.labels?.link ?? '添加链接' },
  { id: 'repository', icon: RiFolderOpenLine, label: () => props.labels?.repository ?? '从代码库添加' },
] as const;

const addClasses = computed(() =>
  cx(
    'flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-background-primary-active text-foreground-icon-primary outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:cursor-not-allowed disabled:opacity-50',
    open.value && 'bg-background-primary-hover',
    // Glass: the button keeps its disc, and picks up a wet edge and a blur
    props.glass && 'mei-composer-glass',
  ),
);
const permissionLabels = computed(() => ({
  title: props.labels?.permissionTitle,
  learnMore: props.labels?.learnMore,
}));
</script>

<template>
  <div class="flex shrink-0 items-center gap-2">
    <MeiDropdown v-model:is-open="open">
      <MeiDropdownTrigger :aria-label="props.labels?.attach ?? '添加附件'" :is-disabled="props.disabled" :class="addClasses">
        <RiAddLine class="size-5" aria-hidden="true" />
      </MeiDropdownTrigger>
      <MeiDropdownPopover :aria-label="props.labels?.attach ?? '添加附件'" placement="top start" panel-class-name="w-[208px] p-2">
        <MeiDropdownGroup>
          <MeiDropdownItem v-for="source in SOURCES" :key="source.id" class="px-2 py-1.5" @select="open = false; emit('attach', source.id)">
            <component :is="source.icon" class="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
            <span class="truncate text-body-medium whitespace-nowrap text-text-primary">{{ source.label() }}</span>
          </MeiDropdownItem>
        </MeiDropdownGroup>
      </MeiDropdownPopover>
    </MeiDropdown>

    <MeiPermissionMenu
      v-if="props.showPermission"
      :permission="permission"
      :learn-more-href="props.learnMoreHref"
      :labels="permissionLabels"
      @update:permission="(value) => (permission = value)"
      @learn-more="emit('learnMore')"
    />
  </div>
</template>

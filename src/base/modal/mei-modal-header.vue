<script lang="ts">
/**
 * Ported from BoardUI `components/base/modal/modal.tsx` (`ModalHeader`, MIT).
 * Title and supporting copy; the title names the dialog and the description is
 * wired to `aria-describedby`. The dismiss button sits in the top corner.
 *
 *   <MeiModalHeader title="Invite teammates" description="…" :icon="RiUserAddLine" />
 */
export interface ModalHeaderProps {
  title?: string;
  /** Supporting copy under the title; announced as the dialog's description. */
  description?: string;
  /** Remix Icon shown in a 40px circle above the title. */
  icon?: IconComponent;
  /** `danger` tints the icon circle for destructive dialogs. */
  tone?: 'default' | 'danger';
  /** Show the dismiss button in the top corner. Default true. */
  showCloseButton?: boolean;
  closeLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, inject, onScopeDispose, useAttrs, useId, watchEffect } from 'vue';
import { DialogTitle } from 'reka-ui';
import { cx } from '@/utils/cx';
import type { IconComponent } from '@/icons/create-icon';
import MeiCloseButton from '@/base/buttons/mei-close-button.vue';
import { DialogDescriptionKey, DialogTitleKey, useDialogRoot, useModalClose } from './modal-context';

defineOptions({ name: 'MeiModalHeader', inheritAttrs: false });

const props = withDefaults(defineProps<ModalHeaderProps>(), {
  tone: 'default',
  showCloseButton: true,
  closeLabel: '关闭',
});
const slots = defineSlots<{ default?: () => unknown; title?: () => unknown; description?: () => unknown }>();
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const close = useModalClose();
// Reka names the dialog by its own description id; using it for the `<p>` is
// what makes Reka's a11y check pass without its DialogDescription component.
const localDescriptionId = useId();
const root = useDialogRoot();
const descriptionId = root?.descriptionId ?? localDescriptionId;
const descriptions = inject(DialogDescriptionKey, null);
const titles = inject(DialogTitleKey, null);
const hasDescription = computed(() => Boolean(slots.description) || props.description != null);

// The header's DialogTitle is the dialog's title: tell the surface, so it does not add a hidden one
if (titles) {
  titles.register();
  onScopeDispose(titles.unregister);
}

if (descriptions) {
  // Only a header that really shows a description names the dialog by it
  watchEffect(() => (hasDescription.value ? descriptions.register(descriptionId) : descriptions.unregister(descriptionId)));
  onScopeDispose(() => descriptions.unregister(descriptionId));
}

const ICON_TONE = {
  default: 'bg-background-tertiary-default text-foreground-icon-secondary',
  danger: 'bg-notification-error-background text-notification-error-foreground',
} as const;

const classes = computed(() => cx('flex shrink-0 items-start gap-3 px-4', attrs.class as string | undefined));
</script>

<template>
  <div v-bind="restAttrs" :class="classes">
    <div class="flex min-w-0 flex-1 flex-col">
      <span v-if="props.icon" :class="cx('mb-3 flex size-10 shrink-0 items-center justify-center rounded-full', ICON_TONE[props.tone])">
        <component :is="props.icon" class="size-5" aria-hidden="true" />
      </span>
      <!-- A label, not a headline: Body 1/Medium in a 28px row (py-1), so what
           the panel holds leads. The row is also what the 24px close button
           centres on, and its bottom 4px spaces the description. -->
      <DialogTitle class="py-1 text-body-medium text-text-primary"><slot name="title">{{ props.title }}</slot></DialogTitle>
      <p v-if="hasDescription" :id="descriptionId" class="text-body-regular text-text-secondary">
        <slot name="description">{{ props.description }}</slot>
      </p>
      <slot />
    </div>
    <MeiCloseButton v-if="props.showCloseButton" size="sm" :aria-label="props.closeLabel" class="mt-0.5 -me-1 shrink-0" @click="close" />
  </div>
</template>

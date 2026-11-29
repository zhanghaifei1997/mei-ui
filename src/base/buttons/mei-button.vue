<script lang="ts">
/**
 * Ported from BoardUI `components/base/buttons/button.tsx` (MIT).
 *
 * Primary, secondary, ghost and danger buttons in three sizes, with optional
 * leading / trailing icons. Icons are passed as component references
 * (`leadingIcon={RiAddLine}`, never a rendered element) so the button controls
 * their size; icon-only buttons require an `aria-label`:
 *
 *   <MeiButton>Save</MeiButton>
 *   <MeiButton variant="secondary" :leading-icon="RiAddLine">New project</MeiButton>
 *   <MeiButton icon-only :leading-icon="RiAddLine" aria-label="Add" />
 */
export interface ButtonProps {
  /** Visual style. Default `primary`. */
  variant?: ButtonVariant;
  /** Height and type scale. Default `medium`. */
  size?: ButtonSize;
  /** Drop the label and render a square icon button. */
  iconOnly?: boolean;
  leadingIcon?: IconComponent;
  trailingIcon?: IconComponent;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { directionalIconClass } from '@/utils/directional-icon';
import type { IconComponent } from '@/icons/create-icon';
import { buttonClassName, buttonStyles } from './button-styles';
import type { ButtonSize, ButtonVariant } from './button-styles';

defineOptions({ name: 'MeiButton', inheritAttrs: false });

const props = withDefaults(defineProps<ButtonProps>(), {
  variant: 'primary',
  size: 'medium',
  iconOnly: false,
});
const slots = defineSlots<{ default?: () => unknown }>();
const attrs = useAttrs();

// `class` goes through cx() so a caller's utilities override the button's own
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const classes = computed(() =>
  buttonClassName({ variant: props.variant, size: props.size, iconOnly: props.iconOnly }, attrs.class as string | undefined),
);
const iconClass = (icon: IconComponent) => cx(buttonStyles.icon[props.size], directionalIconClass(icon));
const hasLabel = computed(() => !props.iconOnly && Boolean(slots.default));
</script>

<template>
  <button v-bind="{ type: 'button', ...restAttrs }" :class="classes">
    <component :is="props.leadingIcon" v-if="props.leadingIcon" :class="iconClass(props.leadingIcon)" aria-hidden="true" />
    <span v-if="hasLabel" :class="buttonStyles.label[props.size]"><slot /></span>
    <component
      :is="props.trailingIcon"
      v-if="hasLabel && props.trailingIcon"
      :class="iconClass(props.trailingIcon)"
      aria-hidden="true"
    />
  </button>
</template>

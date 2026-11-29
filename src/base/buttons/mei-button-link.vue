<script lang="ts">
/**
 * Ported from BoardUI `components/base/buttons/button.tsx` (`ButtonLink`, MIT).
 * The anchor counterpart to MeiButton for navigational actions: pass `href`.
 *
 *   <MeiButtonLink href="/docs" :trailing-icon="RiArrowRightLine">Docs</MeiButtonLink>
 */
export interface ButtonLinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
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

defineOptions({ name: 'MeiButtonLink', inheritAttrs: false });

const props = withDefaults(defineProps<ButtonLinkProps>(), {
  variant: 'primary',
  size: 'medium',
  iconOnly: false,
});
const slots = defineSlots<{ default?: () => unknown }>();
const attrs = useAttrs();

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
  <a v-bind="restAttrs" :class="classes">
    <component :is="props.leadingIcon" v-if="props.leadingIcon" :class="iconClass(props.leadingIcon)" aria-hidden="true" />
    <span v-if="hasLabel" :class="buttonStyles.label[props.size]"><slot /></span>
    <component
      :is="props.trailingIcon"
      v-if="hasLabel && props.trailingIcon"
      :class="iconClass(props.trailingIcon)"
      aria-hidden="true"
    />
  </a>
</template>

<script lang="ts">
/**
 * Ported from BoardUI `components/base/dropdown/dropdown.tsx` (MIT).
 *
 * Dropdown — the BoardUI popover-menu recipe as composable primitives: a
 * free-form menu surface (it does not pick a value like Select does) with
 * grouped rows of actions, headers, footers, whatever the panel needs.
 *
 *   <MeiDropdown v-model:open="open">
 *     <MeiDropdownTrigger class="…">Open</MeiDropdownTrigger>
 *     <MeiDropdownPopover aria-label="Actions" placement="bottom start">
 *       <template #default="{ close }">
 *         <MeiDropdownGroup label="Add">
 *           <MeiDropdownItem @select="close">…row content…</MeiDropdownItem>
 *         </MeiDropdownGroup>
 *         <MeiDropdownDivider />
 *       </template>
 *     </MeiDropdownPopover>
 *   </MeiDropdown>
 *
 * State is uncontrolled unless `isOpen` / `onOpenChange` (or `v-model:open`)
 * are given. The first child of the default slot is the trigger (any
 * MeiDropdownTrigger or button-like component); everything after it is the
 * popover.
 */
export interface DropdownProps extends OverlayTriggerStateProps {}
</script>

<script setup lang="ts">
import { shallowRef } from 'vue';
import { useOverlayTrigger } from '@/aria/use-overlay-trigger';
import { OVERLAY_DEFAULTS, controlledOpen, type OverlayTriggerStateProps } from '@/aria/overlay-state';
import { provideDropdown } from './dropdown-context';

defineOptions({ name: 'MeiDropdown', inheritAttrs: false });

const props = withDefaults(defineProps<DropdownProps>(), OVERLAY_DEFAULTS);
const emit = defineEmits<{ 'update:isOpen': [value: boolean]; 'update:open': [value: boolean] }>();

const panel = shallowRef<HTMLElement | null>(null);
const { state, trigger, setOpen, hasTrigger, triggerVNode, triggerProp, restVNodes } = useOverlayTrigger(
  {
    get isOpen() {
      return controlledOpen(props);
    },
    get defaultOpen() {
      return props.defaultOpen;
    },
    onOpenChange: (value) => {
      props.onOpenChange?.(value);
      emit('update:isOpen', value);
      emit('update:open', value);
    },
  },
  panel,
);

const context = provideDropdown({
  isOpen: state.isOpen,
  setOpen,
  close: () => setOpen(false),
  trigger,
  panel,
});

// Built in the template, per render: a clone with a `ref` must be made while
// this component is rendering (see `withTriggerProps`).
const triggerProps = () => ({
  // The generated id wires the trigger up; an id the caller gave the trigger is theirs to keep
  id: triggerProp('id') ?? context.triggerId,
  'aria-expanded': state.isOpen.value,
  'aria-controls': context.popoverId,
  'aria-haspopup': 'dialog',
  onClick: () => setOpen(!state.isOpen.value),
});
</script>

<template>
  <component :is="triggerVNode(triggerProps())" v-if="hasTrigger()" />
  <template v-for="(node, index) in restVNodes()" :key="node.key ?? index">
    <component :is="node" />
  </template>
</template>

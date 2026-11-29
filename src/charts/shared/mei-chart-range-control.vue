<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * How a chart card lets a period be chosen: a dropdown, a row of tabs, a
 * stepper (36px, or 32px), a row of text links — or, when there is nothing to
 * choose, a lone pill that only says `label`. `none` draws nothing.
 *
 * Internal: MeiChartCardShell draws it for the card's `control`; a plot that
 * frames itself (a grid inside a profile card) draws it where it likes.
 *
 *   <MeiChartRangeControl :options="periods" :selected="range" control="links" @select="range = $event" />
 */
import type { ChartRange } from './chart-card-types';
import type { ChartRangeControl, ChartCardShellLabels } from './mei-chart-card-shell.vue';

export interface ChartRangeControlProps {
  options?: ChartRange[];
  /** The chosen range's id. */
  selected?: string;
  control?: ChartRangeControl;
  /** The text of the static pill shown while there are no `options`. */
  label?: string;
  labels?: ChartCardShellLabels;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import MeiDropdown from '@/base/dropdown/mei-dropdown.vue';
import MeiDropdownGroup from '@/base/dropdown/mei-dropdown-group.vue';
import MeiDropdownItem from '@/base/dropdown/mei-dropdown-item.vue';
import MeiDropdownPopover from '@/base/dropdown/mei-dropdown-popover.vue';
import MeiDropdownTrigger from '@/base/dropdown/mei-dropdown-trigger.vue';
import { RiArrowDownSLine, RiCalendar2Line } from '@/icons/generated/index';
import { findRange } from './chart-card-types';
import MeiChartStepper from './mei-chart-stepper.vue';

defineOptions({ name: 'MeiChartRangeControl' });

const props = withDefaults(defineProps<ChartRangeControlProps>(), {
  options: () => [],
  selected: undefined,
  control: 'dropdown',
  label: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  select: [id: string];
}>();

const current = computed(() => findRange(props.options, props.selected));
const index = computed(() => (current.value ? props.options.indexOf(current.value) : -1));
const choose = (id: string) => {
  if (id !== props.selected) emit('select', id);
};
/** To the range `by` places away, stopping at either end. */
const step = (by: number) => {
  const next = props.options[index.value + by];
  if (next) choose(next.id);
};
</script>

<template>
  <MeiDropdown v-if="props.options.length && props.control === 'dropdown'">
    <MeiDropdownTrigger
      class="flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] border border-border-button-default bg-foreground-full pr-1.5 pl-2 text-body-medium text-text-primary shadow-[0_1px_2px_rgba(0,0,0,0.05)] outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      :aria-label="props.labels?.changeRange ?? '切换周期'"
    >
      <RiCalendar2Line class="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
      <span class="truncate">{{ current?.label }}</span>
      <RiArrowDownSLine class="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
    </MeiDropdownTrigger>
    <MeiDropdownPopover :aria-label="props.labels?.changeRange ?? '切换周期'" panel-class-name="w-[200px]">
      <MeiDropdownGroup>
        <MeiDropdownItem v-for="option in props.options" :key="option.id" :selected="option.id === current?.id" @select="choose(option.id)">
          {{ option.label }}
        </MeiDropdownItem>
      </MeiDropdownGroup>
    </MeiDropdownPopover>
  </MeiDropdown>

  <div v-else-if="props.options.length && props.control === 'segmented'" role="group" class="flex items-center gap-1" :aria-label="props.labels?.changeRange ?? '切换周期'">
    <button
      v-for="option in props.options"
      :key="option.id"
      type="button"
      class="h-8 cursor-pointer rounded-xl px-3 text-body-medium outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      :class="option.id === current?.id ? 'bg-foreground-full text-text-primary shadow-[0_1px_2px_rgba(0,0,0,0.05)] hover:bg-foreground-full' : 'text-text-secondary'"
      :aria-pressed="option.id === current?.id"
      @click="choose(option.id)"
    >
      {{ option.label }}
    </button>
  </div>

  <MeiChartStepper
    v-else-if="props.options.length && (props.control === 'stepper' || props.control === 'stepper-sm')"
    :label="current?.label"
    :size="props.control === 'stepper-sm' ? 'sm' : 'md'"
    :at-start="index <= 0"
    :at-end="index >= props.options.length - 1"
    :previous-label="props.labels?.previousRange"
    :next-label="props.labels?.nextRange"
    @previous="step(-1)"
    @next="step(1)"
  />

  <!-- Ranges as plain words: the chosen one in the primary ink -->
  <div v-else-if="props.options.length && props.control === 'links'" role="radiogroup" class="flex h-8 shrink-0 items-center gap-0.5" :aria-label="props.labels?.changeRange ?? '切换周期'">
    <button
      v-for="option in props.options"
      :key="option.id"
      type="button"
      role="radio"
      class="h-7 cursor-pointer rounded-md px-2.5 outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      :class="option.id === current?.id ? 'text-body-medium text-text-primary' : 'text-body-regular text-text-secondary'"
      :aria-checked="option.id === current?.id"
      @click="choose(option.id)"
    >
      {{ option.label }}
    </button>
  </div>

  <span
    v-else-if="props.label && props.control !== 'none'"
    class="inline-flex h-8 shrink-0 items-center rounded-[10px] border border-border-button-default bg-foreground-full px-3 text-body-medium text-text-primary shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
  >
    {{ props.label }}
  </span>
</template>

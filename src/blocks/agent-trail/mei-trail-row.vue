<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * One row of an agent trail (see MeiTaskList, MeiWebSearch): a line of text
 * hanging off a thin connector, the way a file hangs off a folder in a tree.
 *
 * The connector is the left 12px of the row: an elbow that comes down from the
 * row above and turns into this row's text, plus — unless this is the last row
 * of its list — a line that carries on down to the row below. Rows that open a
 * list have no connector of their own; the elbow belongs to what hangs off them.
 *
 *   <ul>
 *     <MeiTrailRow v-for="(step, index) in steps" :key="index" :is-last="index === steps.length - 1" enter>
 *       {{ step }}
 *     </MeiTrailRow>
 *   </ul>
 */
export interface TrailRowProps {
  /** The last row of its list: the connector stops at the elbow. */
  isLast?: boolean;
  /** Space between the connector and the content, px. Default 16. */
  indent?: number;
  /** Draw the connector. Off for a row that is the start of a branch. */
  connector?: boolean;
  /** Play the landing animation (height, blur, opacity) as the row mounts. */
  enter?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiTrailRow', inheritAttrs: false });

const props = withDefaults(defineProps<TrailRowProps>(), {
  isLast: false,
  indent: 16,
  connector: true,
  enter: false,
});
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <!-- display:grid + an inner clip is what lets the row animate its own height;
       the connector is positioned against the row, outside that flow -->
  <li
    v-bind="restAttrs"
    :class="cx('relative grid', props.enter && 'mei-trail-enter', attrs.class as string | undefined)"
    :style="{ paddingLeft: `${props.indent}px` }"
  >
    <span
      v-if="props.connector"
      aria-hidden="true"
      class="pointer-events-none absolute inset-y-0 left-0 w-3 text-foreground-icon-quaternary"
    >
      <svg class="absolute left-0 top-0 overflow-visible" width="12" height="15" viewBox="0 0 12 15" fill="none">
        <path d="M0.5 0V7.5C0.5 11.6421 3.85786 15 8 15H12" stroke="currentColor" />
      </svg>
      <span v-if="!props.isLast" class="absolute bottom-0 left-0 top-2 w-px bg-current" />
    </span>
    <div class="mei-trail-clip">
      <slot />
    </div>
  </li>
</template>

<script lang="ts">
/**
 * Ported from BoardUI `components/base/combobox/combobox.tsx` (`SelectedTag`, MIT).
 * A picked row, as a pill in the multiple combobox's field. It slides in by its
 * width when picked (so its neighbours and the input slide rather than jump) and
 * collapses out the same way when removed. Internal to MeiCombobox.
 */
export interface ComboboxTagProps {
  tagKey: ListKey;
  removeLabel: string;
  /** One of Chip's colour pairs; a neutral pill without it. */
  color?: ChipColor;
  isDisabled?: boolean;
  /** Omitted while the field is locked or the tag is already leaving. */
  onRemove?: (key: ListKey) => void;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { cx } from '@/utils/cx';
import { RiCloseLine } from '@/icons/generated/index';
import type { ListKey } from '@/aria/listbox/list-navigation';
import type { ChipColor } from '@/base/badges';
import { CHIP_COLORS } from '@/base/badges';

defineOptions({ name: 'MeiComboboxTag' });

const props = withDefaults(defineProps<ComboboxTagProps>(), { isDisabled: false });
const emit = defineEmits<{ exited: [key: ListKey] }>();

const pillClasses = computed(() =>
  cx(
    'group/tag relative inline-flex h-6 max-w-full min-w-0 shrink-0 cursor-default items-center rounded-md px-1.5 text-body-2-medium',
    props.color ? CHIP_COLORS[props.color] : 'bg-background-primary-default text-text-primary ring-1 ring-border-button-default ring-inset',
    props.onRemove && 'pointer-coarse:pe-0.5',
    props.isDisabled && 'opacity-50',
  ),
);

// On hover the label fades out under the remove button. A mask, not a painted
// fade, so it holds on any tag colour, including dark mode's translucent chips.
const labelClasses = computed(() =>
  cx(
    'flex min-w-0 items-center gap-1 overflow-hidden',
    props.onRemove && [
      '[mask-image:linear-gradient(to_left,transparent_14px,black_26px)] [mask-size:calc(100%+26px)_100%] [mask-repeat:no-repeat]',
      '[mask-position:0_0] transition-[mask-position] duration-150 ease-out group-hover/tag:[mask-position:-26px_0]',
      'rtl:[mask-image:linear-gradient(to_right,transparent_14px,black_26px)] rtl:[mask-position:-26px_0] rtl:group-hover/tag:[mask-position:0_0]',
      'pointer-coarse:[mask-image:none]',
    ],
  ),
);

const removeClasses = computed(() =>
  cx(
    'absolute inset-y-0 end-0 flex cursor-pointer items-center pe-1 text-current/60 opacity-0 outline-none',
    'transition-[opacity,color] duration-150 ease-out group-hover/tag:opacity-100 hover:text-current',
    // No hover on a touch screen: the button is always there, in the tag's own flow.
    'pointer-coarse:static pointer-coarse:ps-0.5 pointer-coarse:pe-0 pointer-coarse:opacity-100',
  ),
);

/** The gap-1 between tags, which a tag takes with it as it collapses. */
const TAG_GAP = 4;
const TAG_EASING = 'cubic-bezier(0.2, 0, 0, 1)';

function tagKeyframes(width: number): Keyframe[] {
  return [
    { width: '0px', marginInlineEnd: `-${TAG_GAP}px`, opacity: 0, filter: 'blur(2px)' },
    { width: `${width}px`, marginInlineEnd: '0px', opacity: 1, filter: 'blur(0px)' },
  ];
}

/**
 * Plays a tag in (or, reversed, out) by its width. The pill inside is pinned to
 * its full width for the duration, so it is clipped by the collapsing wrapper
 * instead of re-truncating its text on every frame.
 */
function animateTag(wrapper: HTMLElement, direction: 'in' | 'out') {
  if (typeof wrapper.animate !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const pill = wrapper.firstElementChild instanceof HTMLElement ? wrapper.firstElementChild : null;
  const unpin = () => {
    if (!pill) return;
    pill.style.width = '';
    pill.style.maxWidth = '';
  };
  // A tag unpicked mid-entrance (or picked again mid-exit) starts over from
  // its full width, not from wherever the last animation had it.
  for (const running of wrapper.getAnimations()) running.cancel();
  unpin();
  const width = wrapper.offsetWidth;
  if (pill) {
    pill.style.width = `${width}px`;
    pill.style.maxWidth = 'none';
  }
  const keyframes = tagKeyframes(width);
  const animation = wrapper.animate(direction === 'in' ? keyframes : keyframes.reverse(), {
    duration: direction === 'in' ? 200 : 180,
    easing: TAG_EASING,
    fill: direction === 'in' ? 'none' : 'forwards',
  });
  return { animation, unpin };
}

const onEnter = (element: Element, done: () => void) => {
  const running = animateTag(element as HTMLElement, 'in');
  if (!running) return done();
  running.animation.finished.then(
    () => {
      running.unpin();
      done();
    },
    () => done(),
  );
};

const onLeave = (element: Element, done: () => void) => {
  const running = animateTag(element as HTMLElement, 'out');
  if (!running) return done();
  running.animation.finished.then(() => done(), () => done());
};

const onAfterLeave = () => emit('exited', props.tagKey);
</script>

<template>
  <!-- overflow-hidden (not clip) is what lets a flex item collapse below its content's width. -->
  <Transition :css="false" @enter="onEnter" @leave="onLeave" @after-leave="onAfterLeave">
    <span class="inline-flex max-w-full shrink-0 overflow-hidden rounded-md">
      <span :class="pillClasses">
        <span :class="labelClasses"><slot /></span>
        <button
          v-if="props.onRemove"
          type="button"
          tabindex="-1"
          :aria-label="props.removeLabel"
          class="cursor-pointer"
          :class="removeClasses"
          @mousedown.prevent
          @click="props.onRemove?.(props.tagKey)"
        >
          <RiCloseLine class="size-3.5" aria-hidden="true" />
        </button>
      </span>
    </span>
  </Transition>
</template>

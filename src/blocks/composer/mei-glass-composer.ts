/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's GlassComposer:
 * the capsule composer whose controls turn to liquid glass while an agent works.
 */
import { defineComponent, h, type PropType } from 'vue';
import MeiComposer from './mei-composer.vue';

/**
 * MeiComposer with the glass on by default. Every other prop and listener
 * passes straight through (they are not declared here, so they stay attrs).
 *
 *   <MeiComposerLoader :active="working"><MeiGlassComposer :glass="working" v-model:value="draft" /></MeiComposerLoader>
 */
export const MeiGlassComposer = defineComponent({
  name: 'MeiGlassComposer',
  inheritAttrs: false,
  props: {
    /** Liquid-glass controls. Default true. */
    glass: { type: Boolean, default: true },
  },
  setup(props, { attrs, slots }) {
    return () => h(MeiComposer, { ...attrs, glass: props.glass }, slots);
  },
});
export type MeiGlassComposerProps = { glass?: boolean };

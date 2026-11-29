/**
 * Ported from BoardUI 'components/application/settings/settings-rows.tsx' (MIT).
 *
 * Shared row chrome for the settings modal pages (Figma "Settings/Profile"
 * node 4081:13943 and "Settings/General" node 4079:13037).
 *
 * Every settings group is the same recipe:
 *   card   bg background/secondary, radius/2xl (16px), pl 12 — the left
 *          padding lives on the card so each row's bottom border stops
 *          12px short of the left edge, exactly like Figma.
 *   row    py 10 pr 10, min-height 52, 1px border/button/default under
 *          every row except the last, label left / control right.
 *   label  Body 1/Regular text/primary, optional Body 2/Regular
 *          text/secondary description underneath.
 *
 *   <MeiSettingsCard>
 *     <MeiSettingsRow label="Limits" description="…">
 *       <MeiButton variant="secondary" size="small">Manage limits</MeiButton>
 *     </MeiSettingsRow>
 *   </MeiSettingsCard>
 */
import { defineComponent, h, type Component, type PropType } from 'vue';
import type { IconComponent } from '@/icons';
import { cx } from '@/utils/cx';

/** A styled box that merges the caller's `class` through `cx` and passes everything else through. */
function box(name: string, base: string, tag: string): Component {
  return defineComponent({
    name,
    inheritAttrs: false,
    setup(_props, { attrs, slots }) {
      return () => {
        const { class: className, ...rest } = attrs;
        return h(tag, { ...rest, class: cx(base, className as string | undefined) }, slots.default?.());
      };
    },
  });
}

/** Grouped card — rows divide themselves with borders that respect pl-12. */
export const MeiSettingsCard = box('MeiSettingsCard', 'flex w-full flex-col rounded-2xl bg-background-secondary-default ps-3', 'div');

/** Muted 13px section heading above a card ("Pull Requests", "Notifications"). */
export const MeiSettingsSectionLabel = box('MeiSettingsSectionLabel', 'w-full px-3 text-body-2-medium text-text-secondary', 'p');

/** One label + control row. Rows separate themselves; the last has no border. */
export const MeiSettingsRow = defineComponent({
  name: 'MeiSettingsRow',
  props: {
    label: { type: String, required: true },
    description: { type: String, default: undefined },
  },
  setup(props, { slots }) {
    return () =>
      h('div', { class: 'flex min-h-[52px] w-full items-center justify-between gap-4 py-2.5 pe-2.5 border-b border-separator-border last:border-b-0' }, [
        h('div', { class: 'flex min-w-0 flex-col' }, [
          h('p', { class: 'text-body-regular text-text-primary' }, props.label),
          props.description ? h('p', { class: 'text-body-2-regular text-text-secondary' }, props.description) : null,
        ]),
        slots.default?.(),
      ]);
  },
});

/**
 * The grey read-only value field (Figma "Input" instances — bg
 * background/tertiary, h 32, radius/2lg, 202px wide). Not an editable input
 * in the design: it presents the stored value.
 */
export const MeiSettingsValueField = defineComponent({
  name: 'MeiSettingsValueField',
  inheritAttrs: false,
  props: {
    icon: { type: [Object, Function] as PropType<IconComponent>, default: undefined },
    /** Secondary text color (e.g. the truncated Device ID). */
    muted: { type: Boolean, default: false },
  },
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        'div',
        { ...rest, class: cx('flex h-8 w-[202px] shrink-0 items-center gap-0.5 rounded-2lg bg-background-tertiary-default px-1.5', className as string | undefined) },
        [
          props.icon ? h(props.icon, { class: 'size-5 shrink-0 text-foreground-icon-secondary', 'aria-hidden': 'true' }) : null,
          h('span', { class: cx('truncate ps-1 text-body-regular', props.muted ? 'text-text-secondary' : 'text-text-primary') }, slots.default?.()),
        ],
      );
    };
  },
});

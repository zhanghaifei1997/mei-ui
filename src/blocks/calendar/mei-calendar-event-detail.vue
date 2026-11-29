<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * What a calendar says about one event: when, where, who is coming, the code
 * to join the meeting with (copyable), and a way in — a link when the event
 * has an address, a `join` for the app to handle otherwise.
 *
 * Internal: MeiCalendar opens it next to the event that was pressed.
 */
import type { CalendarEvent } from './calendar-model';
import type { CalendarLabels } from './mei-calendar.vue';

export interface CalendarEventDetailProps {
  event: CalendarEvent;
  locale?: string;
  labels?: CalendarLabels;
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiButtonLink from '@/base/buttons/mei-button-link.vue';
import MeiPopoverFooter from '@/base/popover/mei-popover-footer.vue';
import MeiPopoverHeader from '@/base/popover/mei-popover-header.vue';
import { useFormat } from '@/foundations/format';
import { RiCheckLine, RiFileCopyLine, RiMapPin2Line, RiVideoOnLine } from '@/icons/generated/index';
import { eventEnd, eventStart, formatCalendarDay, formatCalendarSpan } from './calendar-model';

defineOptions({ name: 'MeiCalendarEventDetail' });

const props = withDefaults(defineProps<CalendarEventDetailProps>(), {
  locale: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  join: [event: CalendarEvent];
  close: [];
}>();
const format = useFormat();
/** The locale the calendar named, the island's otherwise. */
const locale = computed(() => props.locale ?? format.locale.value);

const start = computed(() => eventStart(props.event));
const end = computed(() => eventEnd(props.event));
const when = computed(() => {
  if (props.event.allDay) return props.labels?.allDay ? `${formatCalendarDay(start.value, locale.value)} · ${props.labels.allDay}` : formatCalendarDay(start.value, locale.value);
  return `${formatCalendarDay(start.value, locale.value)} · ${formatCalendarSpan(start.value, end.value, locale.value)}`;
});
const attendees = computed(() => props.event.attendees ?? []);

/** First letters of the first two words: "Ming Li" reads "ML". */
const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

const copied = ref(false);
let reset: ReturnType<typeof setTimeout> | undefined;
const copyCode = async () => {
  try {
    await navigator.clipboard?.writeText(props.event.meetingCode ?? '');
    copied.value = true;
    clearTimeout(reset);
    reset = setTimeout(() => (copied.value = false), 1600);
  } catch {
    // The browser said no (no permission, no secure context): the code stays there to copy by hand
  }
};
</script>

<template>
  <div>
    <MeiPopoverHeader :title="props.event.title" :description="when" />

    <div class="flex flex-col gap-2.5 px-2.5 pb-1">
      <p v-if="props.event.location" class="flex items-center gap-2 text-body-regular text-text-secondary">
        <RiMapPin2Line class="size-4 shrink-0 text-foreground-icon-tertiary" aria-hidden="true" />
        <span class="min-w-0 truncate">{{ props.event.location }}</span>
      </p>

      <div v-if="props.event.meetingCode" class="flex items-center justify-between gap-2 rounded-xl bg-background-primary-hover pr-1.5 pl-2.5">
        <span class="flex min-w-0 items-center gap-2 text-body-regular">
          <RiVideoOnLine class="size-4 shrink-0 text-foreground-icon-tertiary" aria-hidden="true" />
          <span class="truncate text-text-tertiary">{{ props.labels?.meetingCode ?? '会议码' }}</span>
          <span class="truncate font-medium tracking-[0.06em] text-text-primary">{{ props.event.meetingCode }}</span>
        </span>
        <button
          type="button"
          class="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-foreground-icon-secondary outline-none transition-colors duration-150 hover:bg-background-primary-active hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          :aria-label="props.labels?.copyCode ?? '复制会议码'"
          :title="props.labels?.copyCode ?? '复制会议码'"
          @click="copyCode"
        >
          <RiCheckLine v-if="copied" class="size-4 text-notification-success-foreground" aria-hidden="true" />
          <RiFileCopyLine v-else class="size-4" aria-hidden="true" />
        </button>
      </div>

      <div v-if="attendees.length">
        <p class="text-caption-1-medium text-text-tertiary">
          {{ attendees.length }}
          {{ attendees.length === 1 ? (props.labels?.attendee ?? '位与会者') : (props.labels?.attendees ?? '位与会者') }}
        </p>
        <ul class="mt-1.5 flex flex-wrap gap-1.5">
          <li v-for="attendee in attendees" :key="attendee.name" class="flex items-center gap-1.5 rounded-full bg-background-primary-hover pr-2.5 pl-0.5">
            <MeiAvatar size="xs" :src="attendee.src" :initials="initialsOf(attendee.name)" :alt="attendee.name" />
            <span class="text-caption-1-regular whitespace-nowrap text-text-secondary">{{ attendee.name }}</span>
          </li>
        </ul>
      </div>

      <p v-if="props.event.notes" class="text-caption-1-regular text-text-secondary">{{ props.event.notes }}</p>
    </div>

    <MeiPopoverFooter v-if="props.event.href">
      <MeiButton variant="secondary" @click="emit('close')">{{ props.labels?.close ?? '关闭' }}</MeiButton>
      <MeiButtonLink :href="props.event.href" target="_blank" rel="noopener noreferrer" :leading-icon="RiVideoOnLine" @click="emit('close')">
        {{ props.labels?.join ?? '加入' }}
      </MeiButtonLink>
    </MeiPopoverFooter>
    <MeiPopoverFooter v-else>
      <MeiButton variant="secondary" @click="emit('close')">{{ props.labels?.close ?? '关闭' }}</MeiButton>
      <MeiButton :leading-icon="RiVideoOnLine" @click="emit('join', props.event)">{{ props.labels?.join ?? '加入' }}</MeiButton>
    </MeiPopoverFooter>
  </div>
</template>

<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * A kanban board: a column a stage, its cards in order, a card a ticket — a
 * key, who holds it, how urgent it is, its title and when it was last
 * touched. A card is dragged to another column (or to another place in its
 * own); the board owns nothing, it hands the new order back with
 * `update:columns`. A column's heading says how full it is when it has a
 * `limit`, with a menu of its own and a button that asks for a ticket there.
 *
 *   const columns = [
 *     { id: 'todo', label: '待处理', limit: 8, cards: [{ id: 't1', code: 'DS-38', title: '审批卡片', priority: 'high' }] },
 *   ];
 *   <MeiTemplateKanban v-model:columns="columns" @open="openTicket" @add="newTicketIn" />
 *
 * The keyboard moves a card too: Space picks the focused card up, the arrows
 * move it, Space puts it down. `sortBy` and `priority` only change what is
 * shown and in what order; the board underneath keeps its own order.
 */
export type KanbanPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface KanbanPerson {
  name: string;
  avatar?: string;
}

export interface KanbanComment {
  id: string;
  author: string;
  avatar?: string;
  /** When it was said: a date or a timestamp, read as 3分钟前. Anything that is not a date reads as written. */
  at?: string;
  text: string;
}

export interface KanbanCard {
  id: string;
  title: string;
  /** The ticket's key: "DS-38". */
  code?: string;
  /** The day the card reached its column: a date, read as 自 9月14日 起 — or as the day it was finished (完成于 9月14日) in the finished column. Anything that is not a date reads as written. */
  since?: string;
  /** Initials shown at the card's end when there are no `assignees`. */
  assignee?: string;
  /** A small tag: the area of work. */
  tag?: string;
  /** Who holds it; up to three of them stack at the card's end. */
  assignees?: KanbanPerson[];
  priority?: KanbanPriority;
  /** A label under the key, with its icon. */
  label?: string;
  /** When it was last touched, newest first with `sortBy="recent"`. */
  updated?: string;
  /** What people have said about it. */
  comments?: KanbanComment[];
  /** Tokens spent on it, a figure a day; drawn in the ticket's panel. */
  tokens?: number[];
}

export interface KanbanColumn {
  id: string;
  label: string;
  cards: KanbanCard[];
  /** How many the column should hold; with it, the heading reads "3 / 8". */
  limit?: number;
}

/** The order the cards read in within a column. */
export type KanbanSort = 'manual' | 'priority' | 'recent';

export interface TemplateKanbanProps {
  /** Controlled board (`v-model:columns`). */
  columns?: KanbanColumn[];
  defaultColumns?: KanbanColumn[];
  /** The stage whose cards read as finished. */
  doneId?: string;
  /** Default `manual`: the board's own order. */
  sortBy?: KanbanSort;
  /** Show only cards of this priority. Default `all`. */
  priority?: KanbanPriority | 'all';
  /** Leave the finished column out. */
  hideDone?: boolean;
  ariaLabel?: string;
}

/** A priority's chip colour. */
export const KANBAN_PRIORITY_COLOR: Record<KanbanPriority, 'blue' | 'orange' | 'rose' | 'purple'> = {
  low: 'blue',
  medium: 'orange',
  high: 'rose',
  urgent: 'purple',
};

/** What a priority reads as; shared with the screens that offer priorities in a menu. */
export const KANBAN_PRIORITY_LABEL: Record<KanbanPriority, string> = { low: '低', medium: '中', high: '高', urgent: '紧急' };
</script>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiChip from '@/base/badges/mei-chip.vue';
import MeiCounter from '@/base/badges/mei-counter.vue';
import MeiDropdown from '@/base/dropdown/mei-dropdown.vue';
import MeiDropdownGroup from '@/base/dropdown/mei-dropdown-group.vue';
import MeiDropdownItem from '@/base/dropdown/mei-dropdown-item.vue';
import MeiDropdownPopover from '@/base/dropdown/mei-dropdown-popover.vue';
import MeiDropdownTrigger from '@/base/dropdown/mei-dropdown-trigger.vue';
import { useControllable } from '@/aria/controllable';
import { useFormat } from '@/foundations/format';
import { RiAddLine, RiMoreLine, RiPriceTag3Line } from '@/icons/generated/index';
import { cx } from '@/utils/cx';
import { templateInitials } from './template-data';

defineOptions({ name: 'MeiTemplateKanban' });

const props = withDefaults(defineProps<TemplateKanbanProps>(), {
  columns: undefined,
  defaultColumns: () => [],
  doneId: undefined,
  sortBy: 'manual',
  priority: 'all',
  hideDone: false,
  ariaLabel: undefined,
});
const emit = defineEmits<{
  'update:columns': [columns: KanbanColumn[]];
  columnsChange: [columns: KanbanColumn[]];
  open: [card: KanbanCard];
  /** A ticket is wanted in this column. */
  add: [column: KanbanColumn];
  /** The column's menu asked for it to be emptied. */
  clear: [column: KanbanColumn];
}>();
const format = useFormat();

const columns = useControllable<KanbanColumn[]>(
  () => props.columns,
  () => props.defaultColumns,
  (next) => {
    emit('update:columns', next);
    emit('columnsChange', next);
  },
);

const RANK: KanbanPriority[] = ['low', 'medium', 'high', 'urgent'];
const PRIORITY_COLOR = KANBAN_PRIORITY_COLOR;

/** The columns on show: the finished one left out when asked. */
const shownColumns = computed(() => columns.value.filter((column) => !props.hideDone || column.id !== props.doneId));
/** A column's cards as they read: those of the priority asked for, in the order asked for. */
const shownOf = (column: KanbanColumn): KanbanCard[] => {
  const list = column.cards.filter((card) => props.priority === 'all' || (card.priority ?? 'medium') === props.priority);
  if (props.sortBy === 'priority') return [...list].sort((a, b) => RANK.indexOf(b.priority ?? 'medium') - RANK.indexOf(a.priority ?? 'medium'));
  if (props.sortBy === 'recent') return [...list].sort((a, b) => (b.updated ?? '').localeCompare(a.updated ?? ''));
  return list;
};

/** A card's day line: 自 9月14日 起, or 完成于 9月14日 in the finished column; anything that is not a date reads as written. */
const sinceOf = (card: KanbanCard, done: boolean) => {
  const day = format.date(card.since, 'month-day');
  if (!day) return card.since ?? '';
  return done ? `完成于 ${day}` : `自 ${day} 起`;
};

/** `cardId` goes to column `to`, just before the card `before` names — or to the column's end when it is `null`. */
const move = (cardId: string, to: number, before: string | null): boolean => {
  const next = columns.value.map((column) => ({ ...column, cards: [...column.cards] }));
  const from = next.findIndex((column) => column.cards.some((card) => card.id === cardId));
  const target = next[to];
  if (from === -1 || !target) return false;
  const at = next[from]!.cards.findIndex((card) => card.id === cardId);
  const [card] = next[from]!.cards.splice(at, 1);
  if (!card) return false;
  // "Before" is read in the column as it now stands, without the card itself
  const place = before === null ? -1 : target.cards.findIndex((entry) => entry.id === before);
  target.cards.splice(place === -1 ? target.cards.length : place, 0, card);
  columns.value = next;
  return true;
};

/* Drag and drop: the card being dragged, and the place it is over */
const dragging = ref<string | null>(null);
const over = ref<{ column: number; before: string | null } | null>(null);
const onDrop = () => {
  if (dragging.value && over.value) move(dragging.value, over.value.column, over.value.before);
  dragging.value = null;
  over.value = null;
};

/* Keyboard: Space picks a card up, the arrows move it, Space puts it down */
const board = ref<HTMLElement | null>(null);
const carried = ref<string | null>(null);
const focusCard = async (cardId: string) => {
  await nextTick();
  board.value?.querySelector<HTMLElement>(`[data-card="${cardId}"]`)?.focus();
};
/** Where a card reads: its column and its place among the cards shown there. */
const placeOf = (cardId: string) => {
  for (const [column, entry] of shownColumns.value.entries()) {
    const index = shownOf(entry).findIndex((card) => card.id === cardId);
    if (index !== -1) return { column, index, shown: shownOf(entry) };
  }
  return null;
};
const onKey = (event: KeyboardEvent, card: KanbanCard) => {
  if (event.key === ' ') {
    event.preventDefault();
    carried.value = carried.value === card.id ? null : card.id;
    return;
  }
  if (carried.value !== card.id) return;
  const place = placeOf(card.id);
  if (!place) return;
  // Already at the top or the bottom of its column: nowhere further to go
  if (event.key === 'ArrowUp' && place.index === 0) return;
  if (event.key === 'ArrowDown' && place.index >= place.shown.length - 1) return;
  const steps: Record<string, [number, number]> = {
    ArrowUp: [place.column, place.index - 1],
    ArrowDown: [place.column, place.index + 2],
    ArrowLeft: [place.column - 1, place.index],
    ArrowRight: [place.column + 1, place.index],
  };
  const step = steps[event.key];
  if (!step) return;
  event.preventDefault();
  const target = shownColumns.value[step[0]];
  if (!target) return;
  // The place to land: just before the card that reads there now, or the column's end
  const list = shownOf(target);
  const neighbour = list[step[1]];
  if (move(card.id, step[0], neighbour && neighbour.id !== card.id ? neighbour.id : null)) focusCard(card.id);
};
</script>

<template>
  <div
    ref="board"
    class="flex min-w-0 gap-2 overflow-x-auto pb-2"
    role="list"
    :aria-label="props.ariaLabel ?? '项目看板'"
    @dragend="onDrop"
    @drop.prevent="onDrop"
  >
    <!-- A column fills its share of the width, and is never narrower than a card needs; past that the board scrolls -->
    <div
      v-for="(column, columnIndex) in shownColumns"
      :key="column.id"
      class="flex min-w-[260px] flex-1 basis-[260px] shrink-0 flex-col rounded-2xl bg-background-secondary-default p-2 transition-colors duration-150"
      :class="over && over.column === columnIndex && over.before === null && dragging && 'bg-background-primary-hover'"
      role="listitem"
      :aria-label="column.label"
      @dragenter.prevent="over = { column: columnIndex, before: null }"
      @dragover.prevent
    >
      <div class="flex items-center justify-between gap-2 px-2 py-1.5">
        <div class="flex min-w-0 items-center gap-1.5">
          <h2 class="truncate text-body-medium text-text-primary">{{ column.label }}</h2>
          <span v-if="column.limit !== undefined" class="shrink-0 text-body-medium text-foreground-icon-secondary tabular-nums">{{ shownOf(column).length }} / {{ column.limit }}</span>
          <MeiCounter v-else color="neutral">{{ shownOf(column).length }}</MeiCounter>
        </div>
        <div class="flex shrink-0 items-center gap-1" role="group" aria-label="列操作">
          <MeiDropdown>
            <MeiDropdownTrigger class="flex size-5 cursor-pointer items-center justify-center rounded-md text-foreground-icon-secondary outline-none transition-colors duration-150 hover:bg-background-primary-hover hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring" :aria-label="`「${column.label}」的更多操作`">
              <RiMoreLine class="size-5" aria-hidden="true" />
            </MeiDropdownTrigger>
            <MeiDropdownPopover :aria-label="`「${column.label}」的更多操作`" panel-class-name="w-[200px]">
              <MeiDropdownGroup>
                <MeiDropdownItem @select="emit('add', column)">新建工单</MeiDropdownItem>
                <MeiDropdownItem :disabled="column.cards.length === 0" @select="emit('clear', column)">清空本列</MeiDropdownItem>
              </MeiDropdownGroup>
            </MeiDropdownPopover>
          </MeiDropdown>
          <button type="button" class="flex size-5 cursor-pointer items-center justify-center rounded-md text-foreground-icon-secondary outline-none transition-colors duration-150 hover:bg-background-primary-hover hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring" :aria-label="`在「${column.label}」中新建工单`" @click="emit('add', column)">
            <RiAddLine class="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <ul class="flex flex-col gap-1.5">
        <!-- The card under the pointer names the place: the dropped card goes just before it -->
        <li
          v-for="card in shownOf(column)"
          :key="card.id"
          class="rounded-xl transition-[box-shadow] duration-150"
          :class="over && over.column === columnIndex && over.before === card.id && dragging && 'shadow-[0_0_0_2px_var(--mei-color-accent-500)]'"
          @dragenter.stop.prevent="over = { column: columnIndex, before: card.id }"
          @dragover.stop.prevent
        >
          <button
            type="button"
            :data-card="card.id"
            draggable="true"
            class="flex w-full cursor-grab flex-col gap-2 rounded-xl bg-foreground-full p-3 text-left outline-none shadow-[inset_0_0_0_1px_var(--mei-color-border-button-default),0_1px_1px_rgba(0,0,0,0.05)] transition-[box-shadow,opacity] duration-150 hover:shadow-[inset_0_0_0_1px_var(--mei-color-border-button-default),0_4px_12px_rgba(0,0,0,0.08)] focus-visible:ring-2 focus-visible:ring-border-focus-ring active:cursor-grabbing"
            :class="cx(dragging === card.id && 'opacity-40', carried === card.id && 'ring-2 ring-border-focus-ring', column.id === props.doneId && 'opacity-75')"
            :aria-pressed="carried === card.id"
            @click="emit('open', card)"
            @dragstart="dragging = card.id"
            @keydown="onKey($event, card)"
          >
            <!-- The key and its label; who holds it -->
            <span class="flex items-center justify-between gap-3">
              <span class="flex min-w-0 items-center gap-1.5 text-body-2-medium text-foreground-icon-secondary">
                <span class="shrink-0">{{ card.code ?? card.id }}</span>
                <template v-if="card.label">
                  <RiPriceTag3Line class="size-[15px] shrink-0" aria-hidden="true" />
                  <span class="truncate">{{ card.label }}</span>
                </template>
              </span>
              <span v-if="card.assignees?.length" class="flex shrink-0 items-center pl-1" :aria-label="card.assignees.map((person) => person.name).join('、')">
                <MeiAvatar v-for="(person, index) in card.assignees.slice(0, 3)" :key="person.name" size="sm" :src="person.avatar" :initials="templateInitials(person.name)" :alt="person.name" class="ring-2 ring-foreground-full" :class="index > 0 && '-ml-1.5'" />
              </span>
              <MeiAvatar v-else-if="card.assignee" size="sm" :initials="card.assignee" :alt="card.assignee" class="shrink-0 ring-2 ring-foreground-full" />
            </span>
            <!-- How urgent, and what area of work -->
            <span v-if="card.priority || card.tag" class="flex flex-wrap items-center gap-1.5">
              <MeiChip v-if="card.priority" variant="caption" :color="PRIORITY_COLOR[card.priority]">{{ KANBAN_PRIORITY_LABEL[card.priority] }}</MeiChip>
              <MeiChip v-if="card.tag" variant="caption" color="neutral">{{ card.tag }}</MeiChip>
            </span>
            <span class="flex flex-col gap-[5px]">
              <span class="line-clamp-2 text-body-medium text-text-primary">{{ card.title }}</span>
              <span v-if="card.since" class="text-body-2-regular text-foreground-icon-secondary">{{ sinceOf(card, column.id === props.doneId) }}</span>
            </span>
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

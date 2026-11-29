<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's project board.
 *
 * A team's board: the shell, then the work in columns — backlog, to do, in
 * progress, review, done — a card a ticket. Cards move between columns by
 * drag or by the keyboard (see MeiTemplateKanban). The heading has the
 * inbox, the board's controls (how cards are sorted, which priorities are
 * shown, whether the finished column is) and the new-ticket button. Opening
 * a card slides in its panel: the ticket's properties, changed in place; the
 * tokens spent on it; and its comments. The new-ticket button slides in a
 * panel of its own.
 *
 *   const columns = [{ id: 'backlog', label: 'Backlog', limit: 8, cards: [{ id: 't1', code: 'DS-38', title: 'Approval cards', priority: 'high' }] }];
 *   const people = [{ name: 'Maya Chen' }];
 *   <MeiProjectBoard v-model:columns="columns" :people="people" :labels="['Agent']" @create-ticket="create" @update-card="save" />
 *
 * The board owns nothing but its order while the host leaves it be: every
 * change is handed back with `update:columns`.
 */
import type { DashboardNavItem } from '@/blocks/dashboard/mei-dashboard-sidebar.vue';
import type { LineChartPoint } from '@/charts/series/mei-line-chart-card.vue';
import type { PageHeaderCrumb } from '@/templates/app-shell/mei-page-header.vue';
import type { KanbanCard, KanbanColumn, KanbanComment, KanbanPerson, KanbanPriority, KanbanSort } from './mei-template-kanban.vue';

export interface ProjectBoardProps {
  navItems?: DashboardNavItem[];
  crumbs?: PageHeaderCrumb[];
  /** The project's name, as the heading. Default "设计任务". */
  title?: string;
  notifications?: number;
  /** The board (`v-model:columns`). */
  columns?: KanbanColumn[];
  defaultColumns?: KanbanColumn[];
  /** The column whose cards read as finished. Default `done`. */
  doneId?: string;
  /** Who can hold a ticket. */
  people?: KanbanPerson[];
  /** The labels a ticket can carry. */
  labels?: string[];
  /** New tickets get the next number after this. Default the highest on the board. */
  nextNumber?: number;
}

const person = (name: string): KanbanPerson => ({ name });

/** A demo team. */
export const PROJECT_BOARD_PEOPLE: KanbanPerson[] = [
  person('陈默'),
  person('沈望'),
  person('林晚晴'),
  person('周远航'),
  person('苏一舟'),
  person('许清和'),
  person('江照白'),
  person('叶知秋'),
];

export const PROJECT_BOARD_LABELS = ['智能体', '看板', '输入区', '编辑器', '图表', '平台', '区块', '设计'];

const ticket = (id: string, code: string, title: string, since: string, priority: KanbanPriority, label: string, assignees: string[], updated: string, extra: Partial<KanbanCard> = {}): KanbanCard => ({
  id,
  code,
  title,
  since,
  priority,
  label,
  assignees: assignees.map(person),
  updated,
  ...extra,
});

const comment = (id: string, author: string, at: string, text: string): KanbanComment => ({ id, author, at, text });

/** Fourteen days of tokens spent, building up after a quiet start. */
const tokens = (seed: number): number[] => Array.from({ length: 14 }, (_, index) => Math.round((0.35 + 0.65 * Math.abs(Math.sin((index + seed) * 1.7))) * (index < 3 ? 0.3 : 1) * 90000));

/** A demo sprint. */
export const PROJECT_BOARD_COLUMNS: KanbanColumn[] = [
  {
    id: 'backlog',
    label: '待规划',
    limit: 8,
    cards: [
      ticket('k1', 'DS-38', '探索智能体交接用的审批卡片', '9月14日起', 'low', '智能体', ['陈默', '沈望'], '2026-09-14'),
      ticket('k2', 'FE-86', '为每个项目团队增加已保存视图', '9月13日起', 'medium', '看板', ['苏一舟'], '2026-09-13'),
      ticket('k3', 'BE-23', '为智能体操作记录审计轨迹', '9月12日起', 'high', '智能体', ['周远航'], '2026-09-12', { tokens: tokens(1) }),
    ],
  },
  {
    id: 'todo',
    label: '待办',
    limit: 5,
    cards: [
      ticket('k4', 'DS-34', '为浮起表面定义语义令牌', '9月11日起', 'low', '设计', ['叶知秋'], '2026-09-11'),
      ticket('k5', 'FE-82', '给模型选择器加键盘导航', '9月11日起', 'medium', '输入区', ['林晚晴', '江照白'], '2026-09-11'),
      ticket('k6', 'BE-19', '返回带重置时间戳的滚动限额', '9月10日起', 'high', '平台', ['周远航'], '2026-09-10', {
        tokens: tokens(2),
        comments: [
          comment('cm1', '周远航', '2 小时前', '限额的响应头已经加上了，重置时间现在返回的还是秒数。'),
          comment('cm2', '陈默', '1 小时前', '能改成绝对时间吗？这样选择器就能对着它倒计时。'),
        ],
      }),
    ],
  },
  {
    id: 'progress',
    label: '进行中',
    limit: 4,
    cards: [
      ticket('k7', 'FE-79', '让嵌套的任务组在流式输出时有过渡动画', '9月9日起', 'medium', '区块', ['许清和', '江照白'], '2026-09-15', {
        tokens: tokens(3),
        comments: [comment('cm3', '许清和', '昨天', '任务组现在会一组接一组地落位；回复很长时，第一组折叠那一下还是会跳。')],
      }),
      ticket('k8', 'DS-31', '调整深色仪表盘卡片的图表对比度', '9月8日起', 'medium', '图表', ['沈望'], '2026-09-14'),
    ],
  },
  {
    id: 'review',
    label: '评审中',
    limit: 3,
    cards: [ticket('k9', 'FE-76', '打磨计划问题之间的切换动效', '9月7日起', 'low', '编辑器', ['林晚晴'], '2026-09-16', { tokens: tokens(4) })],
  },
  {
    id: 'done',
    label: '已完成',
    limit: 6,
    cards: [
      ticket('k10', 'DS-27', '上线卡片上的层叠头像组', '9月6日完成', 'low', '智能体', ['陈默'], '2026-09-06', { tokens: tokens(5) }),
      ticket('k11', 'FE-71', '缩放时保持生成的界面互相对齐', '9月5日完成', 'medium', '看板', ['苏一舟'], '2026-09-05'),
      ticket('k12', 'BE-16', '构建时校验模板依赖', '9月4日完成', 'high', '平台', ['周远航'], '2026-09-04', { tokens: tokens(6) }),
      ticket('k13', 'DS-25', '为区块补充减弱动效的说明', '9月3日完成', 'low', '设计', ['叶知秋'], '2026-09-03'),
    ],
  },
];
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiChip from '@/base/badges/mei-chip.vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiIconButton from '@/base/buttons/mei-icon-button.vue';
import MeiDropdown from '@/base/dropdown/mei-dropdown.vue';
import MeiDropdownGroup from '@/base/dropdown/mei-dropdown-group.vue';
import MeiDropdownItem from '@/base/dropdown/mei-dropdown-item.vue';
import MeiDropdownPopover from '@/base/dropdown/mei-dropdown-popover.vue';
import MeiDropdownTrigger from '@/base/dropdown/mei-dropdown-trigger.vue';
import MeiDrawer from '@/base/drawer/mei-drawer.vue';
import MeiInput from '@/base/input/mei-input.vue';
import MeiDrawerBody from '@/base/modal/mei-modal-body.vue';
import MeiDrawerFooter from '@/base/modal/mei-modal-footer.vue';
import MeiDrawerHeader from '@/base/modal/mei-modal-header.vue';
import MeiSelect from '@/base/select/mei-select.vue';
import MeiSelectItem from '@/base/select/mei-select-item.vue';
import MeiTextarea from '@/base/textarea/mei-textarea.vue';
import { formatCompact } from '@/charts/shared/chart-card-types';
import MeiLineChartCard from '@/charts/series/mei-line-chart-card.vue';
import MeiAppShell from '@/templates/app-shell/mei-app-shell.vue';
import { RiDeleteBinLine, RiEyeLine, RiFilter3Line, RiInboxLine, RiSortAsc } from '@/icons/generated/index';
import { cx } from '@/utils/cx';
import MeiTemplateKanban, { KANBAN_PRIORITY_COLOR, KANBAN_PRIORITY_LABEL } from './mei-template-kanban.vue';
import { templateInitials } from './template-data';

defineOptions({ name: 'MeiProjectBoard' });

const props = withDefaults(defineProps<ProjectBoardProps>(), {
  navItems: () => [],
  crumbs: () => [],
  title: undefined,
  notifications: 5,
  columns: undefined,
  defaultColumns: () => PROJECT_BOARD_COLUMNS,
  doneId: 'done',
  people: () => PROJECT_BOARD_PEOPLE,
  labels: () => PROJECT_BOARD_LABELS,
  nextNumber: undefined,
});
const emit = defineEmits<{
  'update:columns': [columns: KanbanColumn[]];
  columnsChange: [columns: KanbanColumn[]];
  newTicket: [];
  openCard: [card: KanbanCard];
  /** A ticket's properties were changed in its panel. */
  updateCard: [card: KanbanCard];
  createTicket: [card: KanbanCard];
  removeCard: [card: KanbanCard];
  comment: [card: KanbanCard, comment: KanbanComment];
  inbox: [];
  filter: [];
  notifications: [];
  navigate: [crumb: PageHeaderCrumb];
}>();

/* The board: kept here until the host takes it over */
const board = ref<KanbanColumn[]>(props.columns ?? props.defaultColumns);
watch(
  () => props.columns,
  (columns) => {
    if (columns) board.value = columns;
  },
);
const onBoard = (columns: KanbanColumn[]) => {
  board.value = columns;
  emit('update:columns', columns);
  emit('columnsChange', columns);
};
const handOver = () => emit('update:columns', board.value);
const onClear = (column: KanbanColumn) => {
  column.cards = [];
  handOver();
};

/* The board's controls: what is shown and in what order */
const PRIORITIES: KanbanPriority[] = ['low', 'medium', 'high', 'urgent'];
const sortBy = ref<KanbanSort>('manual');
const priority = ref<KanbanPriority | 'all'>('all');
const hideDone = ref(false);
const CONTROL = 'flex h-9 w-9 cursor-pointer items-center justify-center rounded-2lg border border-border-button-default bg-foreground-full text-foreground-icon-secondary shadow-[0_1px_2px_rgba(0,0,0,0.05)] outline-none transition-colors duration-150 hover:bg-background-primary-hover hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring';
const CHIP = 'flex h-8 cursor-pointer items-center gap-1.5 rounded-full border py-0.5 pr-2.5 pl-0.5 outline-none transition-[background-color,border-color] duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring';

/* The ticket's panel */
const panel = ref<'ticket' | 'new' | null>(null);
const ticketId = ref<string | null>(null);
const ticket = computed(() => {
  for (const column of board.value) {
    const card = column.cards.find((entry) => entry.id === ticketId.value);
    if (card) return { card, column };
  }
  return null;
});
const openTicket = (card: KanbanCard) => {
  ticketId.value = card.id;
  panel.value = 'ticket';
  emit('openCard', card);
};
/** A property of the ticket on show, changed in place; a new column moves the card to the top of it. */
const patch = (changes: Partial<KanbanCard> & { column?: string }) => {
  const current = ticket.value;
  if (!current) return;
  const { column: target, ...rest } = changes;
  Object.assign(current.card, rest);
  if (target !== undefined && target !== current.column.id) {
    const to = board.value.find((column) => column.id === target);
    if (to) {
      current.column.cards.splice(current.column.cards.indexOf(current.card), 1);
      to.cards.unshift(current.card);
    }
  }
  emit('updateCard', current.card);
  handOver();
};
const columnOf = computed<string | undefined>({
  get: () => ticket.value?.column.id,
  set: (id) => {
    if (id) patch({ column: String(id) });
  },
});
const hasAssignee = (card: KanbanCard, name: string) => (card.assignees ?? []).some((entry) => entry.name === name);
const toggleAssignee = (card: KanbanCard, name: string) => {
  const assignees = hasAssignee(card, name) ? (card.assignees ?? []).filter((entry) => entry.name !== name) : [...(card.assignees ?? []), { name }];
  if (card === ticket.value?.card) patch({ assignees });
  else card.assignees = assignees;
};

/* The tokens spent on the ticket, a day at a time */
const tokenPoints = computed<LineChartPoint[]>(() => (ticket.value?.card.tokens ?? []).map((value, index) => ({ label: `第 ${index + 1} 天`, value })));

/* Comments */
const draft = ref('');
const addComment = () => {
  const card = ticket.value?.card;
  const text = draft.value.trim();
  if (!card || !text) return;
  const comment: KanbanComment = { id: `c-${Date.now()}`, author: '你', at: '刚刚', text };
  card.comments = [...(card.comments ?? []), comment];
  draft.value = '';
  emit('comment', card, comment);
  handOver();
};

/* The new-ticket panel */
const blank = (): KanbanCard => ({ id: '', title: '', priority: 'medium', assignees: [], label: props.labels[0] });
const fresh = ref<KanbanCard>(blank());
const freshColumn = ref(board.value.find((column) => column.id !== props.doneId)?.id ?? board.value[0]?.id ?? '');
const openCreate = (column?: KanbanColumn) => {
  fresh.value = blank();
  if (column) freshColumn.value = column.id;
  panel.value = 'new';
};
const create = () => {
  const title = fresh.value.title.trim();
  const column = board.value.find((entry) => entry.id === freshColumn.value);
  if (!title || !column) return;
  // The key: the column's prefix (or the board's), with the next number
  const codes = board.value.flatMap((entry) => entry.cards.map((card) => card.code ?? '')).filter(Boolean);
  const numbers = codes.map((code) => Number(code.split('-')[1])).filter((number) => Number.isFinite(number));
  const prefix = (column.cards.find((card) => card.code)?.code ?? codes[0] ?? 'TS').split('-')[0];
  const card: KanbanCard = {
    ...fresh.value,
    id: `k-${Date.now()}`,
    title,
    code: `${prefix}-${props.nextNumber ?? Math.max(0, ...numbers) + 1}`,
    since: '今天创建',
    updated: new Date().toISOString(),
  };
  column.cards.unshift(card);
  panel.value = null;
  emit('createTicket', card);
  handOver();
};
const remove = () => {
  const current = ticket.value;
  if (!current) return;
  current.column.cards.splice(current.column.cards.indexOf(current.card), 1);
  panel.value = null;
  emit('removeCard', current.card);
  handOver();
};
const heading = computed(() => props.title ?? '设计任务');
</script>

<template>
  <MeiAppShell
    :nav-items="props.navItems"
    selected="project-board"
    :crumbs="props.crumbs"
    :title="heading"
    action-label="新建工单"
    :notifications="props.notifications"
    @action="emit('newTicket'); openCreate()"
    @notifications="emit('notifications')"
    @navigate="emit('navigate', $event)"
  >
    <template #tools>
      <MeiIconButton :icon="RiInboxLine" aria-label="打开项目收件箱" @click="emit('inbox')" />
      <MeiDropdown>
        <MeiDropdownTrigger :class="CONTROL" aria-label="工单排序">
          <RiSortAsc class="size-5" aria-hidden="true" />
        </MeiDropdownTrigger>
        <MeiDropdownPopover aria-label="工单排序" panel-class-name="w-[200px]">
          <MeiDropdownGroup>
            <MeiDropdownItem :selected="sortBy === 'manual'" @select="sortBy = 'manual'">看板顺序</MeiDropdownItem>
            <MeiDropdownItem :selected="sortBy === 'priority'" @select="sortBy = 'priority'">按优先级</MeiDropdownItem>
            <MeiDropdownItem :selected="sortBy === 'recent'" @select="sortBy = 'recent'">最近更新</MeiDropdownItem>
          </MeiDropdownGroup>
        </MeiDropdownPopover>
      </MeiDropdown>
      <MeiDropdown>
        <MeiDropdownTrigger :class="CONTROL" aria-label="筛选工单">
          <RiFilter3Line class="size-5" aria-hidden="true" />
        </MeiDropdownTrigger>
        <MeiDropdownPopover aria-label="筛选工单" panel-class-name="w-[200px]">
          <MeiDropdownGroup>
            <MeiDropdownItem :selected="priority === 'all'" @select="priority = 'all'">全部优先级</MeiDropdownItem>
            <MeiDropdownItem v-for="option in PRIORITIES" :key="option" :selected="priority === option" @select="priority = option">{{ KANBAN_PRIORITY_LABEL[option] }}</MeiDropdownItem>
          </MeiDropdownGroup>
        </MeiDropdownPopover>
      </MeiDropdown>
      <MeiDropdown>
        <MeiDropdownTrigger :class="CONTROL" aria-label="显示选项">
          <RiEyeLine class="size-5" aria-hidden="true" />
        </MeiDropdownTrigger>
        <MeiDropdownPopover aria-label="显示选项" panel-class-name="w-[220px]">
          <MeiDropdownGroup>
            <MeiDropdownItem :selected="!hideDone" @select="hideDone = false">显示"已完成"列</MeiDropdownItem>
            <MeiDropdownItem :selected="hideDone" @select="hideDone = true">隐藏"已完成"列</MeiDropdownItem>
          </MeiDropdownGroup>
        </MeiDropdownPopover>
      </MeiDropdown>
    </template>

    <MeiTemplateKanban
      :columns="board"
      :done-id="props.doneId"
      :sort-by="sortBy"
      :priority="priority"
      :hide-done="hideDone"
      @update:columns="onBoard"
      @open="openTicket"
      @add="openCreate($event)"
      @clear="onClear"
    />

    <!-- The ticket: its properties, its tokens, its comments -->
    <MeiDrawer :open="panel === 'ticket'" placement="end" size="lg" aria-label="工单" class-name="p-0" @update:open="panel = $event ? 'ticket' : null">
      <div v-if="ticket" class="flex h-full min-h-0 flex-col">
        <MeiDrawerHeader :title="ticket.card.code ?? '工单'" :description="ticket.card.label" />
        <MeiDrawerBody>
          <div class="flex flex-col gap-5">
            <div class="flex flex-col gap-2">
              <MeiInput :model-value="ticket.card.title" label="标题" class="w-full" @update:model-value="(value) => value.trim() !== '' && patch({ title: value })" />
              <div class="flex flex-wrap items-center gap-2">
                <MeiChip variant="bold" :color="KANBAN_PRIORITY_COLOR[ticket.card.priority ?? 'medium']">{{ KANBAN_PRIORITY_LABEL[ticket.card.priority ?? 'medium'] }}</MeiChip>
                <span v-if="ticket.card.since" class="text-caption-1-regular text-foreground-icon-secondary">{{ ticket.card.since }}</span>
              </div>
            </div>

            <!-- The properties, each changed in place -->
            <div class="grid grid-cols-2 gap-3">
              <MeiSelect :model-value="columnOf" label="状态" class-name="w-full" @change="(key) => patch({ column: String(key) })">
                <MeiSelectItem v-for="column in board" :key="column.id" :id="column.id">{{ column.label }}</MeiSelectItem>
              </MeiSelect>
              <MeiSelect :model-value="ticket.card.priority ?? 'medium'" label="优先级" class-name="w-full" @change="(key) => patch({ priority: key as KanbanPriority })">
                <MeiSelectItem v-for="option in PRIORITIES" :key="option" :id="option">{{ KANBAN_PRIORITY_LABEL[option] }}</MeiSelectItem>
              </MeiSelect>
              <MeiSelect :model-value="ticket.card.label" label="标签" class-name="w-full" @change="(key) => patch({ label: String(key) })">
                <MeiSelectItem v-for="label in props.labels" :key="label" :id="label">{{ label }}</MeiSelectItem>
              </MeiSelect>
            </div>
            <div class="flex flex-col gap-2">
              <p class="text-body-medium text-foreground-icon-secondary">负责人</p>
              <div class="flex flex-wrap gap-1.5" role="group" aria-label="负责人">
                <button
                  v-for="person in props.people"
                  :key="person.name"
                  type="button"
                  :class="cx(CHIP, hasAssignee(ticket.card, person.name) ? 'border-border-focus-ring bg-background-primary-active' : 'border-border-button-default')"
                  :aria-pressed="hasAssignee(ticket.card, person.name)"
                  @click="toggleAssignee(ticket.card, person.name)"
                >
                  <MeiAvatar size="xs" :src="person.avatar" :initials="templateInitials(person.name)" :alt="person.name" />
                  <span class="text-caption-1-medium text-text-primary">{{ person.name }}</span>
                </button>
              </div>
            </div>

            <!-- What the ticket has cost so far -->
            <MeiLineChartCard v-if="tokenPoints.length > 1" title="Token 用量" :data="tokenPoints" shape="sharp" :format="formatCompact" :height="120" control="none" aria-label="这张工单的 Token 消耗" />

            <!-- The comments -->
            <div class="flex flex-col gap-3">
              <p class="text-body-medium text-foreground-icon-secondary">评论</p>
              <ul v-if="ticket.card.comments?.length" class="flex flex-col gap-3">
                <li v-for="comment in ticket.card.comments" :key="comment.id" class="flex items-start gap-2.5">
                  <MeiAvatar size="sm" :src="comment.avatar" :initials="templateInitials(comment.author)" :alt="comment.author" />
                  <div class="flex min-w-0 flex-col gap-0.5">
                    <p class="text-caption-1-medium text-text-secondary">
                      <span class="text-text-primary">{{ comment.author }}</span>
                      <span v-if="comment.at"> · {{ comment.at }}</span>
                    </p>
                    <p class="text-body-regular text-text-primary">{{ comment.text }}</p>
                  </div>
                </li>
              </ul>
              <MeiTextarea v-model="draft" placeholder="写评论…" aria-label="写评论" :rows="2" auto-resize :max-rows="5" @keydown.ctrl.enter.prevent="addComment" @keydown.meta.enter.prevent="addComment" />
              <MeiButton variant="secondary" size="small" class="self-start" :disabled="draft.trim() === ''" @click="addComment">发表评论</MeiButton>
            </div>
          </div>
        </MeiDrawerBody>
        <MeiDrawerFooter>
          <MeiButton variant="danger" size="small" class="sm:mr-auto" :leading-icon="RiDeleteBinLine" @click="remove">删除</MeiButton>
          <MeiButton size="small" @click="panel = null">完成</MeiButton>
        </MeiDrawerFooter>
      </div>
    </MeiDrawer>

    <!-- A new ticket -->
    <MeiDrawer :open="panel === 'new'" placement="end" size="md" aria-label="新建工单" class-name="p-0" @update:open="panel = $event ? 'new' : null">
      <div class="flex h-full min-h-0 flex-col">
        <MeiDrawerHeader title="新建工单" :description="heading" />
        <MeiDrawerBody>
          <div class="flex flex-col gap-4">
            <MeiInput v-model="fresh.title" label="标题" class="w-full" placeholder="要做什么？" />
            <MeiSelect :model-value="freshColumn" label="状态" class-name="w-full" @change="(key) => (freshColumn = String(key))">
              <MeiSelectItem v-for="column in board" :key="column.id" :id="column.id">{{ column.label }}</MeiSelectItem>
            </MeiSelect>
            <div class="grid grid-cols-2 gap-3">
              <MeiSelect :model-value="fresh.priority" label="优先级" class-name="w-full" @change="(key) => (fresh.priority = key as KanbanPriority)">
                <MeiSelectItem v-for="option in PRIORITIES" :key="option" :id="option">{{ KANBAN_PRIORITY_LABEL[option] }}</MeiSelectItem>
              </MeiSelect>
              <MeiSelect :model-value="fresh.label" label="标签" class-name="w-full" @change="(key) => (fresh.label = String(key))">
                <MeiSelectItem v-for="label in props.labels" :key="label" :id="label">{{ label }}</MeiSelectItem>
              </MeiSelect>
            </div>
            <div class="flex flex-col gap-2">
              <p class="text-body-medium text-foreground-icon-secondary">负责人</p>
              <div class="flex flex-wrap gap-1.5" role="group" aria-label="负责人">
                <button
                  v-for="person in props.people"
                  :key="person.name"
                  type="button"
                  :class="cx(CHIP, hasAssignee(fresh, person.name) ? 'border-border-focus-ring bg-background-primary-active' : 'border-border-button-default')"
                  :aria-pressed="hasAssignee(fresh, person.name)"
                  @click="toggleAssignee(fresh, person.name)"
                >
                  <MeiAvatar size="xs" :src="person.avatar" :initials="templateInitials(person.name)" :alt="person.name" />
                  <span class="text-caption-1-medium text-text-primary">{{ person.name }}</span>
                </button>
              </div>
            </div>
          </div>
        </MeiDrawerBody>
        <MeiDrawerFooter>
          <MeiButton variant="secondary" size="small" @click="panel = null">取消</MeiButton>
          <MeiButton size="small" :disabled="fresh.title.trim() === ''" @click="create">创建工单</MeiButton>
        </MeiDrawerFooter>
      </div>
    </MeiDrawer>
  </MeiAppShell>
</template>

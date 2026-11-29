<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's home dashboard.
 *
 * The admin home screen: the shell with its navigation, the latest hires
 * beside the earnings by month, the revenue line beside the activity grid,
 * the KPI cards, and the customers table — searched, filtered by plan,
 * region and spend, its rows selectable, each with its purchase status
 * changed in place and its actions. Every part takes the host's data; left
 * out, a part shows the template's demo figures.
 *
 *   <MeiHomeDashboard :user="name" :stats="stats" :customers="customers" @create="createTicket" @customer="openCustomer" />
 *
 * The header's actions are the host's to handle: `create` (the primary
 * button), `filter`, `notifications`; `customer`, `person`, `remove`,
 * `edit`, `more` and `purchase` say which row was pressed and how.
 */
import type { DashboardNavItem } from '@/blocks/dashboard/mei-dashboard-sidebar.vue';
import type { Stat } from '@/blocks/dashboard/mei-stat-cards.vue';
import type { RecordsTableColumn, RecordsTableFilter } from '@/blocks/records-table/mei-records-table.vue';
import type { ContributionsCardProps, LineChartPoint } from '@/charts';
import type { TrackedBarsPoint } from '@/charts/series/mei-tracked-bars-card.vue';
import type { PageHeaderCrumb } from '@/templates/app-shell/mei-page-header.vue';
import type { TemplatePerson } from './template-data';
import { formatCurrency, formatMonth, formatNumber, formatRelativeTime } from '@/foundations/format';
import { RiChatSmile2Line, RiGroupLine, RiShoppingBasketLine, RiBox3Line, RiDeleteBinLine, RiEditLine, RiMoreLine } from '@/icons/generated/index';

export type HomePurchase = 'Pending' | 'Completed';

export interface HomeCustomer {
  id: string;
  name: string;
  product: string;
  region: string;
  status: 'Active' | 'Trial' | 'Churn risk' | 'Past due';
  /** Whether the purchase went through; changed in place. */
  purchase: HomePurchase;
  orders: number;
  /** Spent to date, in the card's currency. */
  spent: number;
  /** When the customer was last active: a timestamp or a date. Read as 2小时前, and as the date once it is more than a week back. */
  updated: string;
  avatar?: string;
}

export interface HomeDashboardProps {
  /** Greeted in the title. */
  user?: string;
  navItems?: DashboardNavItem[];
  crumbs?: PageHeaderCrumb[];
  notifications?: number;
  stats?: Stat[];
  earnings?: TrackedBarsPoint[];
  revenue?: LineChartPoint[];
  contributions?: ContributionsCardProps['data'];
  hires?: TemplatePerson[];
  hiresCount?: number;
  customers?: HomeCustomer[];
  /** Rows a page in the customers table. Default 8. */
  pageSize?: number;
}

/** A whole-yuan amount: ¥12,840. */
const yuan = (value: number) => formatCurrency(value, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
/** A moment `hours` before now, as an ISO string: when the demo's customers were last active. */
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

export const HOME_STATS: Stat[] = [
  { icon: RiGroupLine, label: '客户', value: formatNumber(9412), delta: '+4.1%', deltaColor: 'lime' },
  { icon: RiBox3Line, label: '销量', value: formatNumber(2318), delta: '-1.6%', deltaColor: 'rose' },
  { icon: RiShoppingBasketLine, label: '订单', value: formatNumber(1027), delta: '0.00%', deltaColor: 'neutral' },
  { icon: RiChatSmile2Line, label: '客服工单', value: formatNumber(463), delta: '+8.7%', deltaColor: 'lime' },
];

export const HOME_EARNINGS: TrackedBarsPoint[] = [
  { label: formatMonth(1), value: 2860 },
  { label: formatMonth(2), value: 5140 },
  { label: formatMonth(3), value: 7920 },
  { label: formatMonth(4), value: 6080 },
  { label: formatMonth(5), value: 3410 },
  { label: formatMonth(6), value: 2470 },
  { label: formatMonth(7), value: 3980 },
  { label: formatMonth(8), value: 5360 },
  { label: formatMonth(9), value: 6840 },
  { label: formatMonth(10), value: 4720 },
  { label: formatMonth(11), value: 9310 },
  { label: formatMonth(12), value: 7040 },
];

export const HOME_REVENUE: LineChartPoint[] = [
  { label: formatMonth(1), value: 2140 },
  { label: formatMonth(2), value: 2680 },
  { label: formatMonth(3), value: 3120 },
  { label: formatMonth(4), value: 2890 },
  { label: formatMonth(5), value: 3460 },
  { label: formatMonth(6), value: 4120 },
  { label: formatMonth(7), value: 3860 },
  { label: formatMonth(8), value: 4520 },
  { label: formatMonth(9), value: 5140 },
  { label: formatMonth(10), value: 4680 },
  { label: formatMonth(11), value: 5320 },
  { label: formatMonth(12), value: 6210 },
];

const customer = (id: string, name: string, product: string, region: string, status: HomeCustomer['status'], purchase: HomePurchase, orders: number, spent: number, updated: string): HomeCustomer => ({
  id,
  name,
  product,
  region,
  status,
  purchase,
  orders,
  spent,
  updated,
});

/** Each status's chip colour and what it reads as. The keys are the status values; only the labels show. */
const STATUS: Record<HomeCustomer['status'], { color: 'lime' | 'blue' | 'orange' | 'rose'; label: string }> = { Active: { color: 'lime', label: '活跃' }, Trial: { color: 'blue', label: '试用中' }, 'Churn risk': { color: 'orange', label: '流失风险' }, 'Past due': { color: 'rose', label: '逾期' } }; // check-copy:ignore

/** Twenty customers, as a table's first pages need. */
export const HOME_CUSTOMERS: HomeCustomer[] = [
  customer('c1', '北辰贸易', '成长版', '欧洲', 'Active', 'Completed', 42, 12840, hoursAgo(2)),
  customer('c2', '明澈医疗', '规模版', '美洲', 'Active', 'Completed', 67, 31200, hoursAgo(3)),
  customer('c3', '风筝文创', '入门版', '亚太', 'Trial', 'Pending', 3, 290, hoursAgo(5)),
  customer('c4', '荆棘工作室', '成长版', '欧洲', 'Churn risk', 'Pending', 18, 7460, hoursAgo(30)), // check-copy:ignore
  customer('c5', '环宇物流', '规模版', '美洲', 'Active', 'Completed', 91, 48900, hoursAgo(32)),
  customer('c6', '松峰实验室', '入门版', '美洲', 'Past due', 'Pending', 7, 1240, hoursAgo(48)), // check-copy:ignore
  customer('c7', '海角科技', '成长版', '亚太', 'Active', 'Completed', 29, 10480, hoursAgo(50)),
  customer('c8', '白桦集团', '规模版', '欧洲', 'Active', 'Completed', 54, 27300, hoursAgo(72)),
  customer('c9', '杜松工坊', '入门版', '欧洲', 'Trial', 'Pending', 2, 180, hoursAgo(74)),
  customer('c10', '红杉传媒', '成长版', '美洲', 'Active', 'Completed', 36, 15220, hoursAgo(96)),
  customer('c11', '清水有限公司', '规模版', '亚太', 'Active', 'Completed', 73, 36100, hoursAgo(98)),
  customer('c12', '蕨语文化', '入门版', '欧洲', 'Churn risk', 'Pending', 5, 960, hoursAgo(120)), // check-copy:ignore
  customer('c13', '峰顶零售', '成长版', '美洲', 'Active', 'Pending', 48, 18640, hoursAgo(122)),
  customer('c14', '蓝港商贸', '规模版', '欧洲', 'Past due', 'Completed', 22, 13800, hoursAgo(144)), // check-copy:ignore
  customer('c15', '金合欢设计', '入门版', '亚太', 'Active', 'Pending', 11, 2340, hoursAgo(146)),
  customer('c16', '磐石科技', '成长版', '美洲', 'Active', 'Completed', 31, 12960, hoursAgo(168)),
  customer('c17', '柳溪实业', '规模版', '亚太', 'Active', 'Completed', 60, 29400, hoursAgo(168)),
  customer('c18', '炉边食品', '入门版', '欧洲', 'Trial', 'Pending', 1, 90, hoursAgo(168)),
  customer('c19', '图谱货运', '成长版', '美洲', 'Active', 'Completed', 39, 16780, hoursAgo(168)),
  customer('c20', '绿茵道集团', '规模版', '欧洲', 'Active', 'Completed', 84, 42700, hoursAgo(336)),
];

export const HOME_CUSTOMER_COLUMNS: RecordsTableColumn<HomeCustomer>[] = [
  { key: 'name', header: '客户', width: 'w-[240px]' },
  { key: 'purchase', header: '购买状态', width: 'w-[150px]' },
  { key: 'region', header: '地区', width: 'w-[90px]' },
  { key: 'status', header: '状态' },
  { key: 'orders', header: '订单', align: 'end' },
  { key: 'spent', header: '累计消费', align: 'end', value: (row) => yuan(row.spent) },
  { key: 'updated', header: '最近活动', value: (row) => formatRelativeTime(row.updated) },
];

/** The toolbar's three filters: by plan, by region, by spend. */
export const HOME_CUSTOMER_FILTERS: RecordsTableFilter<HomeCustomer>[] = [
  {
    key: 'product',
    label: '全部套餐',
    options: [
      { value: '入门版', label: '入门版' },
      { value: '成长版', label: '成长版' },
      { value: '规模版', label: '规模版' },
    ],
  },
  {
    key: 'region',
    label: '全部地区',
    options: [
      { value: '欧洲', label: '欧洲' },
      { value: '美洲', label: '美洲' },
      { value: '亚太', label: '亚太' },
    ],
  },
  {
    key: 'spent',
    label: '全部消费',
    options: [
      { value: 'under-1k', label: `${yuan(1000)} 以下`, match: (row) => row.spent < 1000 },
      { value: '1k-10k', label: `${yuan(1000)} – ${yuan(10000)}`, match: (row) => row.spent >= 1000 && row.spent < 10000 },
      { value: 'over-10k', label: `${yuan(10000)} 以上`, match: (row) => row.spent >= 10000 },
    ],
  },
];
</script>

<script setup lang="ts">
import { computed } from 'vue';
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiChip from '@/base/badges/mei-chip.vue';
import MeiIconButton from '@/base/buttons/mei-icon-button.vue';
import MeiSelect from '@/base/select/mei-select.vue';
import MeiSelectItem from '@/base/select/mei-select-item.vue';
import MeiStatusDot from '@/base/badges/mei-status-dot.vue';
import MeiStatCards from '@/blocks/dashboard/mei-stat-cards.vue';
import MeiRecordsTable from '@/blocks/records-table/mei-records-table.vue';
import MeiEarningsChartCard from '@/charts/series/mei-earnings-chart-card.vue';
import MeiLineChartCard from '@/charts/series/mei-line-chart-card.vue';
import MeiContributionsCard from '@/charts/matrix/mei-contributions-card.vue';
import MeiAppShell from '@/templates/app-shell/mei-app-shell.vue';
import MeiTemplatePeopleCard from './mei-template-people-card.vue';
import { useFormat } from '@/foundations/format';
import { TEMPLATE_HIRES, templateInitials } from './template-data';

defineOptions({ name: 'MeiHomeDashboard' });

const props = withDefaults(defineProps<HomeDashboardProps>(), {
  user: '',
  navItems: () => [],
  crumbs: () => [],
  notifications: 5,
  stats: () => HOME_STATS,
  earnings: () => HOME_EARNINGS,
  revenue: () => HOME_REVENUE,
  contributions: () => [],
  hires: () => TEMPLATE_HIRES,
  hiresCount: 56,
  customers: () => HOME_CUSTOMERS,
  pageSize: 8,
});
const emit = defineEmits<{
  create: [];
  filter: [];
  notifications: [];
  customer: [customer: HomeCustomer];
  person: [person: TemplatePerson];
  team: [];
  remove: [customer: HomeCustomer];
  edit: [customer: HomeCustomer];
  more: [customer: HomeCustomer];
  /** A row's purchase status was changed in place. */
  purchase: [customer: HomeCustomer, purchase: HomePurchase];
  /** A crumb was pressed; `key` is the screen it leads to. */
  navigate: [crumb: PageHeaderCrumb];
}>();
const format = useFormat();

const title = computed(() => (props.user ? `欢迎，${props.user}` : '首页'));
/** A whole-yuan amount for the revenue line: ¥2,140. */
const money = (value: number) => format.currency(value, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
</script>

<template>
  <MeiAppShell
    :nav-items="props.navItems"
    selected="home"
    :crumbs="props.crumbs"
    :title="title"
    action-label="新建工单"
    filter-label="筛选"
    :notifications="props.notifications"
    @action="emit('create')"
    @filter="emit('filter')"
    @notifications="emit('notifications')"
    @navigate="emit('navigate', $event)"
  >
    <div class="grid grid-cols-1 gap-4 xl:grid-cols-5">
      <MeiTemplatePeopleCard class="xl:col-span-2" :people="props.hires" :count="props.hiresCount" link-label="查看团队" @select="emit('person', $event)" @link="emit('team')" />
      <div class="xl:col-span-3">
        <MeiEarningsChartCard :data="props.earnings" />
      </div>
    </div>

    <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <MeiLineChartCard title="收入" :data="props.revenue" :format="money" />
      <!-- The activity grid needs its width; the line does with a third -->
      <MeiContributionsCard :data="props.contributions.length ? props.contributions : undefined" />
    </div>

    <MeiStatCards :stats="props.stats" />

    <MeiRecordsTable
      :rows="props.customers"
      :columns="HOME_CUSTOMER_COLUMNS"
      :filters="HOME_CUSTOMER_FILTERS"
      :get-row-id="(row) => row.id"
      item-label="位客户"
      :page-size="props.pageSize"
      :search-keys="['name']"
      selectable
      aria-label="客户"
      @row-click="emit('customer', $event)"
    >
      <template #cell-name="{ row }">
        <span class="flex min-w-0 items-center gap-2">
          <MeiAvatar size="sm" :src="row.avatar" :initials="templateInitials(row.name)" :alt="row.name" />
          <span class="truncate text-body-medium text-text-primary">{{ row.name }}</span>
        </span>
      </template>
      <!-- The purchase status, changed in place -->
      <template #cell-purchase="{ row }">
        <MeiSelect :model-value="row.purchase" size="sm" class="w-[150px]" :aria-label="`购买状态：${row.name}`" @change="(key) => emit('purchase', row, key as HomePurchase)">
          <MeiSelectItem id="Pending"><MeiStatusDot color="yellow" />待处理</MeiSelectItem>
          <MeiSelectItem id="Completed"><MeiStatusDot color="green" />已完成</MeiSelectItem>
          <template #value="{ selectedKey }">
            <MeiStatusDot :color="selectedKey === 'Completed' ? 'green' : 'yellow'" />
            {{ selectedKey === 'Completed' ? '已完成' : '待处理' }}
          </template>
        </MeiSelect>
      </template>
      <template #cell-status="{ row }">
        <MeiChip variant="bold" :color="STATUS[row.status].color">{{ STATUS[row.status].label }}</MeiChip>
      </template>
      <template #cell-orders="{ value }">
        <span class="text-body-medium text-text-primary tabular-nums">{{ value }}</span>
      </template>
      <template #actions="{ row }">
        <MeiIconButton size="small" class="border-transparent bg-transparent shadow-none hover:bg-background-primary-hover" :icon="RiDeleteBinLine" :aria-label="`删除「${row.name}」`" @click="emit('remove', row)" />
        <MeiIconButton size="small" class="border-transparent bg-transparent shadow-none hover:bg-background-primary-hover" :icon="RiEditLine" :aria-label="`编辑「${row.name}」`" @click="emit('edit', row)" />
        <MeiIconButton size="small" class="border-transparent bg-transparent shadow-none hover:bg-background-primary-hover" :icon="RiMoreLine" :aria-label="`「${row.name}」的更多操作`" @click="emit('more', row)" />
      </template>
    </MeiRecordsTable>
  </MeiAppShell>
</template>

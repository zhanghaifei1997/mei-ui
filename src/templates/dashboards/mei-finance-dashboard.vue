<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's finance
 * dashboard.
 *
 * A personal finance screen: the balance cards, where the money comes from
 * and goes to (a Sankey across the width), spending by category (a stacked
 * gauge), the portfolio's risk against its return (a scatter, sized by
 * position), when the spending happens (a heatmap), and the transactions.
 *
 *   <MeiFinanceDashboard :transactions="transactions" :cash-flow="links" @add-transaction="add" @transaction="open" />
 *
 * Every part takes the host's data and falls back to the template's demo
 * figures. `addTransaction` is the header's primary action; `transaction`
 * says which row was pressed.
 */
import type { DashboardNavItem } from '@/blocks/dashboard/mei-dashboard-sidebar.vue';
import type { Stat } from '@/blocks/dashboard/mei-stat-cards.vue';
import type { RecordsTableColumn, RecordsTableFilter } from '@/blocks/records-table/mei-records-table.vue';
import type { SankeyChartLink, SankeyChartNode } from '@/charts';
import type { RadialChartItem, ScatterChartSeries } from '@/charts';
import type { HeatmapChartRow } from '@/charts';
import type { PageHeaderCrumb } from '@/templates/app-shell/mei-page-header.vue';
import { formatCurrency, formatRelativeTime } from '@/foundations/format';
import { RiBankCardLine, RiBarChartGroupedLine, RiHandCoinLine, RiWallet3Line } from '@/icons/generated/index';

export interface FinanceTransaction {
  id: string;
  /** When it happened: a timestamp or a date. Read as 3小时前 or 昨天, and as the date once it is more than a week back. */
  date: string;
  merchant: string;
  category: 'Income' | 'Housing' | 'Food' | 'Transport' | 'Investing' | 'Leisure';
  account: string;
  /** Negative for money leaving. */
  amount: number;
}

export interface FinanceDashboardProps {
  navItems?: DashboardNavItem[];
  crumbs?: PageHeaderCrumb[];
  notifications?: number;
  stats?: Stat[];
  cashFlowNodes?: SankeyChartNode[];
  cashFlowLinks?: SankeyChartLink[];
  spending?: RadialChartItem[];
  portfolio?: ScatterChartSeries[];
  spendingHeatmap?: { columns: string[]; rows: HeatmapChartRow[] };
  transactions?: FinanceTransaction[];
  pageSize?: number;
}

/** A whole-yuan amount: ¥62,480. */
const yuan = (value: number) => formatCurrency(value, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
/** A moment `hours` before now, as an ISO string: when the demo's transactions happened. */
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
/** What each category reads as. The keys are the category values; only the labels show. */
const CATEGORY_LABEL: Record<FinanceTransaction['category'], string> = { Income: '收入', Housing: '住房', Food: '餐饮', Transport: '交通', Investing: '投资', Leisure: '娱乐' };

export const FINANCE_STATS: Stat[] = [
  { icon: RiWallet3Line, label: '总余额', value: yuan(62480), delta: '+3.2%', deltaColor: 'lime' },
  { icon: RiHandCoinLine, label: '收入', value: yuan(14960), delta: '+6.1%', deltaColor: 'lime' },
  { icon: RiBankCardLine, label: '支出', value: yuan(7310), delta: '+2.4%', deltaColor: 'rose' },
  { icon: RiBarChartGroupedLine, label: '已投资', value: yuan(21750), delta: '+8.4%', deltaColor: 'lime' },
];

/** A demo month's cash flow: three incomes, seven destinations. */
export const FINANCE_CASH_FLOW: { nodes: SankeyChartNode[]; links: SankeyChartLink[] } = {
  nodes: [
    { name: '工资', color: 'chart-7' },
    { name: '自由职业', color: 'chart-6' },
    { name: '股息', color: 'chart-5' },
  ],
  links: [
    { source: '工资', target: '投资', value: 3200 },
    { source: '工资', target: '储蓄', value: 2900 },
    { source: '工资', target: '房租', value: 1650 },
    { source: '工资', target: '日用杂货', value: 620 },
    { source: '工资', target: '订阅', value: 140 },
    { source: '自由职业', target: '储蓄', value: 1800 },
    { source: '自由职业', target: '餐饮', value: 460 },
    { source: '自由职业', target: '交通', value: 210 },
    { source: '股息', target: '投资', value: 740 },
    { source: '股息', target: '餐饮', value: 120 },
  ],
};

export const FINANCE_SPENDING: RadialChartItem[] = [
  { label: '住房', value: 1650 },
  { label: '投资', value: 3940, color: 'chart-7' },
  { label: '餐饮', value: 1200, color: 'chart-8' },
  { label: '出行', value: 210, color: 'chart-1' },
];

const holding = (x: number, y: number, z: number, label: string) => ({ x, y, z, label });

/** A demo portfolio: risk (volatility, %) against expected return (%), sized by position. */
export const FINANCE_PORTFOLIO: ScatterChartSeries[] = [
  {
    label: '指数基金',
    points: [holding(12, 7.2, 38, '宽基指数'), holding(14, 8.1, 22, '发达市场'), holding(16, 9.4, 14, '新兴市场')],
  },
  { label: '个股', color: 'chart-3', points: [holding(24, 13.8, 9, '科技'), holding(31, 17.2, 6, '生物医药'), holding(21, 11.4, 5, '零售')] },
  { label: '债券', color: 'chart-6', points: [holding(4, 3.1, 12, '国债'), holding(7, 4.2, 8, '企业债')] },
];

const HOURS = ['06', '09', '12', '15', '18', '21'];
/** A demo week's spending by weekday and part of the day. */
export const FINANCE_HEATMAP: { columns: string[]; rows: HeatmapChartRow[] } = {
  columns: HOURS,
  rows: [
    { label: '周一', values: [6, 14, 38, 21, 54, 32] },
    { label: '周二', values: [5, 12, 44, 18, 47, 28] },
    { label: '周三', values: [7, 10, 41, 25, 61, 35] },
    { label: '周四', values: [4, 16, 36, 20, 52, 44] },
    { label: '周五', values: [8, 18, 49, 31, 88, 72] },
    { label: '周六', values: [2, 9, 57, 42, 96, 81] },
    { label: '周日', values: [3, 11, 48, 35, 64, 39] },
  ],
};

const transaction = (id: string, date: string, merchant: string, category: FinanceTransaction['category'], account: string, amount: number): FinanceTransaction => ({
  id,
  date,
  merchant,
  category,
  account,
  amount,
});

export const FINANCE_TRANSACTIONS: FinanceTransaction[] = [
  transaction('t1', hoursAgo(3), '工资 — 宏图科技', 'Income', '活期 ··4821', 4200),
  transaction('t2', hoursAgo(5), '绿野生鲜', 'Food', '信用卡 ··9034', -38.2),
  transaction('t3', hoursAgo(30), '房租', 'Housing', '活期 ··4821', -1650),
  transaction('t4', hoursAgo(32), '买入指数基金', 'Investing', '证券', -800),
  transaction('t5', hoursAgo(48), '市内交通', 'Transport', '信用卡 ··9034', -42.5),
  transaction('t6', hoursAgo(50), '流媒体会员', 'Leisure', '信用卡 ··9034', -18.99),
  transaction('t7', hoursAgo(72), '九号意式餐厅', 'Leisure', '信用卡 ··9034', -74),
  transaction('t8', hoursAgo(74), '股息 — 维塔能源', 'Income', '证券', 126.4),
  transaction('t9', hoursAgo(96), '康民药店', 'Food', '信用卡 ··9034', -21.6),
  transaction('t10', hoursAgo(98), '共享汽车', 'Transport', '信用卡 ··9034', -19),
  transaction('t11', hoursAgo(120), '自由职业结算单 #118', 'Income', '活期 ··4821', 1450),
  transaction('t12', hoursAgo(122), '生鲜超市', 'Food', '信用卡 ··9034', -86.3),
  transaction('t13', hoursAgo(144), '债券利息', 'Income', '证券', 42.1),
  transaction('t14', hoursAgo(146), '电影票', 'Leisure', '信用卡 ··9034', -32),
  transaction('t15', hoursAgo(168), '火车票', 'Transport', '信用卡 ··9034', -128),
];

export const FINANCE_TRANSACTION_COLUMNS: RecordsTableColumn<FinanceTransaction>[] = [
  { key: 'date', header: '时间', width: 'w-[110px]', value: (row) => formatRelativeTime(row.date) },
  { key: 'merchant', header: '商户', width: 'w-[260px]' },
  { key: 'category', header: '类别' },
  { key: 'account', header: '账户', width: 'w-[160px]' },
  { key: 'amount', header: '金额', align: 'end', value: (row) => `${row.amount < 0 ? '−' : '+'}${formatCurrency(Math.abs(row.amount))}` },
];

/** The table's filters: by account, by category, by amount. */
export const FINANCE_TRANSACTION_FILTERS: RecordsTableFilter<FinanceTransaction>[] = [
  { key: 'account', label: '全部账户', options: [...new Set(FINANCE_TRANSACTIONS.map((row) => row.account))].map((account) => ({ value: account, label: account })) },
  { key: 'category', label: '全部类别', options: [...new Set(FINANCE_TRANSACTIONS.map((row) => row.category))].map((category) => ({ value: category, label: CATEGORY_LABEL[category] })) },
  {
    key: 'amount',
    label: '全部金额',
    options: [
      { value: 'in', label: '收入', match: (row) => row.amount > 0 },
      { value: 'out', label: '支出', match: (row) => row.amount < 0 },
      { value: 'over-500', label: `${yuan(500)} 以上`, match: (row) => Math.abs(row.amount) >= 500 },
    ],
  },
];
</script>

<script setup lang="ts">
import MeiChip from '@/base/badges/mei-chip.vue';
import MeiStatCards from '@/blocks/dashboard/mei-stat-cards.vue';
import MeiRecordsTable from '@/blocks/records-table/mei-records-table.vue';
import MeiSankeyChartCard from '@/charts/shape/mei-sankey-chart-card.vue';
import MeiScatterChartCard from '@/charts/shape/mei-scatter-chart-card.vue';
import MeiRadialChartCard from '@/charts/rings/mei-radial-chart-card.vue';
import MeiHeatmapChartCard from '@/charts/matrix/mei-heatmap-chart-card.vue';
import MeiAppShell from '@/templates/app-shell/mei-app-shell.vue';
import { useFormat } from '@/foundations/format';

defineOptions({ name: 'MeiFinanceDashboard' });

const props = withDefaults(defineProps<FinanceDashboardProps>(), {
  navItems: () => [],
  crumbs: () => [],
  notifications: 5,
  stats: () => FINANCE_STATS,
  cashFlowNodes: () => FINANCE_CASH_FLOW.nodes,
  cashFlowLinks: () => FINANCE_CASH_FLOW.links,
  spending: () => FINANCE_SPENDING,
  portfolio: () => FINANCE_PORTFOLIO,
  spendingHeatmap: () => FINANCE_HEATMAP,
  transactions: () => FINANCE_TRANSACTIONS,
  pageSize: 8,
});
const emit = defineEmits<{
  addTransaction: [];
  filter: [];
  notifications: [];
  transaction: [transaction: FinanceTransaction];
  navigate: [crumb: PageHeaderCrumb];
}>();
const format = useFormat();

/** A whole-yuan amount for the charts: ¥3,200. */
const money = (value: number) => format.currency(value, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
const CATEGORY_COLOR = { Income: 'lime', Housing: 'purple', Food: 'orange', Transport: 'blue', Investing: 'cyan', Leisure: 'rose' } as const;
const title = '财务';
</script>

<template>
  <MeiAppShell
    :nav-items="props.navItems"
    selected="finance"
    :crumbs="props.crumbs"
    :title="title"
    action-label="新建交易"
    filter-label="筛选"
    :notifications="props.notifications"
    @action="emit('addTransaction')"
    @filter="emit('filter')"
    @notifications="emit('notifications')"
    @navigate="emit('navigate', $event)"
  >
    <MeiStatCards :stats="props.stats" />

    <MeiSankeyChartCard title="现金流" :nodes="props.cashFlowNodes" :links="props.cashFlowLinks" :format="money" range="本月" :delta="0.061" :axis-labels="['收入', '支出']" />

    <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <MeiRadialChartCard variant="stacked" title="分类支出" :data="props.spending" :format="money" range="本月" :delta="0.024" tiles />
      <MeiScatterChartCard title="投资组合" :series="props.portfolio" :axis-labels="['风险', '收益']" :format="format.percent" :format-x="format.percent" range="年初至今" :delta="0.062" />
      <MeiHeatmapChartCard class="md:col-span-2 xl:col-span-1" title="时段支出" :columns="props.spendingHeatmap.columns" :rows="props.spendingHeatmap.rows" color="chart-6" range="近 12 周" :delta="0.036" />
    </div>

    <MeiRecordsTable :rows="props.transactions" :columns="FINANCE_TRANSACTION_COLUMNS" :filters="FINANCE_TRANSACTION_FILTERS" :get-row-id="(row) => row.id" item-label="笔交易" :page-size="props.pageSize" :search-keys="['merchant']" aria-label="交易" @row-click="emit('transaction', $event)">
      <template #cell-category="{ row }">
        <MeiChip variant="bold" :color="CATEGORY_COLOR[row.category]">{{ CATEGORY_LABEL[row.category] }}</MeiChip>
      </template>
      <template #cell-amount="{ row, value }">
        <span class="text-body-medium tabular-nums" :class="row.amount < 0 ? 'text-text-primary' : 'text-accent-600 dark:text-accent-400'">{{ value }}</span>
      </template>
    </MeiRecordsTable>
  </MeiAppShell>
</template>

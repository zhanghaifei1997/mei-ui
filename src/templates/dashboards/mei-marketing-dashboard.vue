<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's marketing
 * dashboard.
 *
 * A marketing analytics screen: the campaign cards, the acquisition funnel,
 * spend by channel (a stacked gauge), where the traffic comes from (a ranked
 * list in tabs), ad spend against return (bars and a line on two axes),
 * visitors over time (areas by channel), and the campaigns.
 *
 *   <MeiMarketingDashboard :campaigns="campaigns" :funnel="stages" @create-campaign="create" @campaign="open" />
 */
import type { DashboardNavItem } from '@/blocks/dashboard/mei-dashboard-sidebar.vue';
import type { Stat } from '@/blocks/dashboard/mei-stat-cards.vue';
import type { RecordsTableColumn, RecordsTableFilter } from '@/blocks/records-table/mei-records-table.vue';
import type { RadialChartItem, FunnelChartStage, BarListTab, ComboChartRow, AreaChartRow } from '@/charts';
import type { PageHeaderCrumb } from '@/templates/app-shell/mei-page-header.vue';
import { formatCurrency, formatDate, formatMonth, formatNumber } from '@/foundations/format';
import { RiFundsLine, RiEyeLine, RiMouseLine, RiPriceTag3Line } from '@/icons/generated/index';

export interface MarketingCampaign {
  id: string;
  name: string;
  channel: 'Search' | 'Social' | 'Display' | 'Email' | 'Video';
  status: 'Live' | 'Paused' | 'Ended' | 'Draft';
  /**
   * The date the schedule hinges on: the end of a live or a finished campaign, the pause of a paused one, the start of
   * a draft. Read as 6月30日 截止, 已于 6月1日 结束, 已于 6月10日 暂停 or 7月1日 开始; a campaign that runs on leaves it empty.
   * Anything that is not a date reads as written.
   */
  dates: string;
  spend: number;
  /** Return on ad spend, as a multiple. */
  roas: number;
}

export interface MarketingDashboardProps {
  navItems?: DashboardNavItem[];
  crumbs?: PageHeaderCrumb[];
  notifications?: number;
  stats?: Stat[];
  funnel?: FunnelChartStage[];
  spendByChannel?: RadialChartItem[];
  sources?: BarListTab[];
  spendVsReturn?: ComboChartRow[];
  visitors?: AreaChartRow[];
  campaigns?: MarketingCampaign[];
  pageSize?: number;
}

/** A whole-yuan amount: ¥18,640. */
const yuan = (value: number) => formatCurrency(value, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
/** What each channel reads as. The keys are the channel values; only the labels show. */
const CHANNEL_LABEL: Record<MarketingCampaign['channel'], string> = { Search: '搜索', Social: '社交', Display: '展示', Email: '邮件', Video: '视频' };
/** What each status reads as. The keys are the status values; only the labels show. */
const STATUS_LABEL: Record<MarketingCampaign['status'], string> = { Live: '投放中', Paused: '已暂停', Ended: '已结束', Draft: '草稿' };

/** The schedule line of a campaign, from its status and its date. */
const scheduleOf = (campaign: MarketingCampaign): string => {
  const day = formatDate(campaign.dates, { style: 'month-day' });
  if (!day) return campaign.status === 'Live' ? '长期进行' : '待定';
  if (campaign.status === 'Ended') return `已于 ${day} 结束`;
  if (campaign.status === 'Paused') return `已于 ${day} 暂停`;
  if (campaign.status === 'Draft') return `${day} 开始`;
  return `${day} 截止`;
};

export const MARKETING_STATS: Stat[] = [
  { icon: RiFundsLine, label: '广告支出', value: yuan(18640), delta: '+4.8%', deltaColor: 'lime' },
  { icon: RiEyeLine, label: '曝光量', value: formatNumber(1_420_000, { notation: 'compact', maximumFractionDigits: 1 }), delta: '+11.2%', deltaColor: 'lime' },
  { icon: RiMouseLine, label: '转化数', value: formatNumber(986), delta: '+3.9%', deltaColor: 'lime' },
  { icon: RiPriceTag3Line, label: '单次点击成本', value: formatCurrency(0.94), delta: '-6.1%', deltaColor: 'rose' },
];

/** A demo acquisition funnel. */
export const MARKETING_FUNNEL: FunnelChartStage[] = [
  { label: '曝光', value: 72600 },
  { label: '点击', value: 19800 },
  { label: '访问', value: 14400 },
  { label: '注册', value: 3210 },
  { label: '转化', value: 986 },
];

export const MARKETING_SPEND: RadialChartItem[] = [
  { label: '搜索', value: 7900 },
  { label: '社交', value: 5400, color: 'chart-3' },
  { label: '视频', value: 3100, color: 'chart-8' },
  { label: '展示', value: 2240, color: 'chart-6' },
];

export const MARKETING_SOURCES: BarListTab[] = [
  {
    id: 'channel',
    label: '渠道',
    items: [{ label: '自然搜索', value: 4820 }, { label: '付费搜索', value: 3160 }, { label: '社交', value: 2140 }, { label: '邮件', value: 1280 }, { label: '引荐', value: 640 }],
  },
  {
    id: 'region',
    label: '地区',
    items: [{ label: '欧洲', value: 5120 }, { label: '北美', value: 4380 }, { label: '亚太', value: 2460 }, { label: '拉美', value: 900 }],
  },
  {
    id: 'device',
    label: '设备',
    items: [{ label: '移动端', value: 6840 }, { label: '桌面端', value: 5120 }, { label: '平板', value: 900 }],
  },
];

/** Six months of spend (bars) against return (line). */
export const MARKETING_SPEND_RETURN: ComboChartRow[] = [
  { label: formatMonth(1), spend: 2400, roas: 2.9 },
  { label: formatMonth(2), spend: 2800, roas: 3.1 },
  { label: formatMonth(3), spend: 3100, roas: 2.8 },
  { label: formatMonth(4), spend: 2900, roas: 3.4 },
  { label: formatMonth(5), spend: 3400, roas: 3.6 },
  { label: formatMonth(6), spend: 4040, roas: 3.8 },
];

/** Visitors by channel, stacked. */
export const MARKETING_VISITORS: AreaChartRow[] = [
  { label: formatMonth(1), search: 3200, social: 1800, email: 640 },
  { label: formatMonth(2), search: 3460, social: 2140, email: 720 },
  { label: formatMonth(3), search: 3120, social: 2680, email: 810 },
  { label: formatMonth(4), search: 3890, social: 2420, email: 760 },
  { label: formatMonth(5), search: 4210, social: 2960, email: 940 },
  { label: formatMonth(6), search: 4820, social: 3310, email: 1120 },
];
export const MARKETING_VISITOR_SERIES = [
  { key: 'search', label: '搜索' },
  { key: 'social', label: '社交' },
  { key: 'email', label: '邮件' },
];

const campaign = (id: string, name: string, channel: MarketingCampaign['channel'], status: MarketingCampaign['status'], dates: string, spend: number, roas: number): MarketingCampaign => ({
  id,
  name,
  channel,
  status,
  dates,
  spend,
  roas,
});

export const MARKETING_CAMPAIGNS: MarketingCampaign[] = [
  campaign('m1', '春季发布 — 搜索', 'Search', 'Live', '2026-06-30', 3200, 3.8),
  campaign('m2', '品牌短片剪辑', 'Video', 'Live', '2026-07-15', 2400, 2.4),
  campaign('m3', '再营销 — 弃购用户', 'Display', 'Live', '', 1400, 4.6),
  campaign('m4', '月度资讯 — 6 月', 'Email', 'Ended', '2026-06-01', 320, 6.1),
  campaign('m5', '创作者系列', 'Social', 'Paused', '2026-06-10', 2800, 2.1),
  campaign('m6', '夏季大促预告', 'Social', 'Draft', '2026-07-01', 1600, 0),
  campaign('m7', '竞品用户争夺', 'Search', 'Ended', '2026-05-20', 2100, 3.2),
  campaign('m8', '播客赞助', 'Video', 'Live', '2026-08-31', 3600, 1.9),
  campaign('m9', '会员召回', 'Email', 'Live', '', 180, 5.4),
  campaign('m10', '应用安装冲刺', 'Display', 'Ended', '2026-05-12', 980, 2.7),
];

export const MARKETING_CAMPAIGN_COLUMNS: RecordsTableColumn<MarketingCampaign>[] = [
  { key: 'name', header: '活动', width: 'w-[280px]' },
  { key: 'channel', header: '渠道' },
  { key: 'status', header: '状态' },
  { key: 'dates', header: '排期', value: scheduleOf },
  { key: 'spend', header: '支出', align: 'end', value: (row) => yuan(row.spend) },
  { key: 'roas', header: '回报', align: 'end', value: (row) => (row.roas > 0 ? `${formatNumber(row.roas, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}×` : '—') },
];

/** The table's filters: by channel and by status. */
export const MARKETING_CAMPAIGN_FILTERS: RecordsTableFilter<MarketingCampaign>[] = [
  {
    key: 'channel',
    label: '全部渠道',
    options: [
      { value: 'Search', label: '搜索' },
      { value: 'Social', label: '社交' },
      { value: 'Display', label: '展示' },
      { value: 'Email', label: '邮件' },
      { value: 'Video', label: '视频' },
    ],
  },
  {
    key: 'status',
    label: '全部状态',
    options: [
      { value: 'Live', label: '投放中' },
      { value: 'Paused', label: '已暂停' },
      { value: 'Ended', label: '已结束' },
      { value: 'Draft', label: '草稿' },
    ],
  },
];
</script>

<script setup lang="ts">
import MeiChip from '@/base/badges/mei-chip.vue';
import MeiStatCards from '@/blocks/dashboard/mei-stat-cards.vue';
import MeiRecordsTable from '@/blocks/records-table/mei-records-table.vue';
import MeiFunnelChartCard from '@/charts/ranked/mei-funnel-chart-card.vue';
import MeiRadialChartCard from '@/charts/rings/mei-radial-chart-card.vue';
import MeiBarListCard from '@/charts/ranked/mei-bar-list-card.vue';
import MeiComboChartCard from '@/charts/series/mei-combo-chart-card.vue';
import MeiAreaChartCard from '@/charts/series/mei-area-chart-card.vue';
import MeiAppShell from '@/templates/app-shell/mei-app-shell.vue';
import { useFormat } from '@/foundations/format';

defineOptions({ name: 'MeiMarketingDashboard' });

const props = withDefaults(defineProps<MarketingDashboardProps>(), {
  navItems: () => [],
  crumbs: () => [],
  notifications: 5,
  stats: () => MARKETING_STATS,
  funnel: () => MARKETING_FUNNEL,
  spendByChannel: () => MARKETING_SPEND,
  sources: () => MARKETING_SOURCES,
  spendVsReturn: () => MARKETING_SPEND_RETURN,
  visitors: () => MARKETING_VISITORS,
  campaigns: () => MARKETING_CAMPAIGNS,
  pageSize: 8,
});
const emit = defineEmits<{
  createCampaign: [];
  filter: [];
  notifications: [];
  campaign: [campaign: MarketingCampaign];
  navigate: [crumb: PageHeaderCrumb];
}>();
const format = useFormat();

/** A whole-yuan amount for the charts: ¥3,200. */
const money = (value: number) => format.currency(value, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
/** A return as a multiple: 3.8×. */
const multiple = (value: number) => `${format.number(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}×`;
const STATUS_COLOR = { Live: 'lime', Paused: 'yellow', Ended: 'neutral', Draft: 'blue' } as const;
const CHANNEL_COLOR = { Search: 'blue', Social: 'purple', Display: 'cyan', Email: 'orange', Video: 'rose' } as const;
const title = '营销';
</script>

<template>
  <MeiAppShell
    :nav-items="props.navItems"
    selected="marketing"
    :crumbs="props.crumbs"
    :title="title"
    action-label="新建活动"
    filter-label="筛选"
    :notifications="props.notifications"
    @action="emit('createCampaign')"
    @filter="emit('filter')"
    @notifications="emit('notifications')"
    @navigate="emit('navigate', $event)"
  >
    <MeiStatCards :stats="props.stats" />

    <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <MeiFunnelChartCard title="获客漏斗" :stages="props.funnel" :format="money" range="近 30 天" :delta="0.052" />
      <MeiRadialChartCard variant="stacked" title="渠道支出" :data="props.spendByChannel" :format="money" range="近 30 天" :delta="0.041" tiles />
      <MeiBarListCard title="流量来源" metric-label="访客" :tabs="props.sources" />
    </div>

    <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <MeiComboChartCard
        title="广告支出与回报"
        :data="props.spendVsReturn"
        :bar="{ key: 'spend', label: '广告支出', format: money }"
        :line="{ key: 'roas', label: '回报', color: 'chart-3', format: multiple }"
        range="近 6 个月"
        :delta="0.064"
      />
      <MeiAreaChartCard title="各渠道访客" :data="props.visitors" :series="MARKETING_VISITOR_SERIES" range="近 6 个月" :delta="0.083" />
    </div>

    <MeiRecordsTable
      :rows="props.campaigns"
      :columns="MARKETING_CAMPAIGN_COLUMNS"
      :filters="MARKETING_CAMPAIGN_FILTERS"
      :get-row-id="(row) => row.id"
      item-label="个活动"
      :page-size="props.pageSize"
      :search-keys="['name']"
      aria-label="活动"
      @row-click="emit('campaign', $event)"
    >
      <template #cell-channel="{ row }">
        <MeiChip variant="bold" :color="CHANNEL_COLOR[row.channel]">{{ CHANNEL_LABEL[row.channel] }}</MeiChip>
      </template>
      <template #cell-status="{ row }">
        <MeiChip variant="bold" :color="STATUS_COLOR[row.status]">{{ STATUS_LABEL[row.status] }}</MeiChip>
      </template>
    </MeiRecordsTable>
  </MeiAppShell>
</template>

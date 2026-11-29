<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's HR management.
 *
 * A people screen: the headcount cards, the latest hires, the hiring
 * pipeline as stage bars, engagement as a score radar, hires against
 * attrition (bars and a line on two axes), the staff by team (a ranked list
 * in tabs), and the employee table.
 *
 *   <MeiHrManagement :employees="employees" :pipeline="stages" @invite="invite" @employee="openProfile" />
 */
import type { DashboardNavItem } from '@/blocks/dashboard/mei-dashboard-sidebar.vue';
import type { Stat } from '@/blocks/dashboard/mei-stat-cards.vue';
import type { RecordsTableColumn, RecordsTableFilter } from '@/blocks/records-table/mei-records-table.vue';
import type { BarListTab, ComboChartRow, StageBarsStage } from '@/charts';
import type { RadarChartRow } from '@/charts';
import type { PageHeaderCrumb } from '@/templates/app-shell/mei-page-header.vue';
import type { TemplatePerson } from './template-data';
import { formatNumber, formatRelativeTime } from '@/foundations/format';
import { RiTimerLine, RiTeamLine, RiUserAddLine, RiUserUnfollowLine } from '@/icons/generated/index';

export interface HrEmployee extends TemplatePerson {
  status: 'Active' | 'On leave' | 'Notice';
  location: string;
}

export interface HrManagementProps {
  navItems?: DashboardNavItem[];
  crumbs?: PageHeaderCrumb[];
  notifications?: number;
  stats?: Stat[];
  hires?: TemplatePerson[];
  hiresCount?: number;
  pipeline?: StageBarsStage[];
  engagement?: RadarChartRow[];
  hiresVsAttrition?: ComboChartRow[];
  teams?: BarListTab[];
  employees?: HrEmployee[];
  pageSize?: number;
}

/** A moment `days` before now, as an ISO string: when the demo's employees joined. */
const joinedDaysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
/** Each status's chip colour and what it reads as. The keys are the status values; only the labels show. */
const STATUS: Record<HrEmployee['status'], { color: 'lime' | 'yellow' | 'rose'; label: string }> = { Active: { color: 'lime', label: '在职' }, 'On leave': { color: 'yellow', label: '休假' }, Notice: { color: 'rose', label: '已提离职' } }; // check-copy:ignore

export const HR_STATS: Stat[] = [
  { icon: RiTeamLine, label: '员工总数', value: formatNumber(236), delta: '+6.2%', deltaColor: 'lime' },
  { icon: RiUserAddLine, label: '在招职位', value: formatNumber(11), delta: '-2', deltaColor: 'lime' },
  { icon: RiTimerLine, label: '招聘周期', value: '21 天', delta: '-3 天', deltaColor: 'lime' },
  { icon: RiUserUnfollowLine, label: '离职率', value: '4.1%', delta: '+0.3%', deltaColor: 'rose' },
];

export const HR_PIPELINE: StageBarsStage[] = [
  { label: '已投递', value: 386 },
  { label: '初筛通过', value: 172 },
  { label: '已面试', value: 69 },
  { label: '已发录用通知', value: 26 },
  { label: '已入职', value: 17 },
];

/** Engagement, scored out of 100 on six axes. */
export const HR_ENGAGEMENT: RadarChartRow[] = [
  { label: '认可', score: 78 },
  { label: '成长', score: 71 },
  { label: '平衡', score: 84 },
  { label: '薪酬', score: 66 },
  { label: '团队', score: 88 },
  { label: '发声', score: 74 },
];

/** Hires (bars) and attrition in percent (line), by quarter. */
export const HR_HIRES_ATTRITION: ComboChartRow[] = [
  { label: '一季度', hires: 14, attrition: 3.9 },
  { label: '二季度', hires: 21, attrition: 4.4 },
  { label: '三季度', hires: 19, attrition: 3.6 },
  { label: '四季度', hires: 26, attrition: 4.1 },
];

export const HR_TEAMS: BarListTab[] = [
  {
    id: 'team',
    label: '团队',
    items: [{ label: '工程部', value: 84 }, { label: '销售部', value: 46 }, { label: '客服部', value: 38 }, { label: '设计部', value: 22 }, { label: '人事部', value: 14 }],
  },
  {
    id: 'location',
    label: '工作地点',
    items: [{ label: '北京', value: 96 }, { label: '上海', value: 58 }, { label: '深圳', value: 44 }, { label: '远程', value: 38 }],
  },
  {
    id: 'tenure',
    label: '司龄',
    items: [{ label: '1 年以内', value: 72 }, { label: '1–3 年', value: 98 }, { label: '3–5 年', value: 46 }, { label: '5 年以上', value: 20 }],
  },
];

const employee = (source: TemplatePerson, status: HrEmployee['status'], location: string): HrEmployee => ({ ...source, status, location });

/** A demo staff list. */
export const HR_EMPLOYEES: HrEmployee[] = [
  employee({ id: 'e1', name: '赵文博', role: '工程负责人', joined: joinedDaysAgo(1095), team: '平台部', email: 'ingrid.solberg@example.com' }, 'Active', '北京'),
  employee({ id: 'e2', name: '孙悦', role: '前端工程师', joined: joinedDaysAgo(730), team: '产品部', email: 'mateo.alvarez@example.com' }, 'Active', '上海'),
  employee({ id: 'e3', name: '吴俊杰', role: '站点可靠性工程师', joined: joinedDaysAgo(365), team: '平台部', email: 'chidi.okonkwo@example.com' }, 'On leave', '北京'), // check-copy:ignore
  employee({ id: 'e4', name: '郑晓雯', role: '安全分析师', joined: joinedDaysAgo(240), team: '安全部', email: 'fatima.zahra@example.com' }, 'Active', '远程'),
  employee({ id: 'e5', name: '冯天宇', role: '数据工程师', joined: joinedDaysAgo(365), team: '数据部', email: 'nikolai.petrov@example.com' }, 'Active', '深圳'),
  employee({ id: 'e6', name: '何佳怡', role: '人事伙伴', joined: joinedDaysAgo(120), team: '人事部', email: 'hana.kovac@example.com' }, 'Active', '北京'),
  employee({ id: 'e7', name: '许文轩', role: '技术支持工程师', joined: joinedDaysAgo(210), team: '客服部', email: 'lucas.meyer@example.com' }, 'Notice', '上海'),
  employee({ id: 'e8', name: '吕思远', role: '技术文档工程师', joined: joinedDaysAgo(150), team: '文档部', email: 'grace.osei@example.com' }, 'Active', '远程'),
  employee({ id: 'e9', name: '林可欣', role: '品牌设计师', joined: joinedDaysAgo(0.25), team: '设计部', email: 'lena.fischer@example.com' }, 'Active', '北京'),
  employee({ id: 'e10', name: '王浩然', role: '后端工程师', joined: joinedDaysAgo(2), team: '平台部', email: 'omar.haddad@example.com' }, 'Active', '上海'),
  employee({ id: 'e11', name: '张若楠', role: '数据分析师', joined: joinedDaysAgo(5), team: '数据部', email: 'priya.nair@example.com' }, 'Active', '深圳'),
  employee({ id: 'e12', name: '周子昂', role: '客户经理', joined: joinedDaysAgo(7), team: '销售部', email: 'tomas.ribeiro@example.com' }, 'Active', '上海'),
];

export const HR_EMPLOYEE_COLUMNS: RecordsTableColumn<HrEmployee>[] = [
  { key: 'name', header: '姓名', width: 'w-[240px]' },
  { key: 'role', header: '职位', width: 'w-[200px]' },
  { key: 'team', header: '部门' },
  { key: 'location', header: '工作地点' },
  { key: 'status', header: '状态' },
  { key: 'joined', header: '入职时间', value: (row) => formatRelativeTime(row.joined) },
];

/** A filter's options: a list's own values, each with what it reads as — as written where `labelOf` has nothing. */
const optionsOf = <T extends string>(rows: (T | undefined)[], labelOf: (value: T) => string = (value) => value) =>
  [...new Set(rows.filter((value): value is T => value !== undefined))].map((value) => ({ value, label: labelOf(value) }));

/** The table's filters: by team, by status, by location; their options are the list's own values. */
export const HR_EMPLOYEE_FILTERS: RecordsTableFilter<HrEmployee>[] = [
  { key: 'team', label: '全部部门', options: optionsOf(HR_EMPLOYEES.map((row) => row.team)) },
  { key: 'status', label: '全部状态', options: optionsOf(HR_EMPLOYEES.map((row) => row.status), (status) => STATUS[status].label) },
  { key: 'location', label: '全部地点', options: optionsOf(HR_EMPLOYEES.map((row) => row.location)) },
];
</script>

<script setup lang="ts">
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiChip from '@/base/badges/mei-chip.vue';
import MeiStatCards from '@/blocks/dashboard/mei-stat-cards.vue';
import MeiRecordsTable from '@/blocks/records-table/mei-records-table.vue';
import MeiStageBarsCard from '@/charts/ranked/mei-stage-bars-card.vue';
import MeiBarListCard from '@/charts/ranked/mei-bar-list-card.vue';
import MeiRadarChartCard from '@/charts/shape/mei-radar-chart-card.vue';
import MeiComboChartCard from '@/charts/series/mei-combo-chart-card.vue';
import MeiAppShell from '@/templates/app-shell/mei-app-shell.vue';
import { useFormat } from '@/foundations/format';
import MeiTemplatePeopleCard from './mei-template-people-card.vue';
import { TEMPLATE_HIRES, templateInitials } from './template-data';

defineOptions({ name: 'MeiHrManagement' });

const props = withDefaults(defineProps<HrManagementProps>(), {
  navItems: () => [],
  crumbs: () => [],
  notifications: 3,
  stats: () => HR_STATS,
  hires: () => TEMPLATE_HIRES,
  hiresCount: 56,
  pipeline: () => HR_PIPELINE,
  engagement: () => HR_ENGAGEMENT,
  hiresVsAttrition: () => HR_HIRES_ATTRITION,
  teams: () => HR_TEAMS,
  employees: () => HR_EMPLOYEES,
  pageSize: 8,
});
const emit = defineEmits<{
  invite: [];
  filter: [];
  notifications: [];
  employee: [employee: HrEmployee];
  person: [person: TemplatePerson];
  navigate: [crumb: PageHeaderCrumb];
}>();
const format = useFormat();

const title = '人事';
</script>

<template>
  <MeiAppShell
    :nav-items="props.navItems"
    selected="hr"
    :crumbs="props.crumbs"
    :title="title"
    action-label="邀请成员"
    filter-label="筛选"
    :notifications="props.notifications"
    @action="emit('invite')"
    @filter="emit('filter')"
    @notifications="emit('notifications')"
    @navigate="emit('navigate', $event)"
  >
    <MeiStatCards :stats="props.stats" />

    <div class="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <MeiTemplatePeopleCard :people="props.hires" :count="props.hiresCount" @select="emit('person', $event)" />
      <MeiStageBarsCard title="招聘漏斗" :stages="props.pipeline" range="本季度" :delta="0.061" />
      <MeiRadarChartCard variant="score" title="敬业度" :data="props.engagement" :series="[{ key: 'score', label: '得分' }]" :max="100" :alert-below="0.7" color="chart-3" range="本季度" />
    </div>

    <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <MeiComboChartCard
        title="入职与离职"
        :data="props.hiresVsAttrition"
        :bar="{ key: 'hires', label: '入职人数' }"
        :line="{ key: 'attrition', label: '离职率', color: 'chart-3', format: format.percent }"
        range="今年"
        :delta="0.072"
      />
      <MeiBarListCard metric-label="人数" :tabs="props.teams" />
    </div>

    <MeiRecordsTable
      :rows="props.employees"
      :columns="HR_EMPLOYEE_COLUMNS"
      :filters="HR_EMPLOYEE_FILTERS"
      :get-row-id="(row) => row.id"
      item-label="名员工"
      :page-size="props.pageSize"
      :search-keys="['name']"
      aria-label="员工"
      @row-click="emit('employee', $event)"
    >
      <template #cell-name="{ row }">
        <span class="flex min-w-0 items-center gap-2">
          <MeiAvatar size="sm" :src="row.avatar" :initials="templateInitials(row.name)" :alt="row.name" />
          <span class="truncate text-body-medium text-text-primary">{{ row.name }}</span>
        </span>
      </template>
      <template #cell-status="{ row }">
        <MeiChip variant="bold" :color="STATUS[row.status].color">{{ STATUS[row.status].label }}</MeiChip>
      </template>
    </MeiRecordsTable>
  </MeiAppShell>
</template>

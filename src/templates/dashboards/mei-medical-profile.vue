<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's medical profile.
 *
 * A health dashboard: who the patient is, the week's steps, last night's
 * sleep score, the calendar of how active each day was — choosing a day
 * draws its rings beside it — the alerts that need attention, and the
 * patients table, searched and filtered.
 *
 * The patient card and the alerts feed are the free-tier cards, ported as
 * MeiPatientInfoCard and MeiImportantAlertsCard (see the `medical` family);
 * the screen around them is MeiUI's own.
 *
 *   <MeiMedicalProfile :patient="patient" :days="days" :patients="patients" @patient-row="openChart" />
 *
 * The date the calendar has chosen is the template's to keep
 * (`v-model:date`); the rings beside it follow.
 */
import type { DashboardNavItem } from '@/blocks/dashboard/mei-dashboard-sidebar.vue';
import type { RecordsTableColumn, RecordsTableFilter } from '@/blocks/records-table/mei-records-table.vue';
import type { ActiveDay } from '@/charts';
import type { SleepScoreMetric } from '@/charts';
import type { TrackedBarsPoint } from '@/charts';
import type { PageHeaderCrumb } from '@/templates/app-shell/mei-page-header.vue';
import type { PatientDetail } from '@/templates/medical/mei-patient-info-card.vue';

export interface MedicalPatient {
  id: string;
  name: string;
  /** Shown in the patients table beside rows that share this patient; the card itself shows initials, as upstream's does. */
  avatar?: string;
  /** A line of the record under the name: date of birth, blood type, the general practitioner. */
  details?: PatientDetail[];
}

export interface MedicalPerson {
  id: string;
  name: string;
  ward: string;
  status: '稳定' | '观察中' | '病危' | '已出院';
  practitioner: string;
  avatar?: string;
}

export interface MedicalProfileProps {
  navItems?: DashboardNavItem[];
  crumbs?: PageHeaderCrumb[];
  notifications?: number;
  patient?: MedicalPatient;
  /** The pool the alerts feed draws from, by week. */
  alertKinds?: MedicalAlertKind[];
  /** The alerts card's title. */
  alertsTitle?: string;
  steps?: TrackedBarsPoint[];
  sleep?: SleepScoreMetric[];
  days?: ActiveDay[];
  today?: Date | string;
  date?: Date | string | null;
  defaultDate?: Date | string;
  patients?: MedicalPerson[];
  pageSize?: number;
}

/** 演示用的病人档案，和移植来的病人卡展示的一致。 */
export const MEDICAL_PATIENT: MedicalPatient = {
  id: 'mrn-58214',
  name: '林晚晴',
  details: [
    { label: '出生日期', value: '1997年7月28日' },
    { label: '性别', value: '女' },
    { label: '血型', value: 'A 型 Rh 阳性' },
    { label: '主治医生', value: '陈景明' },
  ],
};

const WEEKDAY_STEPS: [string, number][] = [
  ['周一', 7820],
  ['周二', 3140],
  ['周三', 2960],
  ['周四', 8460],
  ['周五', 9120],
  ['周六', 6480],
  ['周日', 3940],
];
export const MEDICAL_STEPS: TrackedBarsPoint[] = WEEKDAY_STEPS.map(([label, value]) => ({ label, value }));

export const MEDICAL_SLEEP: SleepScoreMetric[] = [
  { label: '时长', detail: '6小时50分', score: 44, max: 50, color: 'chart-5' },
  { label: '入睡时间', detail: '提前 20 分钟', score: 27, max: 30, color: 'chart-3' },
  { label: '中断', detail: '醒来 4 次', score: 17, max: 20, color: 'chart-6' },
];

const wave = (seed: number) => Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1;

/** Five months of days ending today, each with how far its three rings closed and how many steps were taken. */
export const MEDICAL_TODAY = '2026-07-08';
export const MEDICAL_DAYS: ActiveDay[] = Array.from({ length: 153 }, (_, index) => {
  const date = new Date(Date.UTC(2026, 6, 8) - (152 - index) * 86400000);
  const move = wave(index + 3);
  return {
    date,
    rings: [move, wave(index + 57), wave(index + 103)],
    value: Math.round(move * 14000),
  };
});

const person = (id: string, name: string, ward: MedicalPerson['ward'], status: MedicalPerson['status'], practitioner: string): MedicalPerson => ({ id, name, ward, status, practitioner });

/** The wards and the statuses, spelled once: the rows, the filters and the colours all read them. */
const WARDS = ['心内科', '急诊', '综合科', '产科', '神经内科', '骨科'] as const;
const STATUSES: MedicalPerson['status'][] = ['稳定', '观察中', '病危', '已出院'];

/** A demo ward list. */
export const MEDICAL_PATIENTS: MedicalPerson[] = [
  person('r1', '周雅婷', '心内科', '观察中', '陈景明'),
  person('r2', '吴建国', '骨科', '稳定', '林知遥'),
  person('r3', '苏晚晴', '产科', '稳定', '白若云'),
  person('r4', '邓子昂', '急诊', '病危', '陈景明'),
  person('r5', '渡边由纪', '神经内科', '观察中', '林知遥'),
  person('r6', '阿玛拉·迪亚洛', '综合科', '已出院', '白若云'),
  person('r7', '何静姝', '心内科', '稳定', '陈景明'),
  person('r8', '连嘉树', '骨科', '已出院', '林知遥'),
  person('r9', '努尔·拉赫曼', '产科', '稳定', '白若云'),
  person('r10', '林亦舟', '神经内科', '观察中', '林知遥'),
  person('r11', '格雷塔·尼尔森', '综合科', '稳定', '白若云'),
  person('r12', '罗启铭', '急诊', '病危', '陈景明'),
];

export const MEDICAL_PATIENT_COLUMNS: RecordsTableColumn<MedicalPerson>[] = [
  { key: 'name', header: '病人', width: 'w-[220px]' },
  { key: 'ward', header: '科室' },
  { key: 'status', header: '状态' },
  { key: 'practitioner', header: '主治医生' },
];

/** The table's filters: by ward and by status. */
export const MEDICAL_PATIENT_FILTERS: RecordsTableFilter<MedicalPerson>[] = [
  {
    key: 'ward',
    label: '全部科室',
    options: WARDS.map((ward) => ({ value: ward, label: ward })),
  },
  {
    key: 'status',
    label: '全部状态',
    options: STATUSES.map((status) => ({ value: status, label: status })),
  },
];
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiChip from '@/base/badges/mei-chip.vue';
import MeiRecordsTable from '@/blocks/records-table/mei-records-table.vue';
import MeiStepsChartCard from '@/charts/series/mei-steps-chart-card.vue';
import MeiSleepScoreCard from '@/charts/rings/mei-sleep-score-card.vue';
import MeiActivityRingsCard from '@/charts/rings/mei-activity-rings-card.vue';
import MeiMostActiveDaysCard from '@/charts/matrix/mei-most-active-days-card.vue';
import type { ActivityRing } from '@/charts/rings/mei-activity-rings-card.vue';
import MeiAppShell from '@/templates/app-shell/mei-app-shell.vue';
import MeiImportantAlertsCard from '@/templates/medical/mei-important-alerts-card.vue';
import type { MedicalAlertKind } from '@/templates/medical/mei-important-alerts-card.vue';
import MeiPatientInfoCard from '@/templates/medical/mei-patient-info-card.vue';
import { formatDate } from '@/foundations/format';
import { calendarDate, calendarDayKey } from '@/blocks/calendar/calendar-model';
import { templateInitials } from './template-data';

defineOptions({ name: 'MeiMedicalProfile' });

const props = withDefaults(defineProps<MedicalProfileProps>(), {
  navItems: () => [],
  crumbs: () => [],
  notifications: 12,
  patient: () => MEDICAL_PATIENT,
  alertKinds: undefined,
  alertsTitle: undefined,
  steps: () => MEDICAL_STEPS,
  sleep: () => MEDICAL_SLEEP,
  days: () => MEDICAL_DAYS,
  today: () => MEDICAL_TODAY,
  date: undefined,
  defaultDate: () => MEDICAL_TODAY,
  patients: () => MEDICAL_PATIENTS,
  pageSize: 8,
});
const emit = defineEmits<{
  share: [];
  edit: [];
  /** The patient card's photo button. */
  photo: [];
  notifications: [];
  patientRow: [person: MedicalPerson];
  /** The calendar chose a day. */
  'update:date': [date: Date];
  dateChange: [day: ActiveDay];
  navigate: [crumb: PageHeaderCrumb];
}>();

/* The chosen day: kept here, handed to the host, and taken back when the host sets it */
const chosenKey = ref<string | null>(calendarDayKey(calendarDate(props.date ?? props.defaultDate ?? props.today)));
watch(
  () => props.date,
  (date) => {
    if (date) chosenKey.value = calendarDayKey(calendarDate(date));
  },
);
const chosen = computed(() => props.days.find((day) => calendarDayKey(calendarDate(day.date)) === chosenKey.value));
const dateModel = computed<Date | null>({
  get: () => (chosen.value ? calendarDate(chosen.value.date) : null),
  set: (date) => {
    chosenKey.value = date ? calendarDayKey(date) : null;
    if (!date) return;
    emit('update:date', date);
    if (chosen.value) emit('dateChange', chosen.value);
  },
});
/** The chosen day's rings: energy, minutes, kilometres, each against its goal. */
const rings = computed<ActivityRing[]>(() => {
  const progress = chosen.value?.rings ?? [0, 0, 0];
  return [
    { label: '活力', value: Math.round((progress[0] ?? 0) * 1600), goal: 1600, color: 'chart-3' },
    { label: '锻炼', value: Math.round((progress[1] ?? 0) * 120), goal: 120, color: 'chart-2' },
    { label: '距离', value: Math.round((progress[2] ?? 0) * 100) / 10, goal: 10, color: 'chart-4' },
  ];
});
const ringsTitle = computed(() => (chosen.value ? `${formatDate(calendarDate(chosen.value.date), { style: 'month-day' })} · 活动` : '活动'));
const STATUS_COLOR = { 稳定: 'lime', 观察中: 'yellow', 病危: 'rose', 已出院: 'neutral' } as const;
</script>

<template>
  <MeiAppShell
    :nav-items="props.navItems"
    selected="medical"
    :crumbs="props.crumbs"
    :title="props.patient.name"
    :notifications="props.notifications"
    @notifications="emit('notifications')"
    @navigate="emit('navigate', $event)"
  >
    <template #actions>
      <MeiButton variant="secondary" @click="emit('share')">分享</MeiButton>
      <MeiButton @click="emit('edit')">编辑档案</MeiButton>
    </template>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <!-- Who the patient is: the free-tier card, ported — initials, the photo button, the name, the record -->
      <MeiPatientInfoCard :name="props.patient.name" :details="props.patient.details" @add-photo="emit('photo')" />

      <MeiStepsChartCard :data="props.steps" />
      <MeiSleepScoreCard :metrics="props.sleep" />
    </div>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <!-- The calendar and the rings share the chosen day -->
      <MeiMostActiveDaysCard v-model:date="dateModel" :days="props.days" :today="props.today" :height="248" @date-change="emit('dateChange', $event)" />
      <MeiActivityRingsCard :title="ringsTitle" :rings="rings" />
      <MeiImportantAlertsCard :title="props.alertsTitle" :kinds="props.alertKinds" />
    </div>

    <MeiRecordsTable
      :rows="props.patients"
      :columns="MEDICAL_PATIENT_COLUMNS"
      :filters="MEDICAL_PATIENT_FILTERS"
      :get-row-id="(row) => row.id"
      item-label="病人"
      :page-size="props.pageSize"
      :search-keys="['name']"
      aria-label="病人"
      @row-click="emit('patientRow', $event)"
    >
      <template #cell-name="{ row }">
        <span class="flex min-w-0 items-center gap-2">
          <MeiAvatar size="sm" :src="row.avatar" :initials="templateInitials(row.name)" :alt="row.name" />
          <span class="truncate text-body-medium text-text-primary">{{ row.name }}</span>
        </span>
      </template>
      <template #cell-status="{ row }">
        <MeiChip variant="bold" :color="STATUS_COLOR[row.status]">{{ row.status }}</MeiChip>
      </template>
    </MeiRecordsTable>
  </MeiAppShell>
</template>

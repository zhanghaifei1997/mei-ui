/* Medical：医疗档案模板用得上的三块零件（移植自 BoardUI 免费层的 components/application/medical，MIT）。 */
export { default as MeiImportantAlertsCard } from './mei-important-alerts-card.vue';
export type { ImportantAlertsCardProps, MedicalAlert, MedicalAlertKind } from './mei-important-alerts-card.vue';
export { MEDICAL_ALERT_KINDS, weekAlerts } from './mei-important-alerts-card.vue';
export { default as MeiPatientInfoCard } from './mei-patient-info-card.vue';
export type { PatientDetail, PatientInfoCardProps } from './mei-patient-info-card.vue';
export { default as MeiWeekRangePill } from './mei-week-range-pill.vue';
export type { WeekRangePillProps } from './mei-week-range-pill.vue';
// `hash` and the month names clash with the charts' own helpers of the same name; only the medical data this family adds is public
export { BASE_WEEK_START, dayActivity, ringPct, weekLabel, weekStart, YEAR as MEDICAL_YEAR } from './medical-data';
export type { DayActivity, SelectedDay } from './medical-data';

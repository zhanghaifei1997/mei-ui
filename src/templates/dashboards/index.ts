/* Dashboards：六个仪表盘整屏（原创实现，对标 BoardUI Pro 的同名模板）及其共用零件。 */
export { default as MeiHomeDashboard } from './mei-home-dashboard.vue';
export { HOME_CUSTOMER_COLUMNS, HOME_CUSTOMER_FILTERS, HOME_CUSTOMERS, HOME_EARNINGS, HOME_REVENUE, HOME_STATS } from './mei-home-dashboard.vue';
export type { HomeCustomer, HomeDashboardProps, HomePurchase } from './mei-home-dashboard.vue';
export { default as MeiFinanceDashboard } from './mei-finance-dashboard.vue';
export {
  FINANCE_CASH_FLOW,
  FINANCE_HEATMAP,
  FINANCE_PORTFOLIO,
  FINANCE_SPENDING,
  FINANCE_STATS,
  FINANCE_TRANSACTION_COLUMNS,
  FINANCE_TRANSACTION_FILTERS,
  FINANCE_TRANSACTIONS,
} from './mei-finance-dashboard.vue';
export type { FinanceDashboardProps, FinanceTransaction } from './mei-finance-dashboard.vue';
export { default as MeiMarketingDashboard } from './mei-marketing-dashboard.vue';
export {
  MARKETING_CAMPAIGN_COLUMNS,
  MARKETING_CAMPAIGN_FILTERS,
  MARKETING_CAMPAIGNS,
  MARKETING_FUNNEL,
  MARKETING_SOURCES,
  MARKETING_SPEND,
  MARKETING_SPEND_RETURN,
  MARKETING_STATS,
  MARKETING_VISITORS,
  MARKETING_VISITOR_SERIES,
} from './mei-marketing-dashboard.vue';
export type { MarketingCampaign, MarketingDashboardProps } from './mei-marketing-dashboard.vue';
export { default as MeiHrManagement } from './mei-hr-management.vue';
export { HR_EMPLOYEE_COLUMNS, HR_EMPLOYEE_FILTERS, HR_EMPLOYEES, HR_ENGAGEMENT, HR_HIRES_ATTRITION, HR_PIPELINE, HR_STATS, HR_TEAMS } from './mei-hr-management.vue';
export type { HrEmployee, HrManagementProps } from './mei-hr-management.vue';
export { default as MeiMedicalProfile } from './mei-medical-profile.vue';
export {
  MEDICAL_DAYS,
  MEDICAL_PATIENT,
  MEDICAL_PATIENT_COLUMNS,
  MEDICAL_PATIENT_FILTERS,
  MEDICAL_PATIENTS,
  MEDICAL_SLEEP,
  MEDICAL_STEPS,
  MEDICAL_TODAY,
} from './mei-medical-profile.vue';
export type { MedicalPatient, MedicalPerson, MedicalProfileProps } from './mei-medical-profile.vue';
export { default as MeiProjectBoard } from './mei-project-board.vue';
export { PROJECT_BOARD_COLUMNS, PROJECT_BOARD_LABELS, PROJECT_BOARD_PEOPLE } from './mei-project-board.vue';
export type { ProjectBoardProps } from './mei-project-board.vue';
export { default as MeiTemplatePeopleCard } from './mei-template-people-card.vue';
export type { TemplatePeopleCardProps } from './mei-template-people-card.vue';
export { default as MeiTemplateKanban } from './mei-template-kanban.vue';
export { KANBAN_PRIORITY_COLOR } from './mei-template-kanban.vue';
export type { KanbanCard, KanbanColumn, KanbanComment, KanbanPerson, KanbanPriority, KanbanSort, TemplateKanbanProps } from './mei-template-kanban.vue';
export { default as MeiTemplateAlerts } from './mei-template-alerts.vue';
export type { TemplateAlert, TemplateAlertsProps } from './mei-template-alerts.vue';
export { TEMPLATE_HIRES, TEMPLATE_SCREENS, TEMPLATE_STAFF, templateInitials } from './template-data';
export type { TemplateNavRow, TemplatePerson } from './template-data';

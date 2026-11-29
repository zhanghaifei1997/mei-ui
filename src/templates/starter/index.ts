/* Starter：Chat Starter 的外壳与页面（移植自 BoardUI 免费层的 app-shell、components-catalog、app/ 路由，MIT）。 */
export { default as MeiStarterAppShell } from './mei-starter-app-shell.vue';
export type { StarterAppShellProps } from './mei-starter-app-shell.vue';
export { default as MeiNotificationBell } from './mei-notification-bell.vue';
export type { NotificationBellProps } from './mei-notification-bell.vue';
export { default as MeiCatalogTierFilter } from './mei-catalog-tier-filter.vue';
export type { CatalogTierFilterProps } from './mei-catalog-tier-filter.vue';
export { default as MeiStarterCatalog } from './mei-starter-catalog.vue';
export type { StarterCatalogProps } from './mei-starter-catalog.vue';
export { default as MeiStarterLoginPage } from './mei-starter-login.vue';
export type { StarterLoginPageProps } from './mei-starter-login.vue';
export { default as MeiStarterSignupPage } from './mei-starter-signup.vue';
export type { StarterSignupPageProps } from './mei-starter-signup.vue';
export { default as MeiStarterDashboardPage } from './mei-starter-dashboard.vue';
export type { StarterDashboardPageProps } from './mei-starter-dashboard.vue';
export { default as MeiStarterComponentsPage } from './mei-starter-components.vue';
export type { StarterComponentsPageProps } from './mei-starter-components.vue';
// The pages' navigation is `starterNav`, exported with MeiAgentChat (MeiAgentChat shares it)
export { STARTER_SITE_PREFIX, STARTER_NOTIFICATIONS, STARTER_UNREAD_COUNT, starterSelected } from './starter-nav';
export { CATALOG_SECTIONS } from './starter-catalog';
export type { CatalogEntry, CatalogFilter, CatalogSection, CatalogTier } from './starter-catalog';

import type { DashboardNavItem } from '@mei/ui';
import { DASHBOARD_NAV, TEMPLATE_SCREENS, starterNav } from '@mei/ui';

// 演示站里，模板侧栏的每一行指向对应模板的演示页（哈希路由）。
const DEMO_SLUG: Record<string, string> = {
  home: 'home-dashboard',
  'project-board': 'project-board',
  marketing: 'marketing-dashboard',
  calendar: 'calendar',
  finance: 'finance-dashboard',
  medical: 'medical-profile',
  hr: 'hr-management',
  'ai-chat': 'ai-chat',
  'ai-image': 'ai-image-generation',
  profile: 'ai-profile',
};

const toDemo = (row: DashboardNavItem): DashboardNavItem => ({ ...row, href: `#/${DEMO_SLUG[row.key] ?? row.key}` });

/** 六个后台模板的侧栏：仪表盘之间互相跳转。 */
export const templateNav: DashboardNavItem[] = TEMPLATE_SCREENS.map(toDemo);

/** AI 资料页的侧栏：后台的各屏加上 AI 聊天、AI 图像生成和资料页。 */
export const aiTemplateNav: DashboardNavItem[] = DASHBOARD_NAV.map(toDemo);

const STARTER_SLUG: Record<string, string> = {
  chat: 'chat-starter',
  dashboard: 'starter-dashboard',
  components: 'starter-components',
  login: 'starter-login',
  signup: 'starter-signup',
};

/** 起步模板外壳的侧栏：五个页面各自指向对应的演示页。 */
export const starterDemoNav: DashboardNavItem[] = starterNav().map((row) => ({ ...row, href: `#/${STARTER_SLUG[row.key] ?? row.key}` }));

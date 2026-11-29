/**
 * Ported from BoardUI `components/application/app-shell/app-shell.tsx` (`STARTER_SITE_PREFIX`, MIT)
 * and `components/application/app-shell/starter-notifications.ts` (MIT).
 *
 * What the Chat Starter's pages share beyond their navigation (`starterNav`, exported with
 * MeiAgentChat): where the starter lives, which nav key a path is on, and the inbox its
 * bell opens. In MeiUI there is no router in the library, so the two things upstream read
 * off the URL are a constant and a function of a path.
 */
import type { NotificationCenterItem } from '@/blocks/notification-center/mei-notification-center.vue';
import { RiDownloadCloud2Line, RiGitPullRequestLine, RiShieldCheckLine } from '@/icons/generated/index';

/** Where the starter lives on boardui.com; "" in a deployed copy. */
export const STARTER_SITE_PREFIX = '/templates/chat-starter';

/** The nav key of the page at `pathname` (upstream's `useStarterSelected`, which read the URL). */
export function starterSelected(pathname: string, base = ''): string {
  const rest = pathname.slice(base.length);
  if (rest.startsWith('/dashboard')) return 'dashboard';
  if (rest.startsWith('/components')) return 'components';
  return 'chat';
}

/** The starter's inbox. Three unread, matching the sidebar badge and the bell. */
export const STARTER_NOTIFICATIONS: NotificationCenterItem[] = [
  {
    id: 'mention-notes',
    category: 'mentions',
    group: '今天',
    title: '林知遥提到了你',
    description: '仪表盘发布前，能帮我看一下新的空状态吗？',
    timestamp: '2 分钟',
    unread: true,
    avatar: { initials: '林', alt: '林知遥', color: 'pink' },
    actions: [
      { id: 'reply', label: '回复', variant: 'primary' },
      { id: 'view', label: '查看对话', variant: 'secondary' },
    ],
  },
  {
    id: 'backup-ready',
    category: 'system',
    group: '今天',
    title: '工作区备份已就绪',
    description: '每日备份已完成，可以下载了。',
    timestamp: '18 分钟',
    unread: true,
    status: 'success',
    icon: RiDownloadCloud2Line,
    actions: [{ id: 'download', label: '下载', variant: 'secondary' }],
  },
  {
    id: 'review-request',
    category: 'activity',
    group: '今天',
    title: '请求评审输入区的改动',
    description: '沈望提交了一个合并请求，改动了聊天输入区和思考状态的指示器。',
    timestamp: '1 小时',
    unread: true,
    icon: RiGitPullRequestLine,
    actions: [{ id: 'review', label: '去评审', variant: 'primary' }],
  },
  {
    id: 'key-rotated',
    category: 'system',
    group: '昨天',
    title: 'API 密钥已轮换',
    description: '模型供应商的密钥已更换，下次构建时部署会生效。',
    timestamp: '1 天',
    status: 'information',
    icon: RiShieldCheckLine,
  },
  {
    id: 'mention-launch',
    category: 'mentions',
    group: '昨天',
    title: '白若云提到了你',
    description: '我这边上线清单已经做完了，你那边还有要处理的吗？',
    timestamp: '1 天',
    avatar: { initials: '白', alt: '白若云', color: 'blue' },
  },
];

export const STARTER_UNREAD_COUNT = STARTER_NOTIFICATIONS.filter((item) => item.unread).length;

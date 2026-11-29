import type { Component } from 'vue';

// 目录的分组标题是界面文案，写中文；条目里的组件名是导出名，保留原文
export type DemoGroup = '基础样式' | '基础组件' | '区块' | '图表' | '模板';

export interface DemoEntry {
  slug: string;
  title: string;
  group: DemoGroup;
  /** 对应的 BoardUI 文档页（/zh-hans 之下），用来并排对照 */
  upstream: string;
  load: () => Promise<Component>;
  /** 演示页的源码原文，给"代码"视图和"复制页面"用 */
  source: () => Promise<string>;
}

/** 目录元数据：标题与分组与 BoardUI 的目录保持一致。写好 demos/<slug>.vue 后自动出现在导航里。 */
const META: Record<string, [DemoGroup, string]> = {
  color: ['基础样式', 'Color 颜色'],
  typography: ['基础样式', 'Typography 字体排版'],
  accordion: ['基础组件', 'Accordion 手风琴'],
  announcement: ['基础组件', 'Announcement 公告'],
  avatar: ['基础组件', 'Avatar 头像'],
  breadcrumb: ['基础组件', 'Breadcrumb 面包屑'],
  button: ['基础组件', 'Button 按钮'],
  'button-group': ['基础组件', 'Button Group 按钮组'],
  carousel: ['基础组件', 'Carousel 轮播'],
  checkbox: ['基础组件', 'Checkbox 复选框'],
  chip: ['基础组件', 'Chip 标签'],
  counter: ['基础组件', 'Counter 计数器 · Badge · Kbd · Status Dot'],
  'close-button': ['基础组件', 'Close Button 关闭按钮'],
  'command-palette': ['基础组件', 'Command Palette 命令面板'],
  'token-input': ['基础组件', 'Token Input 令牌输入框'],
  'context-menu': ['基础组件', 'Context Menu 右键菜单'],
  'color-picker': ['基础组件', 'Color Picker 颜色选择器'],
  combobox: ['基础组件', 'Combobox 组合框'],
  'date-calendar': ['基础组件', 'Date Calendar 日期日历'],
  'date-picker': ['基础组件', 'Date Picker 日期选择器'],
  divider: ['基础组件', 'Divider 分隔线'],
  drawer: ['基础组件', 'Drawer 抽屉'],
  dropdown: ['基础组件', 'Dropdown 下拉菜单'],
  'file-upload': ['基础组件', 'File Upload 文件上传'],
  'icon-button': ['基础组件', 'Icon Button 图标按钮'],
  input: ['基础组件', 'Input 输入框'],
  'input-otp': ['基础组件', 'Input OTP 验证码输入'],
  'link-button': ['基础组件', 'Link Button 链接按钮'],
  meter: ['基础组件', 'Meter 计量条'],
  modal: ['基础组件', 'Modal 模态框'],
  notification: ['基础组件', 'Notification 通知卡片'],
  'number-field': ['基础组件', 'Number Field 数字输入框'],
  pagination: ['基础组件', 'Pagination 分页'],
  popover: ['基础组件', 'Popover 弹出框'],
  progress: ['基础组件', 'Progress 进度'],
  radio: ['基础组件', 'Radio 单选框'],
  'segmented-control': ['基础组件', 'Segmented Control 分段控件'],
  'search-field': ['基础组件', 'Search Field 搜索框'],
  select: ['基础组件', 'Select 选择框'],
  skeleton: ['基础组件', 'Skeleton 骨架屏'],
  slider: ['基础组件', 'Slider 滑块'],
  'social-button': ['基础组件', 'Social Button 第三方登录按钮'],
  spinner: ['基础组件', 'Spinner 加载动画'],
  switch: ['基础组件', 'Switch 开关'],
  table: ['基础组件', 'Table 表格'],
  tabs: ['基础组件', 'Tabs 选项卡'],
  'tag-group': ['基础组件', 'Tag Group 标签组'],
  textarea: ['基础组件', 'Textarea 多行文本框'],
  'time-field': ['基础组件', 'Time Field 时间输入框'],
  toast: ['基础组件', 'Toast 轻提示'],
  'tree-view': ['基础组件', 'Tree View 树形视图'],
  tooltip: ['基础组件', 'Tooltip 提示框'],
  'agent-thinking': ['区块', 'Agent Thinking 智能体思考状态'],
  'composer-loader': ['区块', 'Composer Loader 输入框加载状态'],
  'auth-card': ['区块', 'Auth Card 登录卡片'],
  'data-grid': ['区块', 'Data Grid 数据网格'],
  'data-table': ['区块', 'Data Table 数据表格'],
  'notification-center': ['区块', 'Notification Center 通知中心'],
  'settings-modal': ['区块', 'Settings Modal 设置对话框'],
  sidebar: ['区块', 'Sidebar 侧边栏'],
  'stat-cards': ['区块', 'Stat Cards 指标卡片'],
  'theme-toggle': ['区块', 'Theme Toggle 主题切换'],
  // 以下为原创实现：行为与外观对标 BoardUI Pro 的同名条目，但未使用其源码（见 docs/PORTING.md §17）
  'agent-progress': ['区块', 'Agent Progress 智能体进度 · 原创实现'],
  'task-list': ['区块', 'Task List 任务日志 · 原创实现'],
  'web-search': ['区块', 'Web Search 检索轨迹 · 原创实现'],
  'agent-limits-card': ['区块', 'Agent Limits 用量限制卡 · 原创实现'],
  questionnaire: ['区块', 'Questionnaire 计划问题卡 · 原创实现'],
  composer: ['区块', 'Composer 胶囊编辑器 · 原创实现'],
  'composer-panel': ['区块', 'Composer Panel 两行编辑器 · 原创实现'],
  'composer-attachments': ['区块', 'Composer Attachments 附件磁贴 · 原创实现'],
  'agent-avatar': ['区块', 'Agent Avatar 纸片智能体头像 · 原创实现'],
  'agent-creator': ['区块', 'Agent Creator 智能体创建器 · 原创实现'],
  calendar: ['区块', 'Calendar 月视图日历 · 原创实现'],
  'line-chart-card': ['图表', 'Line Chart 折线图卡 · 原创实现'],
  'area-chart-card': ['图表', 'Area Chart 面积图卡 · 原创实现'],
  'combo-chart-card': ['图表', 'Combo Chart 柱线组合图卡 · 原创实现'],
  'earnings-chart-card': ['图表', 'Earnings Chart 收益柱状图卡 · 原创实现'],
  'steps-card': ['图表', 'Steps Chart 步数卡 · 原创实现'],
  'activity-rings-card': ['图表', 'Activity Rings 活动环卡 · 原创实现'],
  'radial-chart-card': ['图表', 'Radial Chart 径向图卡 · 原创实现'],
  'sleep-score-card': ['图表', 'Sleep Score 睡眠评分卡 · 原创实现'],
  'stage-bars-card': ['图表', 'Stage Bars 阶段条卡 · 原创实现'],
  'funnel-chart-card': ['图表', 'Funnel Chart 漏斗图卡 · 原创实现'],
  'bar-list-card': ['图表', 'Bar List 排名列表卡 · 原创实现'],
  'heatmap-chart-card': ['图表', 'Heatmap Chart 矩阵热图卡 · 原创实现'],
  'contributions-card': ['图表', 'Contributions 贡献热网格卡 · 原创实现'],
  'most-active-days-card': ['图表', 'Most Active Days 最活跃日卡 · 原创实现'],
  'radar-chart-card': ['图表', 'Radar Chart 雷达图卡 · 原创实现'],
  'scatter-chart-card': ['图表', 'Scatter Chart 散点图卡 · 原创实现'],
  'sankey-chart-card': ['图表', 'Sankey Chart 桑基图卡 · 原创实现'],
  'home-dashboard': ['模板', 'Home Dashboard 主页仪表盘 · 原创实现'],
  'finance-dashboard': ['模板', 'Finance Dashboard 财务仪表盘 · 原创实现'],
  'marketing-dashboard': ['模板', 'Marketing Dashboard 营销仪表盘 · 原创实现'],
  'hr-management': ['模板', 'HR Management 人力资源 · 原创实现'],
  'medical-profile': ['模板', 'Medical Profile 医疗档案 · 原创实现'],
  'project-board': ['模板', 'Project Board 项目看板 · 原创实现'],
  'ai-chat': ['模板', 'AI Chat 智能体聊天 · 原创实现'],
  'ai-image-generation': ['模板', 'AI Image Generation 图像生成 · 原创实现'],
  'multi-agent-chat': ['模板', 'Multi-agent Chat 多智能体聊天 · 原创实现'],
  'ai-profile': ['模板', 'AI Profile 智能体贡献档案 · 原创实现'],
  'orders-chart-card': ['图表', 'Orders Chart Card 订单图表卡'],
  'revenue-chart-card': ['图表', 'Revenue Chart Card 收入图表卡'],
  'chat-starter': ['模板', 'Chat Starter 聊天入门模板'],
  // Chat Starter 的其余四个页面与外壳（移植自 BoardUI 免费层）
  'starter-shell': ['模板', 'Starter Shell 起步外壳与通知铃铛'],
  'starter-dashboard': ['模板', 'Starter Dashboard 起步仪表盘页'],
  'starter-components': ['模板', 'Starter Components 起步组件目录页'],
  'starter-login': ['模板', 'Starter Login 起步登录页'],
  'starter-signup': ['模板', 'Starter Signup 起步注册页'],
};

export const groups: DemoGroup[] = ['基础样式', '基础组件', '区块', '图表', '模板'];

const modules = import.meta.glob<{ default: Component }>('./demos/*.vue');
// 同一批文件的源码（?raw）：代码视图按小节展示，"复制页面"复制整页
const sources = import.meta.glob<string>('./demos/*.vue', { query: '?raw', import: 'default' });

export const catalog: DemoEntry[] = Object.keys(modules)
  .map((path) => path.slice('./demos/'.length, -'.vue'.length))
  .filter((slug) => slug in META)
  .sort((a, b) => {
    const [groupA] = META[a]!;
    const [groupB] = META[b]!;
    return groups.indexOf(groupA) - groups.indexOf(groupB) || Object.keys(META).indexOf(a) - Object.keys(META).indexOf(b);
  })
  .map((slug) => {
    const [group, title] = META[slug]!;
    const load = modules[`./demos/${slug}.vue`]!;
    const source = sources[`./demos/${slug}.vue`]!;
    return { slug, title, group, upstream: `/components/${slug}`, load, source };
  });

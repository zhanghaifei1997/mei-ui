/**
 * Ported from BoardUI `components/application/docs/components-index.ts` (MIT), with the entries
 * MeiUI has beyond it (marked `mei` in a trailing comment). Plain data, so the starter's
 * catalogue can list everything without carrying any component source.
 *
 * `tier` is BoardUI's: `free` items were ported from its free tier, `pro` items are MeiUI's
 * own implementations that match the documented behaviour and the rendered look of BoardUI Pro.
 * Names and descriptions are the Chinese the catalogue shows; `href` stays the docs page's path.
 */
import type { IconComponent } from '@/icons';
import { RiFontSize, RiPaletteLine } from '@/icons/generated/index';

export type CatalogTier = 'free' | 'pro';

export interface CatalogEntry {
  name: string;
  /** The docs page's path on the site (`/components/<slug>`); where a card leads is the host's call. */
  href: string;
  description: string;
  tier: CatalogTier;
  status: 'shipped' | 'planned';
  isNew?: boolean;
  /** Optional leading icon - used by the Foundations entries. */
  icon?: IconComponent;
}

const foundations: CatalogEntry[] = [
  { name: '颜色', href: '/components/color', description: '完整的调色板与语义令牌。', tier: 'free', status: 'shipped', icon: RiPaletteLine },
  { name: '字体排版', href: '/components/typography', description: '字号、字重与文字样式。', tier: 'free', status: 'shipped', icon: RiFontSize },
];

const components: CatalogEntry[] = [
  { name: '手风琴', href: '/components/accordion', description: '原地展开的常见问题与设置。', tier: 'free', status: 'shipped', isNew: true },
  { name: '公告', href: '/components/announcement', description: '可关闭的产品动态横幅。', tier: 'free', status: 'shipped' },
  { name: '头像', href: '/components/avatar', description: '用户照片，没有照片时回退为姓名首字。', tier: 'free', status: 'shipped' },
  { name: '面包屑', href: '/components/breadcrumb', description: '层级过多时会自动折叠的路径导航。', tier: 'free', status: 'shipped' },
  { name: '按钮', href: '/components/button', description: '主要、次要与危险操作。', tier: 'free', status: 'shipped' },
  { name: '按钮组', href: '/components/button-group', description: '连成一排的可选按钮。', tier: 'free', status: 'shipped' },
  { name: '轮播', href: '/components/carousel', description: '带吸附、箭头和圆点的卡片轮播。', tier: 'free', status: 'shipped', isNew: true },
  { name: '复选框', href: '/components/checkbox', description: '带打勾动画，有卡片样式，两种尺寸。', tier: 'free', status: 'shipped' },
  { name: '标签', href: '/components/chip', description: '紧凑的可移除筛选标签。', tier: 'free', status: 'shipped' },
  { name: '关闭按钮', href: '/components/close-button', description: '把小小的 × 做到位。', tier: 'free', status: 'shipped' },
  { name: '命令面板', href: '/components/command-palette', description: '所有页面与操作，一个 ⌘K 唤出。', tier: 'free', status: 'shipped', isNew: true },
  { name: '令牌输入框', href: '/components/token-input', description: '@ 提及与 / 命令都会变成令牌。', tier: 'free', status: 'shipped', isNew: true },
  { name: '右键菜单', href: '/components/context-menu', description: '右键操作菜单，支持子菜单。', tier: 'free', status: 'shipped', isNew: true },
  { name: '颜色选择器', href: '/components/color-picker', description: '看图选色、填十六进制值，或从预设里挑。', tier: 'free', status: 'shipped', isNew: true },
  { name: '组合框', href: '/components/combobox', description: '输入即可筛选列表，然后选择。', tier: 'free', status: 'shipped', isNew: true },
  { name: '日期日历', href: '/components/date-calendar', description: '页面上的月历，可选日期或区间。', tier: 'free', status: 'shipped', isNew: true },
  { name: '日期选择器', href: '/components/date-picker', description: '弹出式日历，用于选择单个日期。', tier: 'free', status: 'shipped' },
  { name: '分隔线', href: '/components/divider', description: '分隔内容的单线、双线与实底样式。', tier: 'free', status: 'shipped', isNew: true },
  { name: '抽屉', href: '/components/drawer', description: '可从任意边缘滑出的侧边面板与底部面板。', tier: 'free', status: 'shipped', isNew: true },
  { name: '下拉菜单', href: '/components/dropdown', description: '可自由组合的菜单：团队、模型、操作。', tier: 'free', status: 'shipped' },
  { name: '文件上传', href: '/components/file-upload', description: '拖拽上传、校验，并跟踪上传进度。', tier: 'free', status: 'shipped' },
  { name: '图标按钮', href: '/components/icon-button', description: '只有图标的方形操作按钮。', tier: 'free', status: 'shipped' },
  { name: '输入框', href: '/components/input', description: '带附加内容与校验的文本输入框。', tier: 'free', status: 'shipped' },
  { name: '验证码输入', href: '/components/input-otp', description: '一次性验证码输入格，支持粘贴与自动填充。', tier: 'free', status: 'shipped' },
  { name: '链接按钮', href: '/components/link-button', description: '外观像链接的行内文字操作。', tier: 'free', status: 'shipped' },
  { name: '计量条', href: '/components/meter', description: '对照上限显示用量，越满颜色越重。', tier: 'free', status: 'shipped', isNew: true },
  { name: '模态框', href: '/components/modal', description: '压暗页面的对话框与警示对话框。', tier: 'free', status: 'shipped', isNew: true },
  { name: '通知卡片', href: '/components/notification', description: '带图标、头像和操作的状态消息。', tier: 'free', status: 'shipped' },
  { name: '数字输入框', href: '/components/number-field', description: '带步进按钮、单位与上下限的数字输入。', tier: 'free', status: 'shipped', isNew: true },
  { name: '分页', href: '/components/pagination', description: '带省略的页码导航。', tier: 'free', status: 'shipped' },
  { name: '弹出框', href: '/components/popover', description: '锚定在触发器旁的丰富内容，箭头可选。', tier: 'free', status: 'shipped', isNew: true },
  { name: '进度', href: '/components/progress', description: '进度条与进度环，可显示定值，也可循环扫动。', tier: 'free', status: 'shipped', isNew: true },
  { name: '单选框', href: '/components/radio', description: '渐变圆点，有卡片样式，两种尺寸。', tier: 'free', status: 'shipped' },
  { name: '分段控件', href: '/components/segmented-control', description: '滑块式胶囊选项切换。', tier: 'free', status: 'shipped' },
  { name: '搜索框', href: '/components/search-field', description: '输入即筛选，按 Esc 清空。', tier: 'free', status: 'shipped', isNew: true },
  { name: '选择框', href: '/components/select', description: '带搜索的单选列表。', tier: 'free', status: 'shipped' },
  { name: '骨架屏', href: '/components/skeleton', description: '渐变为真实内容的占位骨架。', tier: 'free', status: 'shipped', isNew: true },
  { name: '滑块', href: '/components/slider', description: '支持单值与区间选择。', tier: 'free', status: 'shipped', isNew: true },
  { name: '第三方登录按钮', href: '/components/social-button', description: '24 个平台的登录按钮，自带标志。', tier: 'free', status: 'shipped' },
  { name: '加载动画', href: '/components/spinner', description: '层叠环绕的流光，表示正在处理。', tier: 'free', status: 'shipped', isNew: true },
  { name: '开关', href: '/components/switch', description: '带回弹动画的开与关。', tier: 'free', status: 'shipped' },
  { name: '表格', href: '/components/table', description: '列可排序，表头吸顶。', tier: 'free', status: 'shipped' },
  { name: '选项卡', href: '/components/tabs', description: '下划线与胶囊两种标签列表。', tier: 'free', status: 'shipped' },
  { name: '标签组', href: '/components/tag-group', description: '可筛选、可选用、可移除的标签。', tier: 'free', status: 'shipped', isNew: true },
  { name: '多行文本框', href: '/components/textarea', description: '自动增高并显示字数的多行输入框。', tier: 'free', status: 'shipped', isNew: true },
  { name: '时间输入框', href: '/components/time-field', description: '逐段输入的时间。', tier: 'free', status: 'shipped', isNew: true },
  { name: '轻提示', href: '/components/toast', description: '在任意位置调用的轻提示，自动堆叠、按时消失。', tier: 'free', status: 'shipped', isNew: true },
  { name: '树形视图', href: '/components/tree-view', description: '嵌套的文件夹树，支持选择与键盘导航。', tier: 'free', status: 'shipped', isNew: true },
  { name: '提示框', href: '/components/tooltip', description: '悬停与聚焦时显示的定位提示。', tier: 'free', status: 'shipped' },
];

const blocks: CatalogEntry[] = [
  { name: '智能体思考状态', href: '/components/agent-thinking', description: '聊天输入区的智能体思考指示器。', tier: 'free', status: 'shipped', isNew: true },
  { name: '输入区加载动画', href: '/components/composer-loader', description: '输入区工作时环绕流动的光带。', tier: 'free', status: 'shipped', isNew: true },
  { name: '输入区面板', href: '/components/composer-panel', description: '两行式聊天输入区，带权限模式。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '输入区附件', href: '/components/composer-attachments', description: '文件卡片逐个落到输入框上方。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '登录注册卡', href: '/components/auth-card', description: '带第三方登录的登录与注册卡片。', tier: 'free', status: 'shipped', isNew: true },
  { name: '检索轨迹', href: '/components/web-search', description: '智能体的检索过程与打开过的来源。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '任务日志', href: '/components/task-list', description: '逐步展开的智能体流式任务日志。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '用量限制卡', href: '/components/agent-limits-card', description: '上下文窗口与套餐的用量限制。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '计划问题卡', href: '/components/questionnaire', description: '计划模式下逐个提出的问题。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '智能体创建器', href: '/components/agent-creator', description: '创建智能体的身份、动效头像与语音偏好。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '智能体进度', href: '/components/agent-progress', description: '多步 AI 任务的可折叠进度。', tier: 'pro', status: 'shipped' },
  { name: '月视图日历', href: '/components/calendar', description: '整月视图，带事件胶囊。', tier: 'pro', status: 'shipped' },
  { name: '数据网格', href: '/components/data-grid', description: '可编辑的表格，带选择、筛选与实时汇总。', tier: 'free', status: 'shipped', isNew: true },
  { name: '数据表格', href: '/components/data-table', description: '筛选、选择与分页都已接好。', tier: 'free', status: 'shipped' },
  { name: '通知中心', href: '/components/notification-center', description: '按组分类的活动收件箱，带标签页与操作。', tier: 'free', status: 'shipped' },
  { name: '设置对话框', href: '/components/settings-modal', description: '受控对话框里的多页设置。', tier: 'free', status: 'shipped' },
  { name: '侧边栏', href: '/components/sidebar', description: '浮动式应用导航，带团队菜单。', tier: 'free', status: 'shipped' },
  { name: '指标卡片', href: '/components/stat-cards', description: '指标卡片，带变化标签或底部色带。', tier: 'free', status: 'shipped', isNew: true },
  // mei
  { name: '智能体头像', href: '/components/agent-avatar', description: '眼睛会四处张望的纸片动效头像。', tier: 'pro', status: 'shipped' },
  // mei
  { name: '输入区', href: '/components/composer', description: '胶囊式提示词输入，带令牌、模型与思考强度。', tier: 'pro', status: 'shipped' },
];

const charts: CatalogEntry[] = [
  { name: '收入图表卡', href: '/components/revenue-chart-card', description: '今年与去年对比：今年画成面积图，去年画成虚线。', tier: 'free', status: 'shipped', isNew: true },
  // mei
  { name: '订单图表卡', href: '/components/orders-chart-card', description: '一整年的月度订单，今年与去年并列。', tier: 'free', status: 'shipped' },
  { name: '活动环卡', href: '/components/activity-rings-card', description: '同心的活动进度环，手表风格。', tier: 'pro', status: 'shipped' },
  { name: '面积图卡', href: '/components/area-chart-card', description: '堆叠、重叠或百分比面积图。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '排名列表卡', href: '/components/bar-list-card', description: '带占比条与标签页的排名明细行。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '柱线组合图卡', href: '/components/combo-chart-card', description: '柱与线各用一条坐标轴。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '贡献热网格卡', href: '/components/contributions-card', description: 'GitHub 风格的活动热力图。', tier: 'pro', status: 'shipped' },
  { name: '收益柱状图卡', href: '/components/earnings-chart-card', description: '带周期对比的柱状图。', tier: 'pro', status: 'shipped' },
  { name: '漏斗图卡', href: '/components/funnel-chart-card', description: '逐级收窄的阶段漏斗，带转化率胶囊。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '矩阵热图卡', href: '/components/heatmap-chart-card', description: '色阶跟随主题的矩阵热图。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '最活跃日卡', href: '/components/most-active-days-card', description: '与活动环联动的星期柱状图。', tier: 'pro', status: 'shipped' },
  { name: '雷达图卡', href: '/components/radar-chart-card', description: '填充、虚线、连线和评分雷达图。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '径向图卡', href: '/components/radial-chart-card', description: '圆环、量表与堆叠的半圆量表。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '折线图卡', href: '/components/line-chart-card', description: '曲线或折线，下方衬一层柔和的面积。', tier: 'pro', status: 'shipped' },
  { name: '桑基图卡', href: '/components/sankey-chart-card', description: '带着色连线与占比的流向图。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '散点图卡', href: '/components/scatter-chart-card', description: '表示相关性的散点，按大小时即气泡图。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '睡眠评分卡', href: '/components/sleep-score-card', description: '径向量表，带评分明细。', tier: 'pro', status: 'shipped' },
  { name: '阶段条卡', href: '/components/stage-bars-card', description: '用圆角横向胶囊表示的漏斗阶段。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '步数卡', href: '/components/steps-card', description: '每日步数，带目标标记。', tier: 'pro', status: 'shipped' },
];

const templates: CatalogEntry[] = [
  { name: '聊天入门模板', href: '/components/chat-starter', description: '免费、可部署的聊天应用，用你自己的模型密钥。', tier: 'free', status: 'shipped', isNew: true },
  { name: '多智能体聊天', href: '/components/multi-agent-chat', description: '动效智能体、单聊与群聊，以及实时头像编辑器。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '智能体聊天', href: '/components/ai-chat', description: '完整的聊天应用，带代码面板与输入区。', tier: 'pro', status: 'shipped' },
  { name: '图像生成', href: '/components/ai-image-generation', description: '提示词对话流，带生成画框与图库面板。', tier: 'pro', status: 'shipped' },
  { name: '智能体贡献档案', href: '/components/ai-profile', description: '贡献档案页，带热力图与图表。', tier: 'pro', status: 'shipped' },
  { name: '财务仪表盘', href: '/components/finance-dashboard', description: '现金流桑基图、支出环与交易表。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '主页仪表盘', href: '/components/home-dashboard', description: '核心指标、收入趋势与客户表。', tier: 'pro', status: 'shipped' },
  { name: '营销仪表盘', href: '/components/marketing-dashboard', description: '获客漏斗、支出图表与活动表。', tier: 'pro', status: 'shipped', isNew: true },
  { name: '医疗档案', href: '/components/medical-profile', description: '患者概览与健康图表。', tier: 'pro', status: 'shipped' },
  { name: '项目看板', href: '/components/project-board', description: '看板工作区，带工单面板、评论与令牌用量图表。', tier: 'pro', status: 'shipped', isNew: true },
  // mei
  { name: '人力资源', href: '/components/hr-management', description: '入职、人数与人员表。', tier: 'pro', status: 'shipped' },
];

export interface CatalogSection {
  title: string;
  blurb: string;
  entries: CatalogEntry[];
  /** A template card stands for a whole screen: `wide` halves the column count in a grid that shows previews. */
  wide?: boolean;
}

/**
 * `wide` halves the column count: a template card shows a whole app screen,
 * which is unreadable at a third of the width.
 */
export const CATALOG_SECTIONS: CatalogSection[] = [
  { title: '设计基础', blurb: '其余一切都建在这些令牌之上。', entries: foundations },
  { title: '基础组件', blurb: '日常常用的基础构件。', entries: components },
  { title: '区块', blurb: '更大的组合件，拿来即用。', entries: blocks },
  { title: '图表', blurb: '给仪表盘用的数据卡片。', entries: charts },
  { title: '模板', blurb: '已接好线的完整页面。', entries: templates, wide: true },
];

/** The catalogue's 移植 / 原创 pills: everything, or one tier. */
export type CatalogFilter = 'all' | CatalogTier;

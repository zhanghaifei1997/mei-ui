<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  MeiAgentChat,
  MeiAgentComposer,
  MeiAgentMessage,
  MeiAgentProgress,
  MeiAgentAvatar,
  MeiAiGenerationFrame,
  MeiAiWorkspace,
  MeiButton,
  MeiCheckbox,
  MeiCommandPalette,
  MeiCommandPaletteItem,
  MeiCommandPaletteSection,
  MeiComposerPanel,
  MeiDashboardSidebar,
  MeiDataGrid,
  MeiDropdown,
  MeiDropdownItem,
  MeiDropdownPopover,
  MeiDropdownTrigger,
  MeiDrawer,
  MeiDrawerBody,
  MeiDrawerHeader,
  MeiImportantAlertsCard,
  MeiInput,
  MeiLineChartCard,
  MeiModal,
  MeiModalBody,
  MeiModalFooter,
  MeiModalHeader,
  MeiModalTrigger,
  MeiModelPicker,
  MeiPatientInfoCard,
  MeiRecordsTable,
  MeiStarterAppShell,
  MeiStatCards,
  MeiSwitch,
  MeiTemplateKanban,
  MeiThemeToggle,
  MeiTooltip,
  MeiTooltipTrigger,
  MeiUIRoot,
  FOLD_CONFIG,
  RiCoinsFill,
  agentMessageText,
  useFormat,
  type AgentChatBackend,
  type AgentMessagePart,
  type AgentStreamChunk,
  type DashboardNavItem,
  type DataGridColumn,
  type KanbanColumn,
  type RecordsTableColumn,
  type RecordsTableFilter,
  type Stat,
} from '@mei/ui';

/* ---------- 泛型表格：行类型由 data 推断，columns / getRowId / 事件载荷都跟着有类型 ---------- */
type Account = { id: string; account: string; stage: string; seats: number };
const accounts = ref<Account[]>([
  { id: 'a1', account: '恒远科技', stage: '已赢单', seats: 120 },
  { id: 'a2', account: '星河制造', stage: '谈判中', seats: 45 },
]);
const columns: DataGridColumn<Account>[] = [
  { key: 'account', header: '客户', editable: true },
  { key: 'stage', header: '阶段', type: 'select', options: ['已赢单', '谈判中', '线索'], editable: true },
  { key: 'seats', header: '席位', type: 'number', summary: 'sum' },
];
const accountRowId = (row: Account) => row.id;
const lastEdited = ref('');
// 参数类型就是 Account[]：如果库的泛型推断在库外失效，这里会退化成 object[]，赋值即报错
const onAccountsChange = (next: Account[]) => {
  accounts.value = next;
  lastEdited.value = next.map((row) => row.account).join('、');
};

const email = ref('');
const muted = ref(false);
const agreed = ref(false);
const picked = ref('');
const stats: Stat[] = [{ icon: RiCoinsFill, label: '收入', value: '¥12,300', delta: '8%', deltaColor: 'lime' }];

/* ---------- 对标 Pro 的原创件：类型同样从 @mei/ui 来，数据归宿主 ---------- */
type Customer = { id: string; name: string; plan: string; spent: number };
const customers = ref<Customer[]>([
  { id: 'c1', name: '远航物流', plan: '规模版', spent: 48900 },
  { id: 'c2', name: '风筝工作室', plan: '起步版', spent: 290 },
  { id: 'c3', name: '海角仓储', plan: '成长版', spent: 10480 },
]);
const customerColumns: RecordsTableColumn<Customer>[] = [
  { key: 'name', header: '客户', width: 'w-[200px]' },
  { key: 'plan', header: '套餐' },
  { key: 'spent', header: '消费金额', align: 'end', value: (row) => `¥${row.spent}` },
];
const customerFilters: RecordsTableFilter<Customer>[] = [
  {
    key: 'spent',
    label: '全部价位',
    options: [
      { value: 'low', label: '¥1,000 以下', match: (row) => row.spent < 1000 },
      { value: 'high', label: '¥1,000 以上', match: (row) => row.spent >= 1000 },
    ],
  },
];
const pickedCustomers = ref<string[]>([]);
const lastCustomer = ref('');
const chartRange = ref('month');
const chartMoney = (value: number) => `¥${value.toLocaleString('zh-CN')}`;
const board = ref<KanbanColumn[]>([
  { id: 'todo', label: '待办', cards: [{ id: 't1', title: '撰写发布公告' }, { id: 't2', title: '评审合并请求' }] },
  { id: 'done', label: '已完成', cards: [{ id: 't3', title: '发布令牌功能' }] },
]);
const composerSent = ref('');
const composerDraft = ref();
const progressDone = ref(false);

/* ---------- 移植的起步外壳、医疗卡，以及表单字段的 name ---------- */
const formEmail = ref('');
const formResult = ref('（未提交）');
const onNamedSubmit = (event: Event) => {
  event.preventDefault();
  formResult.value = JSON.stringify(Object.fromEntries(new FormData(event.target as HTMLFormElement)));
};

/* ---------- 接入场景：主题、传送、层级、字体、受控开关 ---------- */
const windowShown = ref(false);
const windowDrawerOpen = ref(false);
const managedTheme = ref<'light' | 'dark'>('light');
const managedEvents = ref<string[]>([]);
const paletteOpen = ref(false);
const forcedDarkOpen = ref(false);

const themeVars = { '--mei-color-accent-500': '#3F54E2', '--mei-z-index-base': '2000' };
const accentOnly = { '--mei-color-accent-500': '#3F54E2' };

/* ---------- 接入场景：聊天 ---------- */
const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, ms);
    const abort = () => {
      clearTimeout(timer);
      reject(new DOMException('已停止', 'AbortError'));
    };
    signal.addEventListener('abort', abort, { once: true });
  });

/** 一个慢一些的自定义后端：思考 → 工具调用 → 逐字正文。慢到足够在半路点"停止"。 */
const SLOW_REPLY = '这是自定义后端流式返回的回答，每一个分片都会实时出现在界面上。';
const slowBackend: AgentChatBackend = {
  async *send(messages, { signal }) {
    const question = agentMessageText(messages[messages.length - 1]!);
    const steps: Array<[number, AgentStreamChunk]> = [
      [150, { type: 'reasoning-delta', delta: '先理解问题：' }],
      [250, { type: 'reasoning-delta', delta: `用户问的是「${question}」。` }],
      [100, { type: 'reasoning-end' }],
      [100, { type: 'tool-call', id: 'call-1', toolName: '检索资料', input: { 关键词: question } }],
      [900, { type: 'tool-result', id: 'call-1', output: { 命中: 3 } }],
      ...[...SLOW_REPLY].map((char): [number, AgentStreamChunk] => [120, { type: 'text-delta', delta: char }]),
      [0, { type: 'finish' }],
    ];
    for (const [ms, chunk] of steps) {
      await sleep(ms, signal);
      yield chunk;
    }
  },
};

const RICH_PARTS: AgentMessagePart[] = [
  { type: 'reasoning', text: '用户要一句话介绍 MeiUI。我按"是什么、由什么组成、怎么接入"来组织。', state: 'done' },
  { type: 'tool', toolCallId: 'call-9', toolName: '查询文档', input: { 主题: '介绍' }, output: { 页数: 1 }, state: 'complete' },
  { type: 'text', text: 'MeiUI 是一个**中文专用**的 Vue 3 组件库，样式在构建期编译，使用方不需要安装 Tailwind。\n接入时只需要一个 `MeiUIRoot`。' },
];
const renderInline = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.+?)`/g, '<code>$1</code>');

/** 慢一些的假上传：进度分八步走，探针能在半路看到进度环。 */
const slowUpload = async (file: File, { onProgress }: { onProgress: (fraction: number) => void }) => {
  for (let step = 1; step <= 8; step++) {
    await new Promise((done) => setTimeout(done, 160));
    onProgress(step / 8);
  }
  return { url: URL.createObjectURL(file), mediaType: file.type || 'application/octet-stream', name: file.name };
};
const attachmentDraft = ref('');
const attachmentPayload = ref('');
const attachmentBusy = ref(false);
const bareDraft = ref('');

const format = useFormat();
const formatting = computed(() => ({
  currency: format.currency(1234.5),
  number: format.number(1234567.891),
  percent: format.percent(8.6),
  date: format.date(new Date(2026, 10, 29)),
  month: format.month(11),
  relative: format.relativeTime(Date.now() - 3 * 60 * 1000),
  bytes: format.bytes(12345),
}));

const hostButtonNote = ref('');

/* ---------- F3 / F4 / F5 / D4：裁剪、事件、真实进度、容器查询 ---------- */
const trimDraft = ref();
const trimModel = ref('openai/gpt-5-mini');
const trimEvents = ref<string[]>([]);
const frameEvents = ref<string[]>([]);
const frameProgress = ref(0.62);
const FRAME_PICTURE = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const TRIM_NAV: DashboardNavItem[] = [{ key: 'chat', label: 'AI 助手', icon: RiCoinsFill }];
</script>

<template>
  <div>
    <!-- 岛外：宿主自己的样式 -->
    <header class="host-bar" id="host-bar">
      <h1>宿主页面（岛外）</h1>
      <button id="host-button" @click="hostButtonNote = `宿主按钮点于 ${new Date().toLocaleTimeString('zh-CN')}`">宿主按钮</button>
      <button id="toggle-window" @click="windowShown = !windowShown">{{ windowShown ? '收起浮窗' : '展开浮窗' }}</button>
      <input value="宿主输入框" />
      <span id="host-note">{{ hostButtonNote }}</span>
      <!-- C5：Mei 组件用在 MeiUIRoot 外面——生产构建不警告，但整套样式都挂在 .mei-ui 上，所以它没有样式 -->
      <MeiButton id="outside-button">岛外的 Mei 按钮</MeiButton>
    </header>

    <!-- ============ 一、基础接入：默认的岛（不传 theme，跟随页面） ============ -->
    <MeiUIRoot id="iso" class="host-panel">
      <div class="island-bar">
        <h2 class="text-title-2-medium text-text-primary">MeiUI 岛内</h2>
        <MeiThemeToggle id="unmanaged-toggle" />
      </div>

      <p id="formatting" class="island-note px-4 text-body-regular text-text-secondary">
        格式化：{{ formatting.currency }} · {{ formatting.number }} · {{ formatting.percent }} · {{ formatting.date }} · {{ formatting.month }} · {{ formatting.relative }} · {{ formatting.bytes }}
      </p>

      <div class="island-row">
        <MeiButton id="iso-primary">主要操作</MeiButton>
        <MeiButton variant="secondary">次要操作</MeiButton>
        <MeiButton variant="ghost">幽灵按钮</MeiButton>
        <MeiButton disabled>已禁用</MeiButton>
        <MeiSwitch v-model="muted" aria-label="静音" />
        <MeiCheckbox v-model="agreed">同意条款</MeiCheckbox>
        <MeiInput v-model="email" placeholder="you@company.com" aria-label="邮箱" />
        <MeiTooltipTrigger id="iso-tooltip-trigger">
          <MeiButton variant="secondary">悬停看我</MeiButton>
          <MeiTooltip>来自构建产物的提示</MeiTooltip>
        </MeiTooltipTrigger>
        <MeiDropdown id="iso-dropdown">
          <MeiDropdownTrigger class="island-trigger">操作</MeiDropdownTrigger>
          <MeiDropdownPopover aria-label="操作菜单" placement="bottom start">
            <MeiDropdownItem id="iso-item-rename">重命名</MeiDropdownItem>
            <MeiDropdownItem>删除</MeiDropdownItem>
          </MeiDropdownPopover>
        </MeiDropdown>
        <MeiModalTrigger id="iso-modal-trigger">
          <MeiButton>打开对话框</MeiButton>
          <MeiModal aria-label="示例对话框">
            <template #default="{ close }">
              <MeiModalHeader title="来自安装包的对话框" description="传送到 body 之后，仍然带着 MeiUI 的岛。" />
              <MeiModalBody>
                <p class="text-body-regular text-text-secondary">{{ email || '（邮箱为空）' }} · 静音={{ muted ? '是' : '否' }} · 同意={{ agreed ? '是' : '否' }}</p>
                <!-- 对话框里的下拉：面板传送到 body、在对话框的 DOM 之外，最容易被模态的焦点圈定和 pointer-events 挡住 -->
                <p class="island-note text-body-regular text-text-secondary">对话框里的选择：{{ picked || '（还没选）' }}</p>
                <MeiDropdown id="iso-modal-dropdown">
                  <MeiDropdownTrigger class="island-trigger">选一项</MeiDropdownTrigger>
                  <MeiDropdownPopover aria-label="对话框里的操作菜单" placement="bottom start">
                    <MeiDropdownItem @select="picked = '重命名'">重命名</MeiDropdownItem>
                    <MeiDropdownItem @select="picked = '删除'">删除</MeiDropdownItem>
                  </MeiDropdownPopover>
                </MeiDropdown>
              </MeiModalBody>
              <MeiModalFooter>
                <MeiButton variant="secondary" @click="close">取消</MeiButton>
                <MeiButton id="iso-modal-ok" @click="close">确定</MeiButton>
              </MeiModalFooter>
            </template>
          </MeiModal>
        </MeiModalTrigger>
        <MeiButton variant="secondary" @click="paletteOpen = true">打开命令面板</MeiButton>
        <MeiCommandPalette v-model:open="paletteOpen" aria-label="示例命令面板">
          <MeiCommandPaletteSection title="导航">
            <MeiCommandPaletteItem id="home">首页</MeiCommandPaletteItem>
            <MeiCommandPaletteItem id="settings">设置</MeiCommandPaletteItem>
          </MeiCommandPaletteSection>
        </MeiCommandPalette>
      </div>

      <div class="island-stack">
        <MeiStatCards :stats="stats" />
        <MeiDataGrid aria-label="客户账户" :data="accounts" :columns="columns" :get-row-id="accountRowId" :height="200" @data-change="onAccountsChange" />
        <p id="grid-note" class="island-note text-body-regular text-text-secondary">状态：静音={{ muted ? '是' : '否' }} · 同意={{ agreed ? '是' : '否' }} · 最近一次编辑={{ lastEdited || '（无）' }}</p>
        <div class="island-chat">
          <MeiAgentChat id="iso-chat" mode="demo" contained :persist="false" />
        </div>
      </div>

      <!-- 对标 Pro 的原创件：图表卡、记录表、看板、编辑器、头像、进度，同样只从 @mei/ui 导入 -->
      <section id="original" class="island-stack" aria-label="原创件">
        <MeiLineChartCard id="revenue-card" title="收入趋势" v-model:range="chartRange" :format="chartMoney" />
        <MeiRecordsTable
          id="records"
          aria-label="客户"
          :rows="customers"
          :columns="customerColumns"
          :filters="customerFilters"
          :get-row-id="(row: Customer) => row.id"
          item-label="客户"
          :search-keys="['name']"
          selectable
          @update:selected="pickedCustomers = $event"
          @row-click="(row: Customer) => (lastCustomer = row.name)"
        >
          <template #actions="{ row }">
            <MeiButton size="xs" variant="secondary" @click="lastCustomer = row.name">编辑</MeiButton>
          </template>
        </MeiRecordsTable>
        <MeiTemplateKanban id="kanban" v-model:columns="board" aria-label="看板" />
        <MeiComposerPanel id="composer-panel" v-model:value="composerDraft" hide-status @submit="composerSent = $event.text" />
        <div class="island-row">
          <MeiAgentAvatar face="happy" color="teal" :size="48" label="小梅" />
          <MeiAgentProgress :steps="['阅读需求', '列出文件', '编写组件']" @finished="progressDone = true" />
        </div>
        <p id="original-note" class="island-original-note text-body-regular text-text-secondary">
          原创件：选中 {{ pickedCustomers.length }} 行 · 最近一行={{ lastCustomer || '（无）' }} · 编辑器={{ composerSent || '（无）' }} · 进度{{ progressDone ? '完成' : '进行中' }} · 看板 {{ board.map((column) => column.cards.length).join('/') }}
        </p>
      </section>

      <!-- 移植件：起步模板的外壳、医疗档案的两块卡；外加表单字段的 name 与两处 Pro 用法 -->
      <section id="ported" class="island-stack" aria-label="移植件">
        <form class="island-row" aria-label="具名表单" @submit="onNamedSubmit">
          <MeiInput v-model="formEmail" name="email" type="email" aria-label="表单邮箱" placeholder="name@company.com" />
          <MeiButton type="submit">提交具名表单</MeiButton>
        </form>
        <p id="named-note" class="island-named-note text-body-regular text-text-secondary">表单数据：{{ formResult }}</p>
        <div class="island-row">
          <MeiModelPicker id="model-picker" />
          <MeiAgentAvatar :config="{ ...FOLD_CONFIG, foldShape: 'slender', foldDepth: 15, lookAt: 'center' }" :size="48" label="折纸" />
        </div>
        <div class="island-row items-start">
          <MeiPatientInfoCard id="patient-card" />
          <MeiImportantAlertsCard id="alerts-card" />
        </div>
        <MeiStarterAppShell id="starter-shell" contained selected="dashboard" title="仪表盘" heading="验证外壳" class="island-shell">
          <p class="text-body-regular text-text-secondary">起步外壳的内容区。</p>
        </MeiStarterAppShell>
      </section>
    </MeiUIRoot>

    <!-- ============ 二、接入场景 ============ -->

    <!-- C1/C3/C4：暗色宿主里的浅色岛，带主题类、主题变量，继承宿主字体 -->
    <MeiUIRoot id="forced-light" theme="light" theme-class="mei-theme-x" :theme-vars="accentOnly" font="inherit" class="host-panel host-font">
      <div class="island-bar"><h2 class="text-title-2-medium text-text-primary">强制浅色的岛</h2></div>
      <div class="island-row">
        <MeiButton id="forced-light-primary">主要操作</MeiButton>
        <span id="forced-light-text" class="text-body-regular text-text-primary">一段文字</span>
        <MeiTooltipTrigger id="forced-light-tooltip">
          <MeiButton variant="secondary">浅色岛里的提示</MeiButton>
          <MeiTooltip>浅色岛传送出去的提示</MeiTooltip>
        </MeiTooltipTrigger>
        <MeiDropdown id="forced-light-dropdown">
          <MeiDropdownTrigger class="island-trigger">浅色岛的操作</MeiDropdownTrigger>
          <MeiDropdownPopover aria-label="浅色岛的操作菜单" placement="bottom start">
            <MeiDropdownItem id="forced-light-item-a">甲</MeiDropdownItem>
            <MeiDropdownItem>乙</MeiDropdownItem>
          </MeiDropdownPopover>
        </MeiDropdown>
        <MeiModalTrigger id="forced-light-modal">
          <MeiButton>浅色岛的对话框</MeiButton>
          <MeiModal aria-label="浅色岛对话框">
            <template #default="{ close }">
              <MeiModalHeader title="浅色岛的对话框" />
              <MeiModalBody><p class="text-body-regular text-text-secondary">暗色宿主里也应该保持浅色。</p></MeiModalBody>
              <MeiModalFooter>
                <MeiButton variant="secondary" @click="close" id="forced-light-close">关闭</MeiButton>
                <MeiButton id="forced-light-modal-primary">确认</MeiButton>
              </MeiModalFooter>
            </template>
          </MeiModal>
        </MeiModalTrigger>
      </div>
    </MeiUIRoot>

    <!-- C1：浅色宿主里的暗色岛 -->
    <MeiUIRoot id="forced-dark" theme="dark" class="host-panel">
      <div class="island-bar"><h2 class="text-title-2-medium text-text-primary">强制深色的岛</h2></div>
      <div class="island-row">
        <span id="forced-dark-text" class="text-body-regular text-text-primary">一段文字</span>
        <MeiDropdown id="forced-dark-dropdown">
          <MeiDropdownTrigger class="island-trigger">深色岛的操作</MeiDropdownTrigger>
          <MeiDropdownPopover aria-label="深色岛的操作菜单" placement="bottom start">
            <MeiDropdownItem>甲</MeiDropdownItem>
          </MeiDropdownPopover>
        </MeiDropdown>
      </div>
    </MeiUIRoot>

    <!-- C2：受控的主题开关 -->
    <MeiUIRoot id="managed" class="host-panel">
      <div class="island-bar">
        <h2 class="text-title-2-medium text-text-primary">受控的主题开关</h2>
        <MeiThemeToggle id="managed-toggle" v-model="managedTheme" @change="managedEvents.push($event)" />
      </div>
      <p id="managed-note" class="island-note px-4 text-body-regular text-text-secondary">宿主的状态：{{ managedTheme === 'dark' ? '深色' : '浅色' }} · 收到 {{ managedEvents.length }} 次点击</p>
    </MeiUIRoot>

    <!-- D2：指定传送容器 -->
    <MeiUIRoot id="target-root" portal="#win" class="host-panel">
      <h2 class="text-title-2-medium text-text-primary">传送进宿主的容器</h2>
      <div id="win" class="island-row" style="position: relative; height: 260px; overflow: hidden; border: 1px dashed #fb923c">
        <MeiDropdown id="target-dropdown">
          <MeiDropdownTrigger class="island-trigger">容器里的下拉</MeiDropdownTrigger>
          <MeiDropdownPopover aria-label="容器里的菜单" placement="bottom start">
            <MeiDropdownItem id="target-item">容器里的菜单项</MeiDropdownItem>
          </MeiDropdownPopover>
        </MeiDropdown>
        <MeiModalTrigger id="target-modal">
          <MeiButton>容器里的对话框</MeiButton>
          <!-- isDismissable=false：点岛外的宿主按钮时对话框保持打开，证明宿主可点且不是被"点外面关掉" -->
          <MeiModal id="target-dialog" :modal="false" :is-dismissable="false" aria-label="容器里的对话框">
            <template #default="{ close }">
              <MeiModalHeader title="容器里的对话框" description="遮罩只盖住容器，页面其余部分照常可用。" />
              <MeiModalFooter><MeiButton variant="secondary" @click="close">关闭</MeiButton></MeiModalFooter>
            </template>
          </MeiModal>
        </MeiModalTrigger>
      </div>
    </MeiUIRoot>

    <!-- D2：就地渲染 -->
    <MeiUIRoot id="inplace-root" :portal="false" class="host-panel" style="position: relative; height: 320px; overflow: hidden">
      <h2 class="text-title-2-medium text-text-primary">就地渲染</h2>
      <div class="island-row">
        <MeiDropdown id="inplace-dropdown">
          <MeiDropdownTrigger class="island-trigger">就地渲染的下拉</MeiDropdownTrigger>
          <MeiDropdownPopover aria-label="就地渲染的菜单" placement="bottom start">
            <MeiDropdownItem id="inplace-item">就地渲染的菜单项</MeiDropdownItem>
          </MeiDropdownPopover>
        </MeiDropdown>
        <MeiModalTrigger id="inplace-modal">
          <MeiButton>就地渲染的对话框</MeiButton>
          <MeiModal id="inplace-dialog" :modal="false" aria-label="就地渲染的对话框">
            <template #default="{ close }">
              <MeiModalHeader title="就地渲染的对话框" />
              <MeiModalFooter><MeiButton variant="secondary" @click="close">关闭</MeiButton></MeiModalFooter>
            </template>
          </MeiModal>
        </MeiModalTrigger>
      </div>
    </MeiUIRoot>

    <!-- D1/D3/P3：运营后台的 AI 助手浮窗——固定定位、层级 1400、裁切溢出、容器查询容器、纯浅色 -->
    <div id="host-window" v-show="windowShown" class="host-window" role="dialog" aria-label="AI 助手">
      <div class="host-window-bar">
        <span>AI 助手</span>
        <button id="window-host-button" class="host-chip" type="button">浮窗自己的按钮</button>
      </div>
      <MeiUIRoot id="window-root" theme="light" :portal="false" :theme-vars="themeVars" style="height: calc(100% - 37px)">
        <div class="island-row">
          <MeiButton id="window-primary">浮窗里的主按钮</MeiButton>
          <MeiTooltipTrigger id="window-tooltip">
            <MeiButton variant="secondary">浮窗里的提示</MeiButton>
            <MeiTooltip>浮窗里的提示内容</MeiTooltip>
          </MeiTooltipTrigger>
          <MeiDropdown id="window-dropdown">
            <MeiDropdownTrigger class="island-trigger">浮窗里的下拉</MeiDropdownTrigger>
            <MeiDropdownPopover id="window-menu" aria-label="浮窗里的菜单" placement="bottom start">
              <MeiDropdownItem id="window-item-a">浮窗菜单项甲</MeiDropdownItem>
              <MeiDropdownItem>浮窗菜单项乙</MeiDropdownItem>
            </MeiDropdownPopover>
          </MeiDropdown>
          <MeiModalTrigger id="window-modal">
            <MeiButton>浮窗里的对话框</MeiButton>
            <MeiModal id="window-dialog" :modal="false" aria-label="浮窗里的对话框">
              <template #default="{ close }">
              <MeiModalHeader title="浮窗里的对话框" description="打开期间，页面和浮窗的其余部分照常可用。" />
              <MeiModalBody>
                <MeiDropdown id="window-dialog-dropdown">
                  <MeiDropdownTrigger class="island-trigger">对话框里的下拉</MeiDropdownTrigger>
                  <MeiDropdownPopover aria-label="浮窗对话框里的菜单" placement="bottom start">
                    <MeiDropdownItem id="window-dialog-item">对话框里的菜单项</MeiDropdownItem>
                  </MeiDropdownPopover>
                </MeiDropdown>
              </MeiModalBody>
              <MeiModalFooter><MeiButton variant="secondary" @click="close">关闭</MeiButton></MeiModalFooter>
              </template>
            </MeiModal>
          </MeiModalTrigger>
          <!-- D3：非模态抽屉，从浮窗的右边滑出来、只盖住浮窗 -->
          <MeiButton id="window-drawer-open" variant="secondary" @click="windowDrawerOpen = true">浮窗里的抽屉</MeiButton>
          <MeiDrawer id="window-drawer" v-model:open="windowDrawerOpen" placement="end" :modal="false" aria-label="浮窗里的抽屉">
            <MeiDrawerHeader title="浮窗里的抽屉" description="从浮窗的右边滑出来，只盖住浮窗。" />
            <MeiDrawerBody>
              <p class="text-body-regular text-text-secondary">抽屉里的内容。</p>
            </MeiDrawerBody>
          </MeiDrawer>
        </div>
      </MeiUIRoot>
    </div>

    <!-- D4：按容器宽度响应 -->
    <section aria-label="容器宽度" style="padding: 24px">
      <h2 class="text-title-2-medium">按容器宽度响应的聊天</h2>
      <div id="host-resizable" class="host-resizable">
        <MeiUIRoot class="h-full">
          <MeiAgentChat id="container-chat" mode="demo" :persist="false" :probe="false" class="h-full min-h-0" />
        </MeiUIRoot>
      </div>
    </section>

    <!-- F1/F2/F3：自定义流式后端、消息分片、附件 -->
    <MeiUIRoot id="chat-root" class="host-panel">
      <h2 class="text-title-2-medium text-text-primary">自定义流式后端</h2>
      <div class="island-chat">
        <MeiAgentChat id="custom-chat" :backend="slowBackend" :persist="false" :show-sidebar="false" :show-history="false" :show-suggestions="false" :show-export="false" class="h-full" />
      </div>

      <h2 class="mt-6 text-title-2-medium text-text-primary">消息的分片</h2>
      <div id="parts" class="flex flex-col gap-5 rounded-3xl bg-background-secondary-default p-4">
        <MeiAgentMessage id="rich-message" role="assistant" :parts="RICH_PARTS" :tool-labels="{ 查询文档: '查阅文档' }">
          <template #markdown="{ text }">
            <div id="rich-markdown" class="flex flex-col gap-2 text-body-regular text-text-primary" v-html="text.split('\n').map((line) => `<p>${renderInline(line)}</p>`).join('')" />
          </template>
        </MeiAgentMessage>
        <MeiAgentMessage id="legacy-message" role="assistant" text="只传 text 的旧用法。" />
      </div>

      <h2 class="mt-6 text-title-2-medium text-text-primary">输入区的附件</h2>
      <div id="attachments" class="island-stack">
        <MeiAgentComposer
          id="attachment-composer"
          v-model="attachmentDraft"
          :busy="attachmentBusy"
          :message-count="0"
          :upload="{ upload: slowUpload, accept: 'image/*' }"
          :show-status="false"
          @submit="attachmentPayload = `text=${JSON.stringify($event.text)} files=${$event.files.length}`"
        />
        <p id="attachment-note" class="island-note text-body-regular text-text-secondary">提交载荷：{{ attachmentPayload || '（还没提交）' }}</p>
        <MeiAgentComposer id="bare-composer" v-model="bareDraft" :busy="false" :message-count="0" :show-status="false" placeholder="极简输入区" />
      </div>

      <h2 class="mt-6 text-title-2-medium text-text-primary">输入区与侧栏的可裁剪项</h2>
      <div class="island-row">
        <div style="width: 360px"><MeiComposerPanel id="trim-panel" v-model:value="trimDraft" :show-permission="false" :show-mic="false" aria-label="提示词" /></div>
        <MeiModelPicker id="trim-model" v-model="trimModel" :show-effort="false" />
      </div>
      <div class="island-row items-start">
        <MeiDashboardSidebar id="trim-nav" :items="TRIM_NAV" selected="chat" :show-search="false" :show-support="false" :show-settings="false" :show-team="false" :show-theme-toggle="false" :show-user-menu="false" />
        <MeiDashboardSidebar id="full-nav" :items="TRIM_NAV" selected="chat" @support="trimEvents.push('support')" @settings="trimEvents.push('settings')" />
      </div>
      <p id="trim-note" class="island-note text-body-regular text-text-secondary">侧栏事件：{{ trimEvents.join('、') || '（无）' }}</p>

      <h2 class="mt-6 text-title-2-medium text-text-primary">图像生成：宿主驱动的进度与内置下载</h2>
      <div class="island-row items-start">
        <div style="width: 360px">
          <MeiAiGenerationFrame id="progress-frame" prompt="丝网印刷网点风格的绿猴" :progress="frameProgress" stage-label="正在细化光影" @ready="frameEvents.push('ready')" />
          <button id="frame-advance" type="button" class="host-chip" @click="frameProgress = 1">推进到 100%</button>
        </div>
        <div style="width: 360px">
          <MeiAiGenerationFrame id="done-frame" prompt="戴王冠的云" :src="FRAME_PICTURE" alt="王冠云.png" :playing="false" @download="frameEvents.push('download')" />
        </div>
      </div>
      <p id="frame-note" class="island-note text-body-regular text-text-secondary">生成帧事件：{{ frameEvents.join('、') || '（无）' }}</p>

      <h2 class="mt-6 text-title-2-medium text-text-primary">按容器宽度响应的工作区外壳</h2>
      <div id="trim-host" class="host-resizable" style="width: 900px; height: 360px">
        <MeiAiWorkspace id="trim-workspace" contained title="容器里的工作区" :tabs="[{ id: 'changes', label: '更改' }]" :show-panel="false">
          <template #sidebar="{ mobile }"><p class="text-body-regular text-text-primary">导航（{{ mobile ? '抽屉' : '侧栏' }}）</p></template>
          <template #thread><p class="text-body-regular text-text-primary">线程</p></template>
          <template #composer><p class="text-body-regular text-text-primary">输入区</p></template>
          <template #panel><p class="text-body-regular text-text-primary">面板</p></template>
        </MeiAiWorkspace>
      </div>
      <MeiAiWorkspace id="bare-workspace" contained title="只有会话列" :show-sidebar="false" :show-panel="false" style="height: 200px">
        <template #thread><p class="text-body-regular text-text-primary">线程</p></template>
        <template #composer><p class="text-body-regular text-text-primary">输入区</p></template>
      </MeiAiWorkspace>
    </MeiUIRoot>
  </div>
</template>

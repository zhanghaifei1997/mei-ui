<script setup lang="ts">
import { ref } from 'vue';
import { MeiButton, MeiDataGrid, MeiUIRoot, RiRestartLine, useFormat, type DataGridColumn } from '@mei/ui';

/* 续费清单：原站文档的示例（10,000 行，可编辑），带标题和重置按钮 */
type Renewal = { id: string; account: string; owner: string; region: string; stage: string; seats: number; arr: number; health: number };
const format = useFormat();
const REGIONS = ['华东', '华北', '华南', '西南'];
const STAGES = ['初步接触', '方案报价', '商务谈判', '已承诺', '已赢单'];
const OWNERS = ['周子墨', '吴宇轩', '郑凯文', '孙志豪', '赵梦琪'];
const ACCOUNTS = ['北辰', '流明', '雪松', '恒达', '海港', '松岭', '华图', '峰汇', '田野', '常青', '子午', '红杉', '西桥', '银泰', '杜松', '橡山'];
const currency = (value: number) => format.currency(value, { maximumFractionDigits: 0 });
const compactNumber = (value: number) => format.number(value, { notation: 'compact', maximumFractionDigits: 1 });
const compactCurrency = (value: number) => format.currency(value, { notation: 'compact', maximumFractionDigits: 1 });
const getRowId = (row: Renewal) => row.id;
const COLUMNS: DataGridColumn<Renewal>[] = [
  { key: 'account', header: '客户', width: 220, validate: (value) => (String(value).trim() ? undefined : '客户不能为空。') },
  { key: 'owner', header: '负责人', width: 172, type: 'select', options: OWNERS },
  { key: 'region', header: '区域', width: 172, type: 'select', options: REGIONS },
  { key: 'stage', header: '阶段', width: 156, type: 'select', options: STAGES },
  { key: 'seats', header: '席位数', width: 96, type: 'number', min: 0, summary: 'sum', formatSummary: compactNumber }, // check-copy:ignore
  { key: 'arr', header: '年化收入', width: 148, type: 'number', min: 0, summary: 'sum', format: (value) => currency(Number(value)), formatSummary: compactCurrency },
  { key: 'health', header: '健康度', width: 112, type: 'number', min: 0, max: 100, summary: 'average', format: (value) => `${value}%`, formatSummary: (value) => `${value.toFixed(1)}%` }, // check-copy:ignore
];
const FIRST_ROWS: Omit<Renewal, 'id' | 'account'>[] = [
  { owner: '周子墨', region: '西南', stage: '已赢单', seats: 40, arr: 9600, health: 49 },
  { owner: '吴宇轩', region: '华北', stage: '已赢单', seats: 105, arr: 37800, health: 90 },
  { owner: '吴宇轩', region: '西南', stage: '方案报价', seats: 230, arr: 96600, health: 64 },
  { owner: '郑凯文', region: '华南', stage: '方案报价', seats: 115, arr: 41400, health: 78 },
  { owner: '孙志豪', region: '西南', stage: '已承诺', seats: 10, arr: 4200, health: 72 },
  { owner: '郑凯文', region: '华北', stage: '已赢单', seats: 470, arr: 169200, health: 72 },
  { owner: '赵梦琪', region: '西南', stage: '初步接触', seats: 45, arr: 16200, health: 95 },
  { owner: '周子墨', region: '华南', stage: '商务谈判', seats: 255, arr: 107100, health: 93 },
  { owner: '郑凯文', region: '华北', stage: '初步接触', seats: 660, arr: 237600, health: 82 },
];
function makeRows(count: number): Renewal[] {
  return Array.from({ length: count }, (_, i) => {
    const seats = 10 + ((i * 73 + 19) % 640);
    const values =
      FIRST_ROWS[i] ??
      {
        owner: OWNERS[(i * 3) % OWNERS.length]!,
        region: REGIONS[(i * 7) % REGIONS.length]!,
        stage: STAGES[(i * 13) % STAGES.length]!,
        seats,
        arr: seats * (240 + (i % 4) * 60),
        health: 35 + ((i * 17) % 66),
      };
    return {
      id: `renewal-${i}`, // check-copy:ignore
      account: `${ACCOUNTS[i % ACCOUNTS.length]}${i < ACCOUNTS.length ? '货运' : `物流 ${Math.floor(i / ACCOUNTS.length)}`}`,
      ...values,
    };
  });
}
const data = ref<Renewal[]>(makeRows(10000));
// 重置换一个 key，让网格内部的历史、选择等状态一起归零
const resetKey = ref(0);
const changed = ref(false);
const reset = () => {
  data.value = makeRows(10000);
  resetKey.value += 1;
  changed.value = false;
};

/* 列与编辑：原站文档的四列小表 */
type Account = { id: string; account: string; stage: string; seats: number; arr: number };
const ACCOUNT_COLUMNS: DataGridColumn<Account>[] = [
  { key: 'account', header: '客户', width: 220, validate: (value) => (String(value).trim() ? undefined : '客户不能为空。') },
  { key: 'stage', header: '阶段', type: 'select', options: ['初步接触', '方案报价', '已赢单'], filterable: true },
  { key: 'seats', header: '席位数', type: 'number', min: 0, summary: 'sum' }, // check-copy:ignore
  { key: 'arr', header: '年化收入', type: 'number', min: 0, editable: false, summary: 'sum', formatSummary: format.currency },
];
const ACCOUNT_ROWS: Account[] = Array.from({ length: 12 }, (_, i) => ({
  id: `account-${i}`, // check-copy:ignore
  account: `${ACCOUNTS[i]}公司`,
  stage: ['初步接触', '方案报价', '已赢单'][i % 3]!,
  seats: (i + 1) * 12,
  arr: 12000 + i * 8400,
}));
const accounts = ref<Account[]>(ACCOUNT_ROWS);
const readonlyAccounts: Account[] = ACCOUNT_ROWS;
const accountRowId = (row: Account) => row.id;
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">续费清单</h2>
      <div class="flex min-h-52 flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <div class="flex items-center justify-between gap-4 px-1">
          <h3 class="text-headline-medium text-text-primary">续费清单</h3>
          <MeiButton variant="secondary" size="small" :leading-icon="RiRestartLine" :disabled="!changed" @click="reset">重置</MeiButton>
        </div>
        <MeiDataGrid
          :key="resetKey"
          aria-label="续费清单"
          :data="data"
          :columns="COLUMNS"
          :get-row-id="getRowId"
          export-file-name="renewals.csv"
          @update:data="(next) => { data = next; changed = true; }"
        />
        <p class="text-caption-1-medium text-text-tertiary">
          10,000 行，按固定行高虚拟滚动。方向键移动活动单元格，Shift + 方向键选范围，Enter / F2 编辑，Tab 提交并右移；⌘Z / ⌘Y 撤销重做；⌘C / ⌘V 复制粘贴范围内的单元格。
        </p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">列与编辑</h2>
      <div class="flex min-h-52 flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <MeiDataGrid aria-label="客户列表" :data="accounts" :columns="ACCOUNT_COLUMNS" :get-row-id="accountRowId" :height="320" @data-change="(next) => (accounts = next)" />
        <p class="text-caption-1-medium text-text-tertiary">
          <code class="font-mono">type: "number"</code> 的列只接受数字（<code class="font-mono">min</code> 之外会报错）；<code class="font-mono">type: "select"</code> 的列一选中就出现下拉；<!-- check-copy:ignore -->
          <code class="font-mono">editable: false</code> 的年化收入列只读。客户清空会被 <code class="font-mono">validate</code> 拒绝，底部出现红色提示。拖动表头分隔线或聚焦后按左右键调列宽。
        </p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">搜索、筛选与导出</h2>
      <div class="flex min-h-52 flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <MeiDataGrid
          aria-label="带筛选的续费清单"
          :data="data.slice(0, 500)"
          :columns="COLUMNS"
          :get-row-id="getRowId"
          :height="320"
          export-file-name="renewals-filtered.csv"
          @update:data="() => {}"
        />
        <p class="text-caption-1-medium text-text-tertiary">
          工具栏：撤销 / 重做、筛选（按列选精确值，带搜索）、显示哪些列、行密度、导出 CSV、全文搜索。勾选若干行后工具栏切换为「删除 / 复制 / 导出所选行」。
        </p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">小视口中的 10,000 行</h2>
      <div class="flex min-h-52 flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <!-- 窄容器：首列冻结在空间够用时才生效，横向滚动后仍能看到客户列 -->
        <div class="w-full max-w-[520px]">
          <MeiDataGrid aria-label="小视口中的续费清单" :data="data" :columns="COLUMNS" :get-row-id="getRowId" :height="220" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">从右向左与只读</h2>
      <div class="flex min-h-52 flex-col gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <div class="flex flex-col gap-2">
          <p class="text-caption-1-medium text-text-tertiary">不传 onDataChange：只读，状态栏标出「只读」，编辑与粘贴都不生效</p>
          <MeiDataGrid aria-label="客户列表（只读）" :data="readonlyAccounts" :columns="ACCOUNT_COLUMNS" :get-row-id="accountRowId" :height="260" />
        </div>
        <div class="flex flex-col gap-2">
          <p class="text-caption-1-medium text-text-tertiary">根组件设为阿拉伯语（MeiUIRoot locale="ar"）：整张网格镜像，方向键左右也对调</p>
          <MeiUIRoot locale="ar">
            <MeiDataGrid aria-label="客户列表（从右向左）" :data="readonlyAccounts" :columns="ACCOUNT_COLUMNS" :get-row-id="accountRowId" :height="260" />
          </MeiUIRoot>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import {
  MeiButton,
  MeiCombobox,
  MeiComboboxItem,
  MeiComboboxSection,
  RiBugLine,
  RiCheckboxCircleLine,
  RiErrorWarningLine,
  RiFlagLine,
  RiSearchLine,
  RiTimeLine,
  RiToolsLine,
  type ChipColor,
} from '@mei/ui';

const assignee = ref<string | undefined>(undefined);
const assigneeQuery = ref('');
const assignees = ref<string[]>(['maya']);
const country = ref('us');
const people = [
  { id: 'maya', name: '马晓雅', role: '产品设计师', email: 'maya@acme.com' },
  { id: 'olivia', name: '林晓雨', role: '产品设计师', email: 'olivia@acme.com' },
  { id: 'phoenix', name: '陈亦凡', role: '工程师', email: 'phoenix@acme.com' },
  { id: 'lana', name: '张思远', role: '设计负责人', email: 'lana@acme.com' },
  { id: 'demi', name: '王雨桐', role: '前端工程师', email: 'demi@acme.com' },
];

// 自定义值：不在列表里的文字回车后留作值
const labels = ['缺陷', '设计', '文档', '功能'];
const label = ref<string | undefined>(undefined);
const labelQuery = ref('');

// 受控模式：值由这里持有
const selected = ref<string | undefined>('phoenix');
const lastPick = ref('陈亦凡');
const nameOf = (id: unknown) => people.find((person) => person.id === id)?.name ?? '（清空）';

// 标签：带图标、按行配色
const issueLabels: { id: string; name: string; icon: typeof RiBugLine }[] = [
  { id: 'bug', name: '缺陷', icon: RiBugLine },
  { id: 'design', name: '设计', icon: RiToolsLine },
  { id: 'docs', name: '文档', icon: RiFlagLine },
];
const pickedLabels = ref<string[]>(['bug', 'design']);
const statuses: { id: string; name: string; color: ChipColor }[] = [
  { id: 'backlog', name: '待办', color: 'neutral' },
  { id: 'in-progress', name: '进行中', color: 'blue' },
  { id: 'in-review', name: '审核中', color: 'yellow' },
  { id: 'done', name: '已完成', color: 'lime' },
  { id: 'failed', name: '已失败', color: 'rose' },
];
const pickedStatuses = ref<string[]>(['in-progress', 'in-review', 'done']);
const statusColor = (item: { id: string | number; text: string }) => statuses.find((status) => status.id === item.id)?.color;
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">单选</h2>
      <div class="flex min-h-[380px] flex-wrap items-start justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-14">
        <div class="w-[250px]">
          <MeiCombobox v-model="assignee" v-model:input-value="assigneeQuery" label="负责人" placeholder="搜索成员" default-open default-input-value="晓" class="w-[250px]">
            <MeiComboboxItem v-for="person in people" :key="person.id" :id="person.id" :text-value="person.name">
              <span class="inline-flex size-6 items-center justify-center rounded-full bg-accent-100 text-caption-1-semibold text-accent-700">{{ person.name.charAt(0) }}</span>
              <span class="flex min-w-0 flex-col"><span class="truncate">{{ person.name }}</span><span class="truncate text-caption-1-regular text-text-tertiary">{{ person.role }}</span></span>
            </MeiComboboxItem>
          </MeiCombobox>
        </div>
        <div class="w-[250px]">
          <MeiCombobox v-model="country" aria-label="国家" placeholder="国家" default-open>
            <MeiComboboxItem id="us" text-value="美国">🇺🇸 美国</MeiComboboxItem>
            <MeiComboboxItem id="nl" text-value="荷兰">🇳🇱 荷兰</MeiComboboxItem>
            <MeiComboboxItem id="tr" text-value="土耳其">🇹🇷 土耳其</MeiComboboxItem>
            <MeiComboboxItem id="jp" text-value="日本" is-disabled>🇯🇵 日本</MeiComboboxItem>
          </MeiCombobox>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">分组与空状态</h2>
      <div class="flex min-h-[340px] flex-wrap items-start justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-14">
        <div class="w-[250px]">
          <MeiCombobox model-value="olivia" default-input-value="晓" label="审核人" default-open>
            <MeiComboboxSection title="最近">
              <MeiComboboxItem id="olivia" text-value="林晓雨">林晓雨</MeiComboboxItem>
              <MeiComboboxItem id="phoenix" text-value="陈亦凡">陈亦凡</MeiComboboxItem>
            </MeiComboboxSection>
            <MeiComboboxSection title="团队">
              <MeiComboboxItem id="lana" text-value="张思远">张思远</MeiComboboxItem>
              <MeiComboboxItem id="demi" text-value="王雨桐">王雨桐</MeiComboboxItem>
            </MeiComboboxSection>
          </MeiCombobox>
        </div>
        <div class="w-[250px]">
          <MeiCombobox model-value="x" default-input-value="zzz" aria-label="空状态" default-open>
            <MeiComboboxItem id="a" text-value="甲">甲</MeiComboboxItem>
            <MeiComboboxItem id="b" text-value="乙">乙</MeiComboboxItem>
          </MeiCombobox>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">多选</h2>
      <div class="flex min-h-[300px] flex-wrap items-start justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-14">
        <div class="w-[300px]">
          <MeiCombobox v-model="assignees" selection-mode="multiple" label="负责人" placeholder="搜索成员" :leading-icon="RiSearchLine" default-open :default-input-value="''" class="w-[300px]">
            <MeiComboboxItem v-for="person in people" :key="person.id" :id="person.id" :text-value="person.name">
              <span class="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-accent-100 text-caption-1-semibold text-accent-700">{{ person.name.charAt(0) }}</span>
              <span class="truncate">{{ person.name }}</span>
              <span class="truncate text-body-2-regular text-text-tertiary">{{ person.email }}</span>
            </MeiComboboxItem>
          </MeiCombobox>
        </div>
        <div class="w-[300px]">
          <MeiCombobox :model-value="['design', 'frontend']" selection-mode="multiple" label="标签" tag-color="purple" size="small" default-open>
            <MeiComboboxItem id="design" text-value="设计">设计</MeiComboboxItem>
            <MeiComboboxItem id="frontend" text-value="前端">前端</MeiComboboxItem>
            <MeiComboboxItem id="backend" text-value="后端">后端</MeiComboboxItem>
          </MeiCombobox>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">自定义值</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        允许自定义值（allows-custom-value）：输入不在列表里的文字，回车把它留作值。多选模式下忽略。
      </p>
      <div class="flex min-h-[260px] flex-wrap items-start justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-14">
        <div class="w-[250px]">
          <MeiCombobox v-model="label" v-model:input-value="labelQuery" allows-custom-value label="标签" placeholder="选择或输入标签" hint="列表里没有的标签，按回车即可保留。" default-open>
            <MeiComboboxItem v-for="entry in labels" :key="entry" :id="entry" :text-value="entry">{{ entry }}</MeiComboboxItem>
          </MeiCombobox>
        </div>
        <div class="flex flex-col gap-2 pt-1">
          <p class="text-caption-1-medium text-text-tertiary">值：{{ label || '（空）' }}</p>
          <p class="text-caption-1-medium text-text-tertiary">输入：{{ labelQuery || '（空）' }}</p>
          <p class="max-w-[220px] text-caption-1-regular text-text-tertiary">输入列表里没有的词（比如「发布」）后按回车，值就是它本身。</p>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">受控模式</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">值由宿主持有：传 <code class="font-mono">model-value</code>，在 <code class="font-mono">@update:model-value</code> 里写回。<!-- check-copy:ignore --></p>
      <div class="flex min-h-[260px] flex-wrap items-start justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-14">
        <div class="w-[250px]">
          <MeiCombobox :model-value="selected" label="审核人" placeholder="搜索成员" default-open @update:model-value="(value) => { selected = value as string | undefined; lastPick = nameOf(value); }">
            <MeiComboboxItem v-for="person in people" :key="person.id" :id="person.id" :text-value="person.name">{{ person.name }}</MeiComboboxItem>
          </MeiCombobox>
        </div>
        <div class="flex flex-col items-start gap-2">
          <p class="text-caption-1-medium text-text-tertiary">最近选择：{{ lastPick }}</p>
          <MeiButton size="small" variant="secondary" @click="selected = undefined; lastPick = '（清空）'">清空</MeiButton>
          <MeiButton size="small" variant="secondary" @click="selected = 'lana'; lastPick = '张思远'">选张思远</MeiButton>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸与状态</h2>
      <div class="flex min-h-[260px] flex-wrap items-start justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-14">
        <div class="w-[220px]">
          <MeiCombobox aria-label="小尺寸" label="小尺寸" size="small" placeholder="搜索">
            <MeiComboboxItem v-for="person in people" :key="person.id" :id="person.id" :text-value="person.name">{{ person.name }}</MeiComboboxItem>
          </MeiCombobox>
        </div>
        <div class="w-[220px]">
          <MeiCombobox aria-label="错误状态" label="错误状态" is-invalid hint="请选择一位团队成员。" default-open>
            <MeiComboboxItem v-for="person in people" :key="person.id" :id="person.id" :text-value="person.name">{{ person.name }}</MeiComboboxItem>
          </MeiCombobox>
        </div>
        <div class="w-[220px]">
          <MeiCombobox aria-label="禁用" label="禁用" is-disabled>
            <MeiComboboxItem v-for="person in people" :key="person.id" :id="person.id" :text-value="person.name">{{ person.name }}</MeiComboboxItem>
          </MeiCombobox>
        </div>
        <div class="w-[220px]">
          <MeiCombobox aria-label="空状态提示" label="空状态提示" placeholder="没有这个人" empty-message="没有这个人" default-open default-input-value="zzz">
            <MeiComboboxItem v-for="person in people" :key="person.id" :id="person.id" :text-value="person.name">{{ person.name }}</MeiComboboxItem>
          </MeiCombobox>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">标签：带图标、按行配色</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        <code class="font-mono">#tag</code> 插槽决定标签里画什么；<code class="font-mono">tag-color</code> 给函数时，按选中的那一行取色。<!-- check-copy:ignore -->
      </p>
      <div class="flex min-h-[260px] flex-wrap items-start justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-14">
        <div class="w-[280px]">
          <MeiCombobox v-model="pickedLabels" selection-mode="multiple" label="标签" placeholder="添加标签" menu-trigger="focus" default-open>
            <template #tag="{ id, text }">
              <component :is="issueLabels.find((entry) => entry.id === id)?.icon" class="size-3.5 shrink-0 text-text-tertiary" aria-hidden="true" />
              <span class="truncate">{{ text }}</span>
            </template>
            <MeiComboboxItem v-for="entry in issueLabels" :key="entry.id" :id="entry.id" :text-value="entry.name">
              <component :is="entry.icon" class="size-4 shrink-0 text-foreground-icon-tertiary" aria-hidden="true" />
              <span class="truncate">{{ entry.name }}</span>
            </MeiComboboxItem>
          </MeiCombobox>
        </div>
        <div class="w-[280px]">
          <MeiCombobox v-model="pickedStatuses" selection-mode="multiple" label="状态" placeholder="按状态筛选" menu-trigger="focus" :tag-color="statusColor">
            <MeiComboboxItem v-for="status in statuses" :key="status.id" :id="status.id" :text-value="status.name">
              <span class="truncate">{{ status.name }}</span>
            </MeiComboboxItem>
          </MeiCombobox>
        </div>
        <div class="flex flex-col gap-2 pt-1">
          <p class="text-caption-1-medium text-text-tertiary">时区分组、聚焦即开：</p>
          <div class="w-[260px]">
            <MeiCombobox aria-label="时区" label="时区" placeholder="搜索城市" :leading-icon="RiTimeLine" menu-trigger="focus">
              <MeiComboboxSection title="欧洲">
                <MeiComboboxItem id="ams" text-value="阿姆斯特丹"><span class="flex-1 truncate">阿姆斯特丹</span><span class="text-body-2-regular text-text-tertiary">+01:00</span></MeiComboboxItem>
                <MeiComboboxItem id="lon" text-value="伦敦"><span class="flex-1 truncate">伦敦</span><span class="text-body-2-regular text-text-tertiary">+00:00</span></MeiComboboxItem>
              </MeiComboboxSection>
              <MeiComboboxSection title="美洲">
                <MeiComboboxItem id="nyc" text-value="纽约"><span class="flex-1 truncate">纽约</span><span class="text-body-2-regular text-text-tertiary">−05:00</span></MeiComboboxItem>
                <MeiComboboxItem id="sfo" text-value="旧金山"><span class="flex-1 truncate">旧金山</span><span class="text-body-2-regular text-text-tertiary">−08:00</span></MeiComboboxItem>
              </MeiComboboxSection>
            </MeiCombobox>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

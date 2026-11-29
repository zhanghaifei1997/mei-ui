<script setup lang="ts">
import { computed, ref } from 'vue';
import { MeiSkeleton, MeiTable, MeiTableBody, MeiTableCell, MeiTableColumn, MeiTableHeader, MeiTableRow } from '@mei/ui';

const people = [
  { id: '1', name: '林晓雨', role: '产品设计师', status: '已激活' },
  { id: '2', name: '周子墨', role: '工程师', status: '已激活' },
  { id: '3', name: '陈静怡', role: '设计负责人', status: '已邀请' },
  { id: '4', name: '赵一诺', role: '前端工程师', status: '已激活' },
  { id: '5', name: '吴梓涵', role: '产品经理', status: '已邀请' },
];

const selected = ref(new Set<string>());
const sort = ref<{ column: string | number; direction: 'ascending' | 'descending' }>({ column: 'name', direction: 'ascending' });
const sorted = computed(() => {
  const { column, direction } = sort.value;
  const sign = direction === 'ascending' ? 1 : -1;
  return [...people].sort((a, b) => sign * String(a[column as keyof (typeof people)[number]]).localeCompare(String(b[column as keyof (typeof people)[number]]), 'zh'));
});
const loading = ref(false);
const cells: Record<string, string[]> = { 1: ['w-28', 'w-32', 'w-16'], 2: ['w-24', 'w-28', 'w-20'], 3: ['w-32', 'w-24', 'w-14'], 4: ['w-20', 'w-32', 'w-16'] };
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[520px]">
          <MeiTable aria-label="客户">
            <MeiTableHeader>
              <MeiTableColumn id="name" is-row-header>姓名</MeiTableColumn>
              <MeiTableColumn id="role">角色</MeiTableColumn>
              <MeiTableColumn id="status">状态</MeiTableColumn>
            </MeiTableHeader>
            <MeiTableBody>
              <MeiTableRow v-for="person in people.slice(0, 4)" :key="person.id" :id="person.id">
                <MeiTableCell is-row-header>{{ person.name }}</MeiTableCell>
                <MeiTableCell>{{ person.role }}</MeiTableCell>
                <MeiTableCell>{{ person.status }}</MeiTableCell>
              </MeiTableRow>
            </MeiTableBody>
          </MeiTable>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸与排序</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[520px]">
          <p class="mb-2 text-caption-1-medium text-text-tertiary">md · 点击表头排序（姓名 / 角色）</p>
          <MeiTable :sort-descriptor="sort" aria-label="客户" @sort="sort = $event">
            <MeiTableHeader>
              <MeiTableColumn id="name" is-row-header allows-sorting>姓名</MeiTableColumn>
              <MeiTableColumn id="role" allows-sorting>角色</MeiTableColumn>
              <MeiTableColumn id="status">状态</MeiTableColumn>
            </MeiTableHeader>
            <MeiTableBody>
              <MeiTableRow v-for="person in sorted" :key="person.id" :id="person.id">
                <MeiTableCell is-row-header>{{ person.name }}</MeiTableCell>
                <MeiTableCell>{{ person.role }}</MeiTableCell>
                <MeiTableCell>{{ person.status }}</MeiTableCell>
              </MeiTableRow>
            </MeiTableBody>
          </MeiTable>
        </div>
        <div class="w-full max-w-[520px]">
          <p class="mb-2 text-caption-1-medium text-text-tertiary">size="sm"</p>
          <MeiTable size="sm" aria-label="客户（紧凑）">
            <MeiTableHeader>
              <MeiTableColumn id="name" is-row-header>姓名</MeiTableColumn>
              <MeiTableColumn id="role">角色</MeiTableColumn>
              <MeiTableColumn id="status">状态</MeiTableColumn>
            </MeiTableHeader>
            <MeiTableBody>
              <MeiTableRow v-for="person in people.slice(0, 3)" :key="person.id" :id="person.id">
                <MeiTableCell is-row-header>{{ person.name }}</MeiTableCell>
                <MeiTableCell>{{ person.role }}</MeiTableCell>
                <MeiTableCell>{{ person.status }}</MeiTableCell>
              </MeiTableRow>
            </MeiTableBody>
          </MeiTable>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">行选择</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[520px]">
          <MeiTable v-model="selected" selection-mode="multiple" aria-label="选择客户">
            <MeiTableHeader>
              <MeiTableColumn id="name" is-row-header>姓名</MeiTableColumn>
              <MeiTableColumn id="role">角色</MeiTableColumn>
              <MeiTableColumn id="status">状态</MeiTableColumn>
            </MeiTableHeader>
            <MeiTableBody>
              <MeiTableRow v-for="person in people" :key="person.id" :id="person.id">
                <MeiTableCell is-row-header>{{ person.name }}</MeiTableCell>
                <MeiTableCell>{{ person.role }}</MeiTableCell>
                <MeiTableCell>{{ person.status }}</MeiTableCell>
              </MeiTableRow>
            </MeiTableBody>
          </MeiTable>
        </div>
        <p class="text-caption-1-medium text-text-tertiary">已选 {{ selected.size }} 行（点击或按空格；上下方向键在行间移动）</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">加载中</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[520px]">
          <MeiTable aria-label="客户（加载中）">
            <MeiTableHeader>
              <MeiTableColumn id="name" is-row-header>姓名</MeiTableColumn>
              <MeiTableColumn id="role">角色</MeiTableColumn>
              <MeiTableColumn id="status">状态</MeiTableColumn>
            </MeiTableHeader>
            <MeiTableBody>
              <MeiTableRow v-for="person in people.slice(0, 4)" :key="person.id" :id="`loading-${person.id}`">
                <MeiTableCell>
                  <div class="flex items-center gap-2">
                    <MeiSkeleton class="size-4 rounded-sm" />
                    <MeiSkeleton shape="circle" class="size-6" />
                    <MeiSkeleton shape="text" class="h-3.5" :class="cells[person.id]?.[0]" />
                  </div>
                </MeiTableCell>
                <MeiTableCell><MeiSkeleton shape="text" class="h-3.5" :class="cells[person.id]?.[1]" /></MeiTableCell>
                <MeiTableCell><MeiSkeleton class="h-6 rounded-md" :class="cells[person.id]?.[2]" /></MeiTableCell>
              </MeiTableRow>
            </MeiTableBody>
          </MeiTable>
        </div>
        <p class="text-caption-1-medium text-text-tertiary">表头保留，正文是一页骨架行，每格和落位内容一样大，行高不变。</p>
      </div>
    </section>
  </div>
</template>

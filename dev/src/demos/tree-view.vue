<script setup lang="ts">
import { ref } from 'vue';
import {
  MeiDirectionProvider,
  MeiTreeView,
  MeiTreeViewItem,
  RiFolder3Line,
  type TreeNode,
} from '@mei/ui';

const files: TreeNode[] = [
  {
    id: 'design',
    label: '设计稿',
    defaultExpanded: true,
    children: [
      { id: 'logo', label: 'Logo.svg', trailingContent: '12 KB' },
      { id: 'colors', label: 'Colors.fig', trailingContent: '1.2 MB' },
    ],
  },
  { id: 'notes', label: '项目笔记.md', trailingContent: '2 KB' },
];
const expanded = ref(new Set<string | number>(['design']));
const selected = ref(new Set<string | number>(['logo']));
const multi = ref(new Set<string | number>(['overview', 'guidelines']));
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">基础</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[360px]">
          <MeiTreeView v-model="selected" aria-label="工作区文件" :default-expanded-keys="['src', 'src/app']">
            <MeiTreeViewItem id="src" label="源码">
              <MeiTreeViewItem id="src/app" label="应用">
                <MeiTreeViewItem id="src/app/app.vue" label="入口.vue" trailing-content="2 KB" />
                <MeiTreeViewItem id="src/app/router.ts" label="路由.ts" trailing-content="4 KB" />
              </MeiTreeViewItem>
              <MeiTreeViewItem id="src/readme.md" label="说明.md" trailing-content="1 KB" />
            </MeiTreeViewItem>
            <MeiTreeViewItem id="notes" label="项目笔记.md" />
          </MeiTreeView>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">受控状态与数据驱动</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[360px]">
          <MeiTreeView v-model:expanded-keys="expanded" v-model="selected" aria-label="文件" :items="files" />
        </div>
        <p class="text-caption-1-medium text-text-tertiary">展开：{{ [...expanded].join(', ') || '（无）' }} · 选中：{{ [...selected].join(', ') || '（无）' }}</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">多选</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[360px]">
          <MeiTreeView v-model="multi" aria-label="要分享的文档" selection-mode="multiple" :default-expanded-keys="['documents']">
            <MeiTreeViewItem id="documents" label="文档" trailing-content="3 个文件">
              <MeiTreeViewItem id="overview" label="概览.md" />
              <MeiTreeViewItem id="guidelines" label="规范.md" />
              <MeiTreeViewItem id="changelog" label="更新日志.md" />
            </MeiTreeViewItem>
          </MeiTreeView>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸、图标与状态</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[360px]">
          <p class="mb-2 text-caption-1-medium text-text-tertiary">size="sm" · 无引导线</p>
          <MeiTreeView aria-label="仓库文件" size="sm" :show-guides="false">
            <MeiTreeViewItem id="index" label="index.tsx" />
            <MeiTreeViewItem id="private" label="私密文件" is-disabled trailing-content="受限" />
            <MeiTreeViewItem id="archive" label="归档" :icon="RiFolder3Line" trailing-content="空" />
          </MeiTreeView>
        </div>
        <div class="w-full max-w-[360px]">
          <p class="mb-2 text-caption-1-medium text-text-tertiary">空状态</p>
          <MeiTreeView aria-label="搜索结果" empty-state="没有匹配的文件。" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">从右向左</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[360px]">
          <MeiDirectionProvider locale="ar">
            <MeiTreeView aria-label="ملفات المشروع" :default-expanded-keys="['project', 'design']">
              <MeiTreeViewItem id="project" label="المشروع">
                <MeiTreeViewItem id="design" label="التصميم">
                  <MeiTreeViewItem id="logo" label="الشعار.svg" />
                  <MeiTreeViewItem id="palette" label="الألوان.fig" />
                </MeiTreeViewItem>
                <MeiTreeViewItem id="notes" label="الملاحظات.md" />
              </MeiTreeViewItem>
            </MeiTreeView>
          </MeiDirectionProvider>
        </div>
      </div>
    </section>
  </div>
</template>

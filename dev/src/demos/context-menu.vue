<script setup lang="ts">
import { ref } from 'vue';
import {
  MeiContextMenu,
  MeiContextMenuItem,
  MeiContextMenuSection,
  MeiContextMenuSeparator,
  MeiContextMenuSubmenu,
  MeiContextMenuTrigger,
  RiArchiveLine,
  RiDeleteBinLine,
  RiEditLine,
  RiFileCopyLine,
  RiFolderTransferLine,
  RiInboxLine,
  RiLink,
  RiListCheck2,
  RiPencilLine,
  RiRefreshLine,
  RiTimeLine,
  RiUserSharedLine,
} from '@mei/ui';

const last = ref('（尚未执行）');
const run = (key: string | number) => {
  last.value = String(key);
};
const view = ref('list');
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">文件操作</h2>
      <div class="flex min-h-[420px] flex-wrap items-center justify-center gap-16 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-20">
        <p class="w-full text-center text-caption-1-medium text-text-tertiary">最近执行：{{ last }}</p>
        <MeiContextMenuTrigger>
          <template #default="{ isOpen }">
            <div
              data-shot-contextmenu
              class="flex w-[220px] cursor-default flex-col items-center gap-2 rounded-3xl border border-border-button-default bg-background-full p-6 transition-colors duration-150 ease"
              :class="isOpen ? 'bg-background-primary-hover' : ''"
            >
              <span class="flex size-12 items-center justify-center rounded-2lg bg-background-tertiary-default text-foreground-icon-secondary"><RiTimeLine class="size-6" /></span>
              <span class="text-body-medium text-text-primary">第三季度报告.pdf</span>
              <span class="text-caption-1-regular text-text-tertiary">右键点击、长按或 Shift+F10</span>
            </div>
            <MeiContextMenu aria-label="文件操作" @action="run">
              <MeiContextMenuItem id="rename" :icon="RiEditLine" shortcut="⌘R">重命名</MeiContextMenuItem>
              <MeiContextMenuItem id="duplicate" :icon="RiFileCopyLine" shortcut="⌘D">创建副本</MeiContextMenuItem>
              <MeiContextMenuItem id="copy-link" :icon="RiLink">复制链接</MeiContextMenuItem>
              <MeiContextMenuSeparator />
              <MeiContextMenuSubmenu label="移动到" :icon="RiFolderTransferLine">
                <MeiContextMenuItem id="move-inbox" :icon="RiInboxLine">收件箱</MeiContextMenuItem>
                <MeiContextMenuItem id="move-archive" :icon="RiArchiveLine">归档</MeiContextMenuItem>
              </MeiContextMenuSubmenu>
              <MeiContextMenuSeparator />
              <MeiContextMenuItem id="delete" :icon="RiDeleteBinLine" variant="danger" shortcut="⌘⌫">删除</MeiContextMenuItem>
            </MeiContextMenu>
          </template>
        </MeiContextMenuTrigger>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">分组与选中行</h2>
      <div class="flex min-h-[440px] flex-wrap items-center justify-center gap-16 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-20">
        <MeiContextMenuTrigger>
          <div
            data-shot-contextmenu
            class="flex w-[220px] flex-col gap-2 rounded-3xl border border-border-button-default bg-background-full p-5"
          >
            <span class="text-body-medium text-text-primary">发布说明.md</span>
            <span class="text-caption-1-regular text-text-tertiary">2 分钟前编辑</span>
          </div>
          <MeiContextMenu aria-label="文档操作">
            <MeiContextMenuSection title="打开">
              <MeiContextMenuItem id="open-editor" :icon="RiPencilLine" :selected="true">在编辑器中打开</MeiContextMenuItem>
              <MeiContextMenuItem id="open-preview" :icon="RiTimeLine">打开预览</MeiContextMenuItem>
            </MeiContextMenuSection>
            <MeiContextMenuSeparator />
            <MeiContextMenuSection title="查看">
              <MeiContextMenuItem id="view-list" :icon="RiListCheck2" :selected="view === 'list'" @select="view = 'list'">列表</MeiContextMenuItem>
              <MeiContextMenuItem id="view-timeline" :icon="RiTimeLine" :selected="view === 'timeline'" @select="view = 'timeline'">时间线</MeiContextMenuItem>
            </MeiContextMenuSection>
            <MeiContextMenuSeparator />
            <MeiContextMenuItem id="share" :icon="RiUserSharedLine">分享</MeiContextMenuItem>
            <MeiContextMenuItem id="sync" :icon="RiRefreshLine" is-disabled>立即同步</MeiContextMenuItem>
          </MeiContextMenu>
        </MeiContextMenuTrigger>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type { Component } from 'vue';
import {
  MeiButton,
  MeiDrawer,
  MeiDrawerBody,
  MeiDrawerFooter,
  MeiDrawerHeader,
  MeiDrawerTrigger,
  MeiSwitchCard,
  RiChat3Line,
  RiCheckboxCircleLine,
  RiFileCopyLine,
  RiFileTextLine,
  RiFolderOpenLine,
  RiHistoryLine,
  RiMailLine,
  RiShareForwardLine,
  RiTwitterXLine,
  RiUserAddLine,
  RiUserFollowLine,
  toast,
  type DrawerPlacement,
  type DrawerSize,
} from '@mei/ui';

const filters = [
  { label: '只看未关闭', description: '只显示还没有关闭的工单。', on: true },
  { label: '分配给我的', description: '只显示由你负责的工单。', on: false },
  { label: '本周到期', description: '截止日期在接下来七天之内。', on: true },
  { label: '有附件', on: false },
];

// 底部面板：分享目标
const targets: { label: string; icon: Component }[] = [
  { label: '邮件', icon: RiMailLine },
  { label: '聊天', icon: RiChat3Line },
  { label: 'X', icon: RiTwitterXLine },
  { label: '复制链接', icon: RiFileCopyLine },
];
const shared = ref('（还没分享）');

// 位置：四个按钮开同一个抽屉
const placement = ref<DrawerPlacement | null>(null);
const PLACEMENTS: { id: DrawerPlacement; label: string; note: string }[] = [
  { id: 'start', label: '起始侧', note: '跟随阅读方向' },
  { id: 'end', label: '结束侧', note: '跟随阅读方向' },
  { id: 'top', label: '顶部', note: '横跨整屏' },
  { id: 'bottom', label: '底部', note: '横跨整屏' },
];

// 长内容：活动记录
const events: { icon: Component; text: string; at: string }[] = [
  { icon: RiUserAddLine, text: '林佳怡加入了工作区', at: '2分钟' },
  { icon: RiFileTextLine, text: '高子航编辑了《发布说明》', at: '9分钟' },
  { icon: RiCheckboxCircleLine, text: '许婧关闭了工单 4821', at: '14分钟' },
  { icon: RiFolderOpenLine, text: '陆天佑打开了「发布」文件夹', at: '21分钟' },
  { icon: RiUserFollowLine, text: '田中爱子关注了「设计」', at: '33分钟' },
  { icon: RiFileTextLine, text: '石明翰评论了《定价评审》', at: '41分钟' },
  { icon: RiCheckboxCircleLine, text: '林佳怡重新打开了工单 4790', at: '58分钟' },
  { icon: RiUserAddLine, text: '灯塔客服已加入收件箱', at: '1小时' },
  { icon: RiFolderOpenLine, text: '高子航创建了「第四季度」文件夹', at: '1小时' },
  { icon: RiFileTextLine, text: '许婧重命名了《品牌规范》', at: '2小时' },
  { icon: RiUserFollowLine, text: '陆天佑关注了「发布」', at: '2小时' },
  { icon: RiCheckboxCircleLine, text: '田中爱子解决了工单 4766', at: '3小时' },
];

// 尺寸：三个按钮各开一种宽度
const SIZES: { id: DrawerSize; label: string; width: string }[] = [
  { id: 'sm', label: '小', width: '320px' },
  { id: 'md', label: '中', width: '400px' },
  { id: 'lg', label: '大', width: '600px' },
];
const pickedPlacement = computed(() => PLACEMENTS.find((entry) => entry.id === placement.value));
const placementLabel = computed(() => pickedPlacement.value?.label ?? '');
const placementNote = computed(() => pickedPlacement.value?.note ?? '');
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">从边缘滑入</h2>
      <div class="flex min-h-[360px] flex-wrap items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiDrawerTrigger default-open>
          <MeiButton>筛选</MeiButton>
          <MeiDrawer placement="end">
            <MeiDrawerHeader title="筛选" description="缩小看板的范围。" />
            <MeiDrawerBody>
              <div class="flex flex-col gap-4">
                <MeiSwitchCard
                  v-for="filter in filters"
                  :key="filter.label"
                  :title="filter.label"
                  :description="('description' in filter ? filter.description : undefined)"
                  :default-selected="filter.on"
                />
              </div>
            </MeiDrawerBody>
            <MeiDrawerFooter>
              <MeiButton variant="secondary">重置</MeiButton>
              <MeiButton>应用筛选</MeiButton>
            </MeiDrawerFooter>
          </MeiDrawer>
        </MeiDrawerTrigger>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">底部面板</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">从底边滑入、横跨整屏的面板。点任意一个目标就关上。最近：{{ shared }}</p>
      <div class="flex min-h-[220px] items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiDrawerTrigger>
          <MeiButton variant="secondary" :leading-icon="RiShareForwardLine">分享报告</MeiButton>
          <MeiDrawer placement="bottom" class="pb-3">
            <template #default="{ close }">
              <MeiDrawerHeader title="分享第三季度报告" description="工作区里任何拿到链接的人都能查看。" />
              <MeiDrawerBody class="px-3">
                <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <button
                    v-for="target in targets"
                    :key="target.label"
                    type="button"
                    class="flex cursor-pointer flex-col items-center gap-2 rounded-2lg border border-border-button-default bg-background-primary-default py-4 outline-none transition-colors hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                    @click="shared = target.label; toast(target.label === '复制链接' ? '已复制链接' : `已通过${target.label}分享`, { duration: 1400 }); close()"
                  >
                    <component :is="target.icon" class="size-5 text-foreground-icon-secondary" aria-hidden="true" />
                    <span class="text-body-medium text-text-primary">{{ target.label }}</span>
                  </button>
                </div>
              </MeiDrawerBody>
            </template>
          </MeiDrawer>
        </MeiDrawerTrigger>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">位置</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">起始侧和结束侧跟随阅读方向；顶部和底部横跨整屏，高度最多到视口的 85%。四个按钮打开的是同一个抽屉。</p>
      <div class="flex min-h-[220px] flex-wrap items-center justify-center gap-2 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiButton v-for="entry in PLACEMENTS" :key="entry.id" variant="secondary" :title="entry.note" @click="placement = entry.id">{{ entry.label }}</MeiButton>
        <MeiDrawer :placement="placement ?? 'end'" :is-open="placement !== null" :on-open-change="(open) => { if (!open) placement = null; }">
          <MeiDrawerHeader title="抽屉" :description="placement ? `${placementLabel}（${placement}）· ${placementNote}` : ''" />
        </MeiDrawer>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">长内容</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">正文自己滚动，标题和页脚留在原处。这里是最窄的 <code class="font-mono">size="sm"</code>。</p>
      <div class="flex min-h-[220px] items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiDrawerTrigger>
          <MeiButton variant="secondary" :leading-icon="RiHistoryLine">查看活动记录</MeiButton>
          <MeiDrawer size="sm">
            <MeiDrawerHeader title="活动记录" description="工作区里发生的所有事情。" />
            <MeiDrawerBody>
              <ol class="flex flex-col gap-4">
                <li v-for="(event, index) in events" :key="index" class="flex items-start gap-3">
                  <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-background-secondary-default text-foreground-icon-secondary">
                    <component :is="event.icon" class="size-4" aria-hidden="true" />
                  </span>
                  <div class="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span class="text-body-regular text-text-primary">{{ event.text }}</span>
                    <span class="text-caption-1-medium text-text-tertiary">{{ event.at }}</span>
                  </div>
                </li>
              </ol>
            </MeiDrawerBody>
            <MeiDrawerFooter>
              <MeiButton variant="secondary" class="w-full">加载更早的记录</MeiButton>
            </MeiDrawerFooter>
          </MeiDrawer>
        </MeiDrawerTrigger>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        小号（sm）320px、中号（md）400px（默认）、大号（lg）600px。顶边和底边的抽屉不看这个值：它们横跨整屏。
      </p>
      <div class="flex min-h-[220px] flex-wrap items-center justify-center gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiDrawerTrigger v-for="size in SIZES" :key="size.id">
          <MeiButton variant="secondary">{{ size.label }}<span class="ms-1.5 text-caption-1-medium text-text-tertiary">{{ size.width }}</span></MeiButton>
          <MeiDrawer :size="size.id">
            <MeiDrawerHeader :title="size.label" :description="`宽度 ${size.width}`" />
            <MeiDrawerBody>
              <div class="rounded-2lg bg-background-secondary-default p-4 text-body-regular text-text-secondary">
                无论窗口多宽，这个面板都是 {{ size.width }}；只有顶部和底部的抽屉跟随屏幕宽度。
              </div>
            </MeiDrawerBody>
            <MeiDrawerFooter>
              <MeiButton variant="secondary">取消</MeiButton>
              <MeiButton>完成</MeiButton>
            </MeiDrawerFooter>
          </MeiDrawer>
        </MeiDrawerTrigger>
      </div>
    </section>
  </div>
</template>

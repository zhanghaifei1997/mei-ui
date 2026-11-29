<script setup lang="ts">
import { ref } from 'vue';
import {
  MeiAccountMenuContent,
  MeiDashboardSidebar,
  MeiDashboardTeamMenu,
  MeiDashboardUserMenu,
  RiCommunityLine,
  RiRocket2Line,
  type DashboardNavItem,
} from '@mei/ui';

// 自定义导航：自己的行，图标以组件引用传入
const items: DashboardNavItem[] = [
  { key: 'inbox', label: '收件箱', icon: RiCommunityLine, href: '#/sidebar', badge: 12 },
  { key: 'launches', label: '发布', icon: RiRocket2Line, href: '#/sidebar' },
];

const teamMenuOpen = ref(false);
const userMenuOpen = ref(false);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">默认</h2>
      <div class="flex min-h-52 flex-wrap items-start gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <!-- 浮动面板：260px，「设置」一行打开设置对话框 -->
        <div class="h-[760px] w-[292px]">
          <MeiDashboardSidebar selected="home" plan-art-src="/templates/settings-plan-art.jpg" />
        </div>
        <!-- 收起后是 60px 的图标栏 -->
        <div class="h-[760px] w-[92px]">
          <MeiDashboardSidebar selected="home" default-collapsed />
        </div>
        <div class="flex min-w-56 flex-col gap-3">
          <p class="text-body-regular text-text-secondary">
            点右上角的按钮在 260px 与 60px 之间切换：面板宽度过渡，文字、角标、快捷键靠限制最大宽度加透明度折叠。
          </p>
          <p class="text-body-regular text-text-secondary">⌘L / Ctrl+L 打开快速搜索，按导航文字过滤；Esc 关闭。</p>
          <p class="text-body-regular text-text-secondary">「设置」一行打开设置对话框；顶部的头像与底部的团队卡片各打开一个菜单。</p>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">AI 聊天变体</h2>
      <div class="flex min-h-52 flex-wrap items-start gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <!-- flat：移动端内容下方露出的侧栏，搜索在首行 -->
        <div class="h-[560px] w-[280px] overflow-hidden rounded-3xl">
          <MeiDashboardSidebar mobile flat selected="ai-chat" />
        </div>
        <!-- fluid：lg 以下撑满容器，之上固定 260px -->
        <div class="h-[560px] w-[220px]">
          <MeiDashboardSidebar fluid :show-theme-toggle="false" selected="ai-image" />
        </div>
        <!-- mobile：抽屉里的样子，首行是关闭按钮 -->
        <div class="h-[560px] w-[280px]">
          <MeiDashboardSidebar mobile selected="profile" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">自定义导航</h2>
      <div class="flex min-h-52 flex-wrap items-start gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="h-[420px] w-[292px]">
          <MeiDashboardSidebar :items="items" selected="inbox" :show-theme-toggle="false" />
        </div>
        <!-- check-copy:ignore -->
        <p class="max-w-sm text-body-regular text-text-secondary"><code class="font-mono">items</code> 换成你自己的行；<code class="font-mono">selected</code> 指定高亮的那一行。没传 <code class="font-mono">href</code> 的行只是展示。</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">组成部分</h2>
      <div class="flex min-h-52 flex-wrap items-start gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <!-- 工作区账号菜单：头像 + 名字 + 上下箭头 -->
        <div class="flex w-[260px] flex-col gap-4 rounded-3xl border border-border-button-white bg-background-secondary-default p-3 shadow-sidebar">
          <MeiDashboardUserMenu />
          <MeiDashboardUserMenu collapsed />
        </div>
        <!-- 团队菜单：show-theme-toggle 在菜单里显示外观控件 -->
        <div class="flex w-[260px] flex-col gap-4 rounded-3xl border border-border-button-white bg-background-secondary-default p-3 shadow-sidebar">
          <MeiDashboardTeamMenu />
          <MeiDashboardTeamMenu show-theme-toggle name="MeiUI" email="hi@mei-ui.dev" :avatar-src="undefined" product="MeiUI" version="v0.1.0" />
          <MeiDashboardTeamMenu collapsed />
        </div>
        <!-- 菜单内容可以单独放进别的触发器 -->
        <div class="flex flex-col gap-3">
          <p class="text-caption-1-medium text-text-tertiary">账号菜单内容：265px 宽的紧凑面板</p>
          <div class="w-[265px] overflow-y-auto rounded-[14px] border border-border-button-default bg-background-primary-default p-1 shadow-dropdown">
            <MeiAccountMenuContent />
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

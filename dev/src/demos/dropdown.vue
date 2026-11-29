<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  MeiAvatar,
  MeiCounter,
  MeiDashboardUserMenu,
  MeiDropdown,
  MeiDropdownDivider,
  MeiDropdownGroup,
  MeiDropdownItem,
  MeiDropdownPopover,
  MeiDropdownTrigger,
  MeiLinkButton,
  MeiRadioDot,
  RiAddLine,
  RiArrowDownSLine,
  RiBuildingLine,
  RiFileTextLine,
  RiFolder3Line,
  RiLogoutBoxRLine,
  RiMessage2Line,
  RiPencilLine,
  RiSettings3Line,
  RiShuffleLine,
  RiUserLine,
  toast,
} from '@mei/ui';

const model = ref('均衡');
const range = ref('week');

// 模型选择器：单选行 + 行尾的圆点
const MODELS = ['GPT-5.6', 'GPT-5.6 Mini', 'Claude 5', 'DeepSeek V4', 'Qwen Max'];
const picked = ref('GPT-5.6');
const pickedOpen = ref(false);

// 时间范围：值与显示文字分开
const RANGES = [
  { id: 'day', label: '每天' },
  { id: 'week', label: '每周' },
  { id: 'month', label: '每月' },
];
const rangeLabel = computed(() => RANGES.find((entry) => entry.id === range.value)?.label ?? '');

// 团队菜单：头部、带计数的分组行、页脚
const teamOpen = ref(false);
const COMPANY = [
  { label: '公司设置', icon: RiSettings3Line },
  { label: '账单', icon: RiBuildingLine },
];
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">分组操作</h2>
      <div class="flex min-h-[340px] flex-wrap items-start justify-center gap-24 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-16">
        <MeiDropdown default-open>
          <MeiDropdownTrigger
            class="inline-flex items-center gap-1 rounded-2lg border border-border-button-default bg-background-primary-default px-3 py-2 text-body-medium text-text-primary shadow-xs"
          >
            操作 <RiArrowDownSLine class="size-4 text-foreground-icon-secondary" />
          </MeiDropdownTrigger>
          <MeiDropdownPopover aria-label="操作" placement="bottom start">
            <template #default="{ close }">
              <MeiDropdownGroup label="新建">
                <MeiDropdownItem @select="close"><RiAddLine class="size-5 shrink-0 text-foreground-icon-secondary" /><span class="text-body-medium text-text-primary">新建任务</span></MeiDropdownItem>
                <MeiDropdownItem @select="close"><RiFileTextLine class="size-5 shrink-0 text-foreground-icon-secondary" /><span class="text-body-medium text-text-primary">新建文档</span></MeiDropdownItem>
              </MeiDropdownGroup>
              <MeiDropdownDivider />
              <MeiDropdownGroup label="插件">
                <MeiDropdownItem @select="close"><RiFolder3Line class="size-5 shrink-0 text-foreground-icon-secondary" /><span class="flex-1 text-body-medium text-text-primary">移动到文件夹</span><span class="text-caption-1-medium text-text-tertiary">⌘⇧M</span></MeiDropdownItem>
                <MeiDropdownItem @select="close"><RiUserLine class="size-5 shrink-0 text-foreground-icon-secondary" /><span class="text-body-medium text-text-primary">分配负责人</span></MeiDropdownItem>
              </MeiDropdownGroup>
            </template>
          </MeiDropdownPopover>
        </MeiDropdown>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">紧凑面板与选中行</h2>
      <div class="flex min-h-[300px] flex-wrap items-start justify-center gap-24 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-16">
        <MeiDropdown default-open>
          <MeiDropdownTrigger
            class="inline-flex items-center gap-1 rounded-2lg border border-border-button-default bg-background-primary-default px-3 py-2 text-body-medium text-text-primary shadow-xs"
          >
            模型：{{ model }} <RiArrowDownSLine class="size-4 text-foreground-icon-secondary" />
          </MeiDropdownTrigger>
          <MeiDropdownPopover aria-label="模型" variant="compact" placement="bottom start">
            <MeiDropdownItem v-for="name in ['快速', '均衡', '高质量']" :key="name" :selected="model === name" @select="model = name">
              <span class="truncate text-body-medium text-text-primary">{{ name }}</span>
            </MeiDropdownItem>
          </MeiDropdownPopover>
        </MeiDropdown>

        <MeiDropdown default-open>
          <MeiDropdownTrigger
            class="inline-flex items-center gap-1 rounded-2lg border border-border-button-default bg-background-primary-default px-3 py-2 text-body-medium text-text-primary shadow-xs"
          >
            时间范围：{{ rangeLabel }} <RiArrowDownSLine class="size-4 text-foreground-icon-secondary" />
          </MeiDropdownTrigger>
          <MeiDropdownPopover aria-label="时间范围" placement="bottom end">
            <MeiDropdownGroup>
              <MeiDropdownItem v-for="entry in RANGES" :key="entry.id" :selected="range === entry.id" @select="range = entry.id">
                <span class="text-body-medium text-text-primary">{{ entry.label }}</span>
              </MeiDropdownItem>
            </MeiDropdownGroup>
            <MeiDropdownDivider />
            <MeiDropdownGroup>
              <MeiDropdownItem><RiPencilLine class="size-5 shrink-0 text-foreground-icon-secondary" /><span class="text-body-medium text-text-primary">重命名</span></MeiDropdownItem>
              <MeiDropdownItem><RiShuffleLine class="size-5 shrink-0 text-foreground-icon-secondary" /><span class="text-body-medium text-text-primary">随机</span></MeiDropdownItem>
              <MeiDropdownItem><RiSettings3Line class="size-5 shrink-0 text-foreground-icon-secondary" /><span class="text-body-medium text-text-primary">设置</span></MeiDropdownItem>
            </MeiDropdownGroup>
          </MeiDropdownPopover>
        </MeiDropdown>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">模型选择器</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">单选的一组行：选中的行加底色，行尾再画一个圆点（和单选框的圆点是同一个组件）。选中后菜单关上。</p>
      <div class="flex min-h-[320px] flex-wrap items-start justify-center gap-24 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-16">
        <MeiDropdown v-model:is-open="pickedOpen">
          <MeiDropdownTrigger
            class="inline-flex items-center gap-1 rounded-2lg border border-border-button-default bg-background-primary-default px-3 py-2 text-body-medium text-text-primary shadow-xs"
          >
            {{ picked }}
            <RiArrowDownSLine class="size-4 text-foreground-icon-secondary" :class="pickedOpen && 'rotate-180'" />
          </MeiDropdownTrigger>
          <MeiDropdownPopover aria-label="模型" placement="bottom start">
            <MeiDropdownGroup label="模型">
              <div role="radiogroup" aria-label="模型" class="flex w-full flex-col gap-1">
                <MeiDropdownItem
                  v-for="name in MODELS"
                  :key="name"
                  :selected="name === picked"
                  class="justify-between gap-2.5"
                  @select="picked = name"
                >
                  <span class="truncate text-body-medium text-text-primary">{{ name }}</span>
                  <MeiRadioDot :selected="name === picked" />
                </MeiDropdownItem>
              </div>
            </MeiDropdownGroup>
          </MeiDropdownPopover>
        </MeiDropdown>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">团队菜单</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">一个面板里放三样东西：头部（团队卡片）、带计数的分组行、页脚（退出登录）。</p>
      <div class="flex min-h-[360px] flex-wrap items-start justify-center gap-24 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-16">
        <MeiDropdown v-model:is-open="teamOpen">
          <MeiDropdownTrigger
            aria-label="星河团队"
            class="flex items-center gap-2 rounded-2lg border border-border-button-default bg-background-primary-default p-1.5 pe-2 text-start shadow-xs"
          >
            <MeiAvatar size="md" color="blue" initials="星" />
            <span class="flex min-w-0 flex-col">
              <span class="truncate text-body-medium text-text-primary">星河团队</span>
              <span class="truncate text-caption-1-regular text-text-tertiary">hi@xinghe.com</span>
            </span>
            <RiArrowDownSLine class="size-4 shrink-0 text-foreground-icon-secondary" :class="teamOpen && 'rotate-180'" />
          </MeiDropdownTrigger>
          <MeiDropdownPopover aria-label="星河团队菜单" class="w-[265px]" dialog-class-name="gap-[7px]">
            <template #default="{ close }">
              <div class="flex items-center gap-2 px-2 pt-1">
                <MeiAvatar size="md" color="blue" initials="星" />
                <span class="flex min-w-0 flex-col">
                  <span class="truncate text-body-medium text-text-primary">星河团队</span>
                  <span class="truncate text-caption-1-regular text-text-tertiary">hi@xinghe.com</span>
                </span>
              </div>
              <MeiDropdownGroup>
                <MeiDropdownItem @select="close">
                  <span class="flex min-w-0 flex-1 items-center gap-2">
                    <RiMessage2Line class="size-5 text-foreground-icon-secondary" aria-hidden="true" />
                    <span class="truncate text-body-medium text-text-primary">消息</span>
                  </span>
                  <MeiCounter color="neutral" class="bg-team-menu-count-background text-team-menu-count-foreground">94</MeiCounter>
                </MeiDropdownItem>
                <MeiDropdownItem @select="close">
                  <span class="flex min-w-0 flex-1 items-center gap-2">
                    <RiUserLine class="size-5 text-foreground-icon-secondary" aria-hidden="true" />
                    <span class="truncate text-body-medium text-text-primary">成员</span>
                  </span>
                  <MeiCounter color="neutral" class="bg-team-menu-count-background text-team-menu-count-foreground">12</MeiCounter>
                </MeiDropdownItem>
              </MeiDropdownGroup>
              <MeiDropdownDivider />
              <MeiDropdownGroup label="公司">
                <MeiDropdownItem v-for="entry in COMPANY" :key="entry.label" @select="close">
                  <span class="flex min-w-0 flex-1 items-center gap-2">
                    <component :is="entry.icon" class="size-5 text-foreground-icon-secondary" aria-hidden="true" />
                    <span class="truncate text-body-medium text-text-primary">{{ entry.label }}</span>
                  </span>
                </MeiDropdownItem>
              </MeiDropdownGroup>
              <MeiDropdownDivider />
              <MeiDropdownItem @select="close">
                <span class="flex min-w-0 flex-1 items-center gap-2">
                  <RiLogoutBoxRLine class="size-5 text-foreground-icon-secondary" aria-hidden="true" />
                  <span class="truncate text-body-medium text-text-primary">退出登录</span>
                </span>
              </MeiDropdownItem>
            </template>
          </MeiDropdownPopover>
        </MeiDropdown>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">账户菜单</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">侧边栏底部那个账户菜单，本身就是一个下拉：头像是触发器，面板里是个人资料、语言和退出登录。</p>
      <div class="flex min-h-[220px] flex-wrap items-center justify-center gap-16 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-[260px] rounded-2xl border border-border-button-default p-2"><MeiDashboardUserMenu /></div>
        <div class="w-[92px] rounded-2xl border border-border-button-default p-2"><MeiDashboardUserMenu collapsed /></div>
        <MeiLinkButton @click="toast('账户菜单在侧边栏演示页里有完整用法', { duration: 1600 })">侧边栏演示页</MeiLinkButton>
      </div>
    </section>
  </div>
</template>

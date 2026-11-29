<script setup lang="ts">
import {
  MeiButton,
  MeiButtonLink,
  MeiButtonGroup,
  MeiButtonGroupItem,
  MeiCloseButton,
  MeiIconButton,
  MeiIconLinkButton,
  MeiLinkButton,
  RiAddLine,
  RiArrowRightLine,
  RiNotification3Line,
} from '@mei/ui';
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">变体</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiButton variant="primary">主要</MeiButton>
        <MeiButton variant="secondary">次要</MeiButton>
        <MeiButton variant="ghost">幽灵</MeiButton>
        <MeiButton variant="danger">危险</MeiButton>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiButton size="medium">中</MeiButton>
        <MeiButton size="small">小</MeiButton>
        <MeiButton size="xs">特小</MeiButton>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">图标</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiButton :leading-icon="RiAddLine">新建项目</MeiButton>
        <MeiButton :trailing-icon="RiArrowRightLine">继续</MeiButton>
        <MeiButton icon-only :leading-icon="RiAddLine" aria-label="新建" />
        <MeiButton variant="secondary" size="small" :leading-icon="RiAddLine" :trailing-icon="RiArrowRightLine">小</MeiButton>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">禁用</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiButton disabled>主要</MeiButton>
        <MeiButton variant="secondary" disabled>次要</MeiButton>
        <MeiButton variant="ghost" disabled>幽灵</MeiButton>
        <MeiButton variant="danger" disabled>危险</MeiButton>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">同族组件</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiButtonLink href="#/button" :trailing-icon="RiArrowRightLine">链接按钮</MeiButtonLink>
        <MeiIconButton :icon="RiNotification3Line" aria-label="通知" />
        <MeiIconButton :icon="RiNotification3Line" size="small" aria-label="通知" />
        <MeiIconLinkButton href="#/button" :icon="RiNotification3Line" aria-label="通知" />
        <MeiCloseButton aria-label="关闭" />
        <MeiCloseButton size="md" aria-label="关闭" />
        <MeiLinkButton :trailing-icon="RiArrowRightLine">了解更多</MeiLinkButton>
        <MeiLinkButton variant="secondary" href="#/button">文档</MeiLinkButton>
        <MeiButtonGroup aria-label="对齐">
          <MeiButtonGroupItem :leading-icon="RiAddLine" selected>左对齐</MeiButtonGroupItem>
          <MeiButtonGroupItem>居中</MeiButtonGroupItem>
        </MeiButtonGroup>
        <MeiButtonGroup aria-label="缩放" size="small">
          <MeiButtonGroupItem icon-only :leading-icon="RiAddLine" aria-label="放大" />
          <MeiButtonGroupItem>100%</MeiButtonGroupItem>
        </MeiButtonGroup>
      </div>
    </section>
  </div>
</template>

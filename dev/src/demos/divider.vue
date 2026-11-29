<script setup lang="ts">
import { MeiAvatar, MeiButton, MeiButtonGroup, MeiButtonGroupItem, MeiChip, MeiDivider, RiAddLine, RiArrowDownLine, RiArrowUpLine } from '@mei/ui';
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[220px] flex-col gap-5">
          <MeiDivider />
          <MeiDivider>或</MeiDivider>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">变体</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[320px] flex-col gap-5">
          <MeiDivider>单线</MeiDivider>
          <MeiDivider variant="double">双线</MeiDivider>
          <MeiDivider variant="fill">背景填充</MeiDivider>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">对齐</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[320px] flex-col gap-5">
          <MeiDivider align="start">起始侧</MeiDivider>
          <MeiDivider align="center">居中</MeiDivider>
          <MeiDivider align="end">结束侧</MeiDivider>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">图标、标签、按钮和头像</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[360px] flex-col gap-5">
          <MeiDivider>
            <RiAddLine class="size-5 text-foreground-icon-secondary" aria-hidden="true" />
          </MeiDivider>
          <MeiDivider>
            <MeiChip color="neutral">新</MeiChip>
          </MeiDivider>
          <MeiDivider>
            <MeiButton variant="secondary" size="small">按钮</MeiButton>
          </MeiDivider>
          <MeiDivider>
            <MeiButtonGroup size="small" aria-label="移动项目">
              <MeiButtonGroupItem size="small" aria-label="下移"><RiArrowDownLine class="size-5" aria-hidden="true" /></MeiButtonGroupItem>
              <MeiButtonGroupItem size="small" aria-label="在中间添加"><RiAddLine class="size-5" aria-hidden="true" /></MeiButtonGroupItem>
              <MeiButtonGroupItem size="small" aria-label="上移"><RiArrowUpLine class="size-5" aria-hidden="true" /></MeiButtonGroupItem>
            </MeiButtonGroup>
          </MeiDivider>
          <MeiDivider>
            <div class="flex items-center">
              <MeiAvatar size="md" src="/avatars/aspen-lubin.webp" alt="艾斯彭·卢宾" class="ring-2 ring-background-primary-default" />
              <MeiAvatar size="md" src="/avatars/john-clarkson.webp" alt="约翰·克拉克森" class="-ms-2 ring-2 ring-background-primary-default" />
              <MeiAvatar size="md" src="/avatars/livia-saris.webp" alt="莉维娅·萨里斯" class="-ms-2 ring-2 ring-background-primary-default" />
            </div>
          </MeiDivider>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">无内容</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[320px] flex-col gap-6">
          <MeiDivider aria-label="分节线" />
          <MeiDivider variant="double" aria-label="分节线" />
          <MeiDivider variant="fill" aria-label="分节线" />
        </div>
      </div>
    </section>
  </div>
</template>

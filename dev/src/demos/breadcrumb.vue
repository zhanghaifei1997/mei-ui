<script setup lang="ts">
import { ref } from 'vue';
import { MeiBreadcrumb, MeiBreadcrumbItem, RiFileTextLine, RiFolder3Line, RiHome5Line, RiSettings3Line, RiUserLine } from '@mei/ui';

const trails = [
  ['首页', '团队', '账单'],
  ['组件库', '图表', '收入'],
];

const pressed = ref('—');
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col items-start gap-2">
          <MeiBreadcrumb v-for="trail in trails" :key="trail[0]">
            <MeiBreadcrumbItem href="#/breadcrumb">{{ trail[0] }}</MeiBreadcrumbItem>
            <MeiBreadcrumbItem href="#/breadcrumb">{{ trail[1] }}</MeiBreadcrumbItem>
            <MeiBreadcrumbItem current>{{ trail[2] }}</MeiBreadcrumbItem>
          </MeiBreadcrumb>
          <MeiBreadcrumb>
            <MeiBreadcrumbItem href="#/breadcrumb" :icon="RiHome5Line">首页</MeiBreadcrumbItem>
            <MeiBreadcrumbItem href="#/breadcrumb" :icon="RiSettings3Line">设置</MeiBreadcrumbItem>
            <MeiBreadcrumbItem current :icon="RiUserLine">个人资料</MeiBreadcrumbItem>
          </MeiBreadcrumb>
          <MeiBreadcrumb>
            <MeiBreadcrumbItem href="#/breadcrumb" :icon="RiFolder3Line">文件</MeiBreadcrumbItem>
            <MeiBreadcrumbItem href="#/breadcrumb" :icon="RiFolder3Line">设计</MeiBreadcrumbItem>
            <MeiBreadcrumbItem current :icon="RiFileTextLine">简报</MeiBreadcrumbItem>
          </MeiBreadcrumb>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">三种形态</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiBreadcrumb aria-label="链接">
          <MeiBreadcrumbItem href="#/breadcrumb">首页</MeiBreadcrumbItem>
          <MeiBreadcrumbItem href="#/breadcrumb">链接</MeiBreadcrumbItem>
          <MeiBreadcrumbItem current>当前页</MeiBreadcrumbItem>
        </MeiBreadcrumb>
        <MeiBreadcrumb aria-label="按钮">
          <MeiBreadcrumbItem href="#/breadcrumb">首页</MeiBreadcrumbItem>
          <MeiBreadcrumbItem @click="pressed = '按钮'">按钮</MeiBreadcrumbItem>
          <MeiBreadcrumbItem current>当前页</MeiBreadcrumbItem>
        </MeiBreadcrumb>
        <span class="text-caption-1-medium text-text-tertiary">上次点击：{{ pressed }}</span>
      </div>
    </section>
  </div>
</template>

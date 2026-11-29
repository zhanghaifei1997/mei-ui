<script setup lang="ts">
import { MeiAvatar, MeiBreadcrumb, MeiBreadcrumbItem, RiHomeLine } from '@mei/ui';

// 目录页的叠放头像组（和原站目录卡片一致）
const people = [
  { src: '/avatars/john-clarkson.webp', alt: '约翰·克拉克森', initials: undefined },
  { src: '/avatars/aspen-lubin.webp', alt: '艾斯彭·卢宾', initials: undefined },
  { src: '/avatars/kianna-vaccaro.webp', alt: '琪安娜·瓦卡罗', initials: undefined },
  { src: undefined, alt: '梅尔特坎·埃斯梅尔古尔', initials: 'M' },
];

const sizes = [
  { size: 'xs', label: '20px' },
  { size: 'sm', label: '24px' },
  { size: 'md', label: '32px' },
  { size: 'lg', label: '36px' },
] as const;

const colors = [
  { color: 'neutral', initials: 'M', label: '中性底色' },
  { color: 'blue', initials: 'B', label: '蓝色浅底' },
  { color: 'lime', initials: 'L', label: '青柠色浅底' },
  { color: 'pink', initials: 'P', label: '粉色浅底' },
] as const;

const photos = [
  { src: '/avatars/livia-saris.webp', alt: '莉维娅·萨里斯' },
  { src: '/avatars/jaydon-aminoff.webp', alt: '杰登·阿米诺夫' },
  { src: '/avatars/maria-lubin.webp', alt: '玛丽亚·卢宾' },
  { src: '/avatars/michael-ekstrom.webp', alt: '迈克尔·埃克斯特伦' },
];
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="group flex items-center">
          <div
            v-for="(person, index) in people"
            :key="person.alt"
            class="rounded-full ring-2 ring-background-primary-default transition-[translate,scale] duration-[450ms] ease-[cubic-bezier(.22,1,.36,1)] sm:group-hover:-translate-y-1 sm:group-hover:scale-105"
            :class="[
              index > 0 && '-ml-3',
              index === 0 && 'sm:group-hover:-translate-x-[27px]',
              index === 1 && 'sm:group-hover:-translate-x-[9px]',
              index === 2 && 'sm:group-hover:translate-x-[9px]',
              index === 3 && 'sm:group-hover:translate-x-[27px]',
            ]"
            :style="{ transitionDelay: `${index * 60}ms` }"
          >
            <MeiAvatar size="lg" color="blue" :src="person.src" :initials="person.initials" :alt="person.alt" />
          </div>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸</h2>
      <div class="flex min-h-52 flex-wrap items-end justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div v-for="item in sizes" :key="item.size" class="flex flex-col items-center gap-2">
          <MeiAvatar :size="item.size" initials="M" />
          <span class="text-caption-1-medium text-text-tertiary">{{ item.label }}</span>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">初始色调</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div v-for="item in colors" :key="item.color" class="flex flex-col items-center gap-2">
          <MeiAvatar size="lg" :color="item.color" :initials="item.initials" />
          <span class="text-caption-1-medium text-text-tertiary">{{ item.label }}</span>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">照片</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiAvatar v-for="photo in photos" :key="photo.src" size="lg" :src="photo.src" :alt="photo.alt" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">在面包屑里</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiBreadcrumb aria-label="团队">
          <MeiBreadcrumbItem href="#/avatar">
            <MeiAvatar size="xs" color="blue" initials="星" />
            星河团队
          </MeiBreadcrumbItem>
          <MeiBreadcrumbItem current :icon="RiHomeLine">首页</MeiBreadcrumbItem>
        </MeiBreadcrumb>
      </div>
    </section>
  </div>
</template>

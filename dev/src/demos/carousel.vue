<script setup lang="ts">
import { MeiCarousel, MeiCarouselItem } from '@mei/ui';

const slides = ['kitchen', 'space-squid', 'sunrise'];
const all = ['kitchen', 'space-squid', 'sunrise', 'floral', 'seafood', 'shark-collage'];
/** 每张图的无障碍说明 */
const CAPTIONS: Record<string, string> = {
  kitchen: '厨房',
  'space-squid': '太空里的乌贼',
  sunrise: '日出',
  floral: '花卉',
  seafood: '海鲜',
  'shark-collage': '鲨鱼拼贴',
};
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[240px]">
          <MeiCarousel aria-label="预览" :show-arrows="false">
            <MeiCarouselItem v-for="name in slides" :key="name">
              <img :src="`/carousel/${name}.webp`" alt="" class="h-[110px] w-full rounded-2lg object-cover" />
            </MeiCarouselItem>
          </MeiCarousel>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">默认：每屏一张</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiCarousel aria-label="图片画廊" class="w-full max-w-[480px]">
          <MeiCarouselItem v-for="name in slides" :key="name">
            <img :src="`/carousel/${name}.webp`" :alt="CAPTIONS[name]" class="h-[220px] w-full rounded-3xl object-cover" />
          </MeiCarouselItem>
        </MeiCarousel>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">卡片宽度</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiCarousel aria-label="露出相邻卡片" class="w-full max-w-[480px]">
          <MeiCarouselItem v-for="name in all" :key="name" class="w-[85%]">
            <img :src="`/carousel/${name}.webp`" :alt="CAPTIONS[name]" class="h-[180px] w-full rounded-3xl object-cover" />
          </MeiCarouselItem>
        </MeiCarousel>
        <MeiCarousel aria-label="混合宽度" class="w-full max-w-[480px]">
          <MeiCarouselItem v-for="name in all" :key="name" class="w-[220px]">
            <img :src="`/carousel/${name}.webp`" :alt="CAPTIONS[name]" class="h-[140px] w-full rounded-2lg object-cover" />
          </MeiCarouselItem>
        </MeiCarousel>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">对齐和控制</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiCarousel aria-label="居中对齐" align="center" :gap="24" class="w-full max-w-[480px]">
          <MeiCarouselItem v-for="name in all" :key="name" class="w-[70%]">
            <img :src="`/carousel/${name}.webp`" :alt="CAPTIONS[name]" class="h-[160px] w-full rounded-3xl object-cover" />
          </MeiCarouselItem>
        </MeiCarousel>
        <MeiCarousel aria-label="纯轨道" :show-arrows="false" :show-dots="false" class="w-full max-w-[480px]">
          <MeiCarouselItem v-for="name in all" :key="name" class="w-[140px]">
            <img :src="`/carousel/${name}.webp`" :alt="CAPTIONS[name]" class="h-[100px] w-full rounded-2lg object-cover" />
          </MeiCarouselItem>
        </MeiCarousel>
      </div>
    </section>
  </div>
</template>

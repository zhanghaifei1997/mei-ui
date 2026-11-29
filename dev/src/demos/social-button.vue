<script setup lang="ts">
import { MeiButton, MeiSocialButton, RiShieldKeyholeLine, SOCIAL_PROVIDERS, type SocialBrand } from '@mei/ui';

const brands = Object.keys(SOCIAL_PROVIDERS) as SocialBrand[];
const last = ref('—');
const signed = (brand: string) => {
  last.value = brand;
};
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[230px] flex-col gap-2">
          <MeiSocialButton brand="google" size="small" appearance="white" full-width />
          <MeiSocialButton brand="apple" size="small" appearance="white" full-width />
          <MeiSocialButton brand="github" size="small" appearance="white" full-width />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">外观</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiSocialButton brand="google" appearance="colorful" />
        <MeiSocialButton brand="google" appearance="black" />
        <MeiSocialButton brand="google" appearance="white" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiSocialButton brand="slack" size="medium" appearance="white" />
        <MeiSocialButton brand="slack" size="small" appearance="white" />
        <div class="w-[360px]"><MeiSocialButton brand="slack" appearance="white" full-width /></div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">仅图标</h2>
      <div class="flex min-h-52 items-center justify-center gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiSocialButton brand="google" appearance="white" icon-only />
        <MeiSocialButton brand="apple" appearance="white" icon-only />
        <MeiSocialButton brand="github" appearance="white" icon-only />
        <MeiSocialButton brand="slack" appearance="black" icon-only size="small" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">定制品牌</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiSocialButton brand="custom" :config="{ icon: RiShieldKeyholeLine, label: 'Okta SSO', color: '#0f172a' }" />
        <MeiSocialButton brand="custom" :config="{ icon: RiShieldKeyholeLine }" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">标签</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiSocialButton brand="google" appearance="white" />
        <MeiSocialButton brand="google" appearance="white">使用 Google 注册</MeiSocialButton>
        <MeiSocialButton brand="google" appearance="white">登录</MeiSocialButton>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">按钮和链接</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-wrap items-center justify-center gap-4">
          <!-- 发起 OAuth 登录是一次跳转，所以传 href 时渲染为链接 -->
          <MeiSocialButton brand="github" appearance="white" href="#/social-button" />
          <MeiSocialButton brand="github" appearance="white" @click="signed('github')" />
          <MeiButton variant="secondary" @click="signed('普通按钮')">旁边的 MeiUI 按钮</MeiButton>
        </div>
        <p class="text-caption-1-medium text-text-tertiary">上次点击：{{ last }}</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">全部品牌</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="grid w-full max-w-[820px] grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <MeiSocialButton v-for="brand in brands" :key="brand" :brand="brand" size="small" appearance="white" full-width />
        </div>
        <div class="flex flex-wrap items-center justify-center gap-2">
          <MeiSocialButton v-for="brand in brands" :key="brand" :brand="brand" appearance="colorful" icon-only />
        </div>
      </div>
    </section>
  </div>
</template>

<script lang="ts">
import { ref } from 'vue';
</script>

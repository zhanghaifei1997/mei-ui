<script setup lang="ts">
import { ref } from 'vue';
import { MeiAuthCard, MeiAuthMediaCarousel, type AuthMediaSlide } from '@mei/ui';

// 与艺术品分开：原站文档写的是 /art/*.webp，实际渲染用的是 /carousel/ 下的四张图（MIT 仓库自带）
const slides: AuthMediaSlide[] = [
  { src: '/carousel/floral.webp' },
  { src: '/carousel/shark-collage.webp' },
  { src: '/carousel/space-squid.webp' },
  { src: '/carousel/sunrise.webp' },
];

// 带标志：logo 插槽里放任意内容
const email = ref('mei@example.com');

// 接线：表单是非受控的，提交时拿到它的 FormData
const lastSubmit = ref('（尚未提交）');
const lastProvider = ref('（尚未点击）');
const lastCode = ref('（尚未填满）');
const onSubmit = (data: FormData) => {
  lastSubmit.value = JSON.stringify(Object.fromEntries(data));
};
const onProvider = (provider: string) => {
  lastProvider.value = provider;
};
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">布局</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <!-- 堆叠：表单下方是带文字的整宽按钮 -->
        <div class="flex w-full flex-col items-center">
          <p class="mb-3 self-start text-caption-1-medium text-text-tertiary">layout="stacked"（默认）</p>
          <MeiAuthCard layout="stacked" :providers="['google', 'apple', 'github']" :heading-level="3" />
        </div>

        <!-- 行内：表单下方是只有图标的方块按钮 -->
        <div class="flex w-full flex-col items-center">
          <p class="mb-3 self-start text-caption-1-medium text-text-tertiary">layout="inline"——六个供应商折成两行而不是溢出</p>
          <MeiAuthCard layout="inline" :providers="['google', 'apple', 'github', 'x', 'figma', 'slack']" :heading-level="3" />
        </div>

        <!-- 网格：只有图标的按钮铺满等宽的几列 -->
        <div class="flex w-full flex-col items-center">
          <p class="mb-3 self-start text-caption-1-medium text-text-tertiary">layout="grid"</p>
          <MeiAuthCard layout="grid" :providers="['apple', 'google', 'figma']" :heading-level="3" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">与艺术品分开</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiAuthCard
          mode="signup"
          layout="grid"
          centered
          confirm-password
          :providers="['apple', 'google', 'figma']"
          footnote="点击继续即表示你同意我们的服务条款和隐私政策。"
          :heading-level="3"
        >
          <template #media>
            <MeiAuthMediaCarousel :slides="slides" />
          </template>
        </MeiAuthCard>

        <!-- 放什么都可以——一张图、一段视频、一个渐变 -->
        <MeiAuthCard mode="signin" :heading-level="3">
          <template #media>
            <img src="/carousel/seafood.webp" alt="" class="size-full object-cover" />
          </template>
        </MeiAuthCard>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">带标志</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <!-- logo 插槽放的是你的标志，卡片不拥有任何图片 -->
        <MeiAuthCard centered title="登录 MeiUI Pro" description="你的许可证可以解锁全部 Pro 组件和模板。" :heading-level="3">
          <template #logo>
            <span class="flex size-10 items-center justify-center rounded-2lg bg-linear-to-b from-accent-500 to-accent-600 text-title-3-semibold text-text-white">M</span>
          </template>
        </MeiAuthCard>

        <!-- 关掉 centered 就是左对齐 -->
        <MeiAuthCard mode="signup" :heading-level="3">
          <template #logo>
            <span class="flex size-10 items-center justify-center rounded-2lg bg-linear-to-b from-accent-500 to-accent-600 text-title-3-semibold text-text-white">M</span>
          </template>
        </MeiAuthCard>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">登录并注册</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiAuthCard mode="signin" :heading-level="3" />
        <!-- 多一个姓名字段和一行条款 -->
        <MeiAuthCard mode="signup" :heading-level="3" />
        <MeiAuthCard mode="signup" confirm-password :heading-level="3" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">验证码</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiAuthCard
          mode="verify"
          email="mei@example.com"
          :code-length="6"
          :heading-level="3"
          @complete="lastCode = $event"
          @resend="lastCode = '（已请求重发）'"
        />

        <!-- 四个格子而不是六个 -->
        <MeiAuthCard mode="verify" :email="email" :code-length="4" :heading-level="3" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">供应商</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <!-- 24 个社交登录品牌任选、任意排序 -->
        <MeiAuthCard :providers="['google', 'microsoft', 'okta']" :heading-level="3" />

        <!-- 只留邮箱：传一个空数组，分隔线也跟着消失 -->
        <MeiAuthCard :providers="[]" :heading-level="3" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">接线</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <!-- 表单是非受控的，提交时拿到它的 FormData -->
        <MeiAuthCard mode="signup" switch-href="#/auth-card" :heading-level="3" @submit="onSubmit" @provider="onProvider" />

        <div class="flex min-w-64 flex-1 flex-col gap-2">
          <p class="text-body-medium text-text-primary">页面这边收到的：</p>
          <dl class="flex flex-col gap-1 font-mono text-caption-1-regular text-text-secondary">
            <div><dt class="inline">@submit</dt><dd class="m-0">{{ lastSubmit }}</dd></div><!-- check-copy:ignore -->
            <div><dt class="inline">@provider</dt><dd class="m-0">{{ lastProvider }}</dd></div>
            <div><dt class="inline">@complete</dt><dd class="m-0">{{ lastCode }}</dd></div><!-- check-copy:ignore -->
          </dl>
        </div>
      </div>
    </section>
  </div>
</template>

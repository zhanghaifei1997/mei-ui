<script setup lang="ts">
import { ref } from 'vue';
import { MeiPlanArtFlame, MeiSettingsModal, MeiButton, type SettingsPage } from '@mei/ui';

// 触发模态：默认先打开一次，截图和首屏都能直接看到
const open = ref(true);
const page = ref<SettingsPage>('profile');

// 初始页面：换一个默认页再打开
const reopen = (next: SettingsPage) => {
  page.value = next;
  open.value = true;
};

// 套餐插画：带图 / 不带图（用着色器自绘的内置插画）
const withArt = ref(false);
const pages: { id: SettingsPage; label: string }[] = [
  { id: 'general', label: '通用' },
  { id: 'profile', label: '个人资料' },
  { id: 'tools', label: '工具' },
  { id: 'storage', label: '存储' },
  { id: 'marketplace', label: '插件市场（插槽）' },
];
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">打开与关闭</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiButton @click="open = true">设置</MeiButton>
        <p class="text-caption-1-medium text-text-tertiary">
          页面加载时已经打开了一次。按 Esc 键、点遮罩或右上角的关闭按钮都会关闭（触发 <code class="font-mono">@close="onClose"</code>），关闭动画播完才卸载。
        </p>
        <MeiSettingsModal :is-open="open" :plan-art-src="withArt ? '/templates/settings-plan-art.jpg' : undefined" @close="open = false">
          <!-- 可选的插件市场面板，自带固定表头和滚动区域 -->
          <template #marketplace>
            <div class="flex min-w-0 flex-1 flex-col">
              <div class="flex shrink-0 items-center justify-between px-8 pt-8 pb-3">
                <h2 class="text-title-3-medium text-text-primary">插件市场</h2>
                <button
                  type="button"
                  aria-label="关闭设置"
                  class="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-background-tertiary-default text-foreground-icon-secondary transition-colors duration-150 ease hover:bg-background-tertiary-hover"
                  @click="open = false"
                >
                  ✕
                </button>
              </div>
              <div class="min-h-0 flex-1 overflow-y-auto px-8 pb-8">
                <div class="grid grid-cols-3 gap-3">
                  <div v-for="n in 9" :key="n" class="flex h-28 flex-col justify-end rounded-2xl bg-background-secondary-default p-3">
                    <p class="text-body-medium text-text-primary">插件 {{ n }}</p>
                    <p class="text-body-2-regular text-text-secondary">来自「插件市场」插槽</p>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </MeiSettingsModal>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">初始页面</h2>
      <div class="flex min-h-52 flex-wrap items-center gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <p class="w-full text-caption-1-medium text-text-tertiary">每次打开都会回到 <code class="font-mono">default-page="general"</code> 指定的页面。</p>
        <MeiButton v-for="item in pages" :key="item.id" variant="secondary" @click="reopen(item.id)">{{ item.label }}</MeiButton>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">套餐插画</h2>
      <div class="flex min-h-52 flex-col justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-wrap items-center gap-3">
          <MeiButton variant="secondary" @click="withArt = false; reopen('general')">不传 plan-art-src（内置插画）</MeiButton>
          <MeiButton variant="secondary" @click="withArt = true; reopen('general')">plan-art-src="/templates/settings-plan-art.jpg"</MeiButton>
        </div>
        <!-- MeiPlanArtFlame 单独使用：左边是传入的插画，右边是没有图时着色器自绘的三个色块 -->
        <div class="flex flex-wrap gap-8">
          <figure class="flex flex-col gap-2">
            <div class="relative size-[277px] overflow-hidden rounded-2xl bg-background-secondary-default">
              <MeiPlanArtFlame src="/templates/settings-plan-art.jpg" class="size-full object-cover" />
            </div>
            <figcaption class="text-caption-1-medium text-text-tertiary">src="/templates/settings-plan-art.jpg"</figcaption>
          </figure>
          <figure class="flex flex-col gap-2">
            <div class="relative size-[277px] overflow-hidden rounded-2xl bg-background-secondary-default">
              <MeiPlanArtFlame class="size-full object-cover" />
            </div>
            <figcaption class="text-caption-1-medium text-text-tertiary">不传时：内置的令牌色块。鼠标移到图上会加剧燃烧</figcaption>
          </figure>
        </div>
      </div>
    </section>
  </div>
</template>

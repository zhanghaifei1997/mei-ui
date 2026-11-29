<script setup lang="ts">
import { ref } from 'vue';
import { MeiButton, MeiInput, RiMailLine, RiSearchLine } from '@mei/ui';

const email = ref('');
const query = ref('');
const phone = ref('');
// 错误消息：必填 + 自定义校验
const name = ref('');
const nameError = ref<string | null>(null);
const validateName = (value: string) => {
  if (!value.trim()) return '请输入姓名。';
  if (value.trim().length < 3) return '至少输入 3 个字符。';
  nameError.value = null;
  return true;
};
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">基础</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[250px] flex-col gap-3">
          <MeiInput v-model="email" placeholder="you@company.com" :leading-icon="RiMailLine" />
          <MeiInput v-model="query" placeholder="搜索" :leading-icon="RiSearchLine" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">标签与提示</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-[250px]">
          <MeiInput v-model="email" type="email" label="邮箱" placeholder="请输入邮箱" is-required tooltip hint="我们不会把它透露给任何人。" :leading-icon="RiMailLine" />
        </div>
        <div class="w-[250px]">
          <MeiInput v-model="query" label="搜索" hint="按 Enter 键开始搜索。" :trailing-icon="RiSearchLine" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiInput placeholder="中（36px）" />
        <MeiInput size="small" placeholder="小（32px）" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">状态</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiInput model-value="禁用" is-disabled />
        <MeiInput model-value="只读" is-read-only />
        <MeiInput v-model="email" placeholder="聚焦态" field-class-name="ring-border-button-active" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">错误消息</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-[250px]">
          <MeiInput v-model="name" label="姓名" placeholder="你的姓名" :validate="validateName" :error-message="nameError ?? '请输入有效的姓名。'" />
        </div>
        <div class="w-[250px]">
          <MeiInput model-value="xiaoyu@company" type="email" label="邮箱" is-invalid error-message="请输入有效的邮箱地址。" :trailing-icon="RiMailLine" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">电话号码</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-[250px]">
          <MeiInput v-model="phone" type="tel" label="手机号" placeholder="139 0000 0000">
            <template #leadingAddon>
              <MeiButton size="xs" variant="secondary">+86</MeiButton>
            </template>
          </MeiInput>
        </div>
      </div>
    </section>
  </div>
</template>

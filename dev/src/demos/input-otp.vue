<script setup lang="ts">
import { ref } from 'vue';
import { MeiInputOtp } from '@mei/ui';

const code = ref('');
const completed = ref('—');
const onVerify = (value: string) => {
  completed.value = value;
};
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">受控值</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiInputOtp v-model="code" aria-label="验证码" @complete="onVerify" />
        <p class="text-caption-1-medium text-text-tertiary">值：{{ code || '（空）' }} · 上次填满：{{ completed }}</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">长度、分组和状态</h2>
      <div class="flex min-h-52 flex-col flex-wrap items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col items-center gap-2">
          <MeiInputOtp :length="4" aria-label="四位密码" />
          <span class="text-caption-1-medium text-text-tertiary">四个格子</span>
        </div>
        <div class="flex flex-col items-center gap-2">
          <MeiInputOtp :group-every="3" aria-label="验证码" />
          <span class="text-caption-1-medium text-text-tertiary">分组：000 000</span>
        </div>
        <div class="flex flex-wrap items-center gap-8">
          <MeiInputOtp is-invalid default-value="12" aria-label="验证码" />
          <MeiInputOtp is-disabled default-value="1234" aria-label="验证码" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">粘贴和自动填充</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiInputOtp :length="6" aria-label="验证码" />
        <p class="max-w-[420px] text-center text-caption-1-medium text-text-tertiary">
          试着把一串数字粘贴进任意一个格子：会从光标处依次往后填；每个格子都带 autocomplete="one-time-code"，系统自动填充会一次写满。
        </p>
      </div>
    </section>
  </div>
</template>

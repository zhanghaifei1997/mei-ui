<script setup lang="ts">
import { ref } from 'vue';
import { MeiStarterLoginPage, toast } from '@mei/ui';

// 移植自 BoardUI 免费层的 app/login/page.tsx（MIT）：居中的 AuthCard。表单和第三方按钮接到宿主自己的登录逻辑。
// 默认的「注册」链接指向 `${base}/signup`；演示站里直接指向注册页的演示。
const last = ref('（尚未提交）');
const provider = ref('（尚未点击）');
const onSubmit = (data: FormData) => {
  last.value = JSON.stringify(Object.fromEntries(data));
};
const onProvider = (name: string) => {
  provider.value = name;
  toast(`第三方登录：${name}`, { duration: 1200 });
};
</script>

<template>
  <div>
    <MeiStarterLoginPage contained base="/starter" switch-href="#/starter-signup" @submit="onSubmit" @provider="onProvider" />
    <p class="mt-2 text-caption-1-medium text-text-tertiary">
      提交：{{ last }} · 第三方：{{ provider }} · 不传 <code class="font-mono">switch-href="#/starter-signup"</code> 时链到 <code class="font-mono">/starter/signup</code>
    </p>
  </div>
</template>

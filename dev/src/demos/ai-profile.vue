<script setup lang="ts">
import { ref } from 'vue';
import { MeiAiProfile, toast } from '@mei/ui';
import { aiTemplateNav } from '../template-nav';

// 原创实现：对标 BoardUI Pro 的 AI Profile，未使用其源码。没有页头：资料卡直接居中，手机上菜单按钮浮在左上角。
const last = ref('（还没操作）');
const say = (what: string) => {
  last.value = what;
  toast(what, { duration: 1600 });
};
</script>

<template>
  <div>
    <MeiAiProfile :nav-items="aiTemplateNav" @share="say('分享')" @edit="say('编辑资料')" />
    <p class="mt-4 text-center text-caption-1-regular text-text-tertiary">最近操作：{{ last }}</p>
  </div>
</template>

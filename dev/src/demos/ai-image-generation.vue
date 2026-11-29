<script setup lang="ts">
import { computed, ref } from 'vue';
import { AI_IMAGE_GENERATIONS, MeiAiImageGeneration, aiPlaceholderArt, toast, type AiGeneration, type ComposerSubmit } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 AI Image Generation，未使用其源码。
// 新图放在最前面，列表的第一张是正在生成的那张：先只有提示词（画布上起波纹、倒数），倒数结束（ready）才把图交过去，由羽化遮罩揭开。
const seed = ref(40);
const extra = ref<AiGeneration[]>([]);
const generations = computed(() => [...extra.value, ...AI_IMAGE_GENERATIONS]);
const playing = ref(false);
const activeId = ref('g1');
const last = ref('（还没生成）');
const patch = (id: string, changes: Partial<AiGeneration>) => {
  extra.value = extra.value.map((item) => (item.id === id ? { ...item, ...changes } : item));
};
const send = ({ text }: ComposerSubmit) => {
  seed.value += 1;
  const id = `new-${seed.value}`;
  last.value = text;
  playing.value = true;
  extra.value = [{ id, prompt: text, src: '', ratio: '4 / 3', when: '刚刚' }, ...extra.value];
  activeId.value = id;
};
</script>

<template>
  <div>
    <MeiAiImageGeneration
      v-model:active-id="activeId"
      :generations="generations"
      :playing="playing"
      :crumbs="[{ label: '工作室' }, { label: 'studio-art' }, { label: '海报系列' }]"
      @send="send"
      @ready="(item) => patch(item.id, { src: aiPlaceholderArt(Number(item.id.replace('new-', ''))) })"
      @revealed="(item) => { playing = false; toast(`图片已揭开：${item.prompt}`, { duration: 1600 }); }"
      @download="(item) => toast(`下载：${item.prompt}`, { duration: 1600 })"
      @feedback="(item, verdict) => toast(`${verdict === 'up' ? '赞' : '不符'}：${item.prompt}`, { duration: 1600 })"
      @copy="toast('已复制提示词', { duration: 1600 })"
      @regenerate="(item) => { patch(item.id, { src: '' }); activeId = item.id; playing = true; }"
      @select="(item) => { activeId = item.id; playing = false; }"
      @select-chat="(chat) => toast(`打开对话：${chat.title}`, { duration: 1600 })"
      @action="(action) => toast(`操作：${action.label}`, { duration: 1600 })"
    />
    <p class="mt-4 text-caption-1-regular text-text-tertiary">最近提示词：{{ last }}</p>
  </div>
</template>

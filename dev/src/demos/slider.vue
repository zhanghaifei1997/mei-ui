<script setup lang="ts">
import { ref } from 'vue';
import { MeiRangeSlider, MeiSlider, useFormat } from '@mei/ui';

const volume = ref(40);
const priceRange = ref([200, 800]);
const catalog = ref(62);
const saved = ref('—');

// 滑块气泡里的价格：走岛的货币格式，不带小数
const format = useFormat();
const price = (value: number) => format.currency(value, { maximumFractionDigits: 0 });
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[220px]">
          <MeiSlider v-model="catalog" thumb-label="数值" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">单值</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[320px]">
          <MeiSlider v-model="volume" label="音量" thumb-label="音量" />
          <p class="mt-2 text-caption-1-medium text-text-tertiary">当前：{{ volume }}</p>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">范围：最小值和最大值</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[420px]">
          <MeiRangeSlider
            v-model="priceRange"
            label="价格区间"
            :min-value="0"
            :max-value="1000"
            :step="50"
            :format-value="price"
            @value-commit="saved = priceRange.join(' – ')"
          />
          <p class="mt-2 text-caption-1-medium text-text-tertiary">松手时保存：{{ saved }}</p>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">数值气泡和状态</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[320px]"><MeiSlider :default-value="64" /></div>
        <div class="w-full max-w-[320px]">
          <MeiSlider :default-value="36" :show-tooltip="false" thumb-label="隐藏气泡" />
          <p class="mt-2 text-caption-1-medium text-text-tertiary">周围的界面已经显示了数值时，可以隐藏气泡。</p>
        </div>
        <div class="w-full max-w-[320px]"><MeiRangeSlider :default-value="[20, 70]" is-disabled /></div>
        <div class="w-full max-w-[320px]">
          <MeiSlider :default-value="0.4" :min-value="0" :max-value="1" :step="0.01" :format-options="{ style: 'percent' }" thumb-label="不透明度" />
        </div>
      </div>
    </section>
  </div>
</template>

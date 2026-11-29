<script setup lang="ts">
import { ref } from 'vue';
import { MeiDirectionProvider, MeiNumberField, RiMoneyDollarCircleLine } from '@mei/ui';

const seats = ref<number | null>(8);
const hideSteppers = ref<number | null>(3);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">格式化</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[240px]">
          <MeiNumberField label="包裹重量" :default-value="2.4" :step="0.1" :format-options="{ style: 'unit', unit: 'kilogram' }" />
        </div>
        <div class="w-full max-w-[240px]">
          <MeiNumberField label="存储空间" :default-value="250" :step="50" :format-options="{ style: 'unit', unit: 'gigabyte' }" />
        </div>
        <div class="w-full max-w-[240px]">
          <MeiNumberField label="转化率" :default-value="0.034" :step="0.001" :format-options="{ style: 'percent', minimumFractionDigits: 1 }" />
        </div>
        <div class="w-full max-w-[240px]">
          <MeiNumberField label="预算" :default-value="1500" :step="100" :format-options="{ style: 'currency', currency: 'CNY', maximumFractionDigits: 0 }" :leading-icon="RiMoneyDollarCircleLine" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">限制与步长</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[240px]">
          <MeiNumberField label="数量" :default-value="10" :min-value="1" :max-value="10" hint="每单最多 10 件。" />
        </div>
        <div class="w-full max-w-[240px]">
          <MeiNumberField label="评分" :default-value="4.5" :min-value="0" :max-value="5" :step="0.5" />
        </div>
        <div class="w-full max-w-[240px]">
          <MeiNumberField label="重试次数" size="small" :default-value="3" :min-value="0" :max-value="9" />
        </div>
        <div class="w-full max-w-[240px]">
          <MeiNumberField v-model="seats" label="席位" size="small" :default-value="8" is-disabled hint="由管理员统一管理。" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">步进按钮与受控值</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[240px]">
          <MeiNumberField v-model="hideSteppers" label="无步进按钮" hide-steppers hint="按方向键仍可增减数值。" />
        </div>
        <div class="w-full max-w-[240px]">
          <MeiNumberField :model-value="null" label="空值" placeholder="输入数字" is-required />
        </div>
        <div class="w-full max-w-[240px]">
          <MeiNumberField label="无效" :default-value="11" is-invalid :min-value="0" :max-value="10" hint="取值范围为 0 到 10。" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">从右向左</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiDirectionProvider locale="ar">
          <div class="flex w-full max-w-[520px] flex-wrap gap-8">
            <div class="w-full max-w-[240px]">
              <MeiNumberField label="عدد المقاعد" :default-value="5" :min-value="1" :max-value="50" />
            </div>
            <div class="w-full max-w-[240px]">
              <MeiNumberField label="سعر المقعد" :default-value="12" :format-options="{ style: 'currency', currency: 'USD' }" />
            </div>
          </div>
        </MeiDirectionProvider>
      </div>
    </section>
  </div>
</template>

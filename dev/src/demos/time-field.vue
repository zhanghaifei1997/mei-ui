<script setup lang="ts">
import { shallowRef } from 'vue';
import { MeiDirectionProvider, MeiTimeField, Time } from '@mei/ui';

const startsAt = shallowRef<Time | null>(new Time(9, 30));
const alarm = shallowRef<Time | null>(null);
const meeting = shallowRef<Time | null>(new Time(10, 0));
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">基础</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[240px]">
          <MeiTimeField v-model="startsAt" label="开始时间" />
          <p class="mt-2 text-caption-1-medium text-text-tertiary">值：{{ startsAt ? startsAt.toString() : '（空）' }}</p>
        </div>
        <div class="w-full max-w-[240px]">
          <MeiTimeField v-model="alarm" label="闹钟" :hour-cycle="24" granularity="second" hint="24 小时制，精确到秒" />
          <p class="mt-2 text-caption-1-medium text-text-tertiary">值：{{ alarm ? alarm.toString() : '（空）' }}</p>
        </div>
        <div class="w-full max-w-[240px]">
          <MeiTimeField label="只要小时" granularity="hour" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸与图标</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[240px]"><MeiTimeField label="小尺寸" size="small" :default-value="new Time(14, 45)" /></div>
        <div class="w-full max-w-[240px]"><MeiTimeField label="无图标" :icon="null" :default-value="new Time(8, 0)" /></div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">状态</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[240px]">
          <MeiTimeField v-model="meeting" label="会议" :min-value="new Time(9, 0)" :max-value="new Time(17, 0)" is-required hint="取值范围 09:00 到 17:00。" />
        </div>
        <div class="w-full max-w-[240px]">
          <MeiTimeField label="禁用" :default-value="new Time(9, 30)" is-disabled />
        </div>
        <div class="w-full max-w-[240px]">
          <MeiTimeField label="只读" :default-value="new Time(9, 30)" is-read-only />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">从右向左</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiDirectionProvider locale="ar">
          <div class="w-full max-w-[240px]">
            <MeiTimeField label="وقت البدء" :default-value="new Time(9, 0)" />
          </div>
        </MeiDirectionProvider>
      </div>
    </section>
  </div>
</template>

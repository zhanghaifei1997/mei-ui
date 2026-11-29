<script setup lang="ts">
import { ref } from 'vue';
import {
  MeiAccordion,
  MeiAccordionItem,
  MeiButton,
  MeiDirectionProvider,
  MeiSwitch,
  RiBankCardLine,
  RiNotification3Line,
  RiShieldKeyholeLine,
} from '@mei/ui';

const faq = [
  { id: 'billing', question: '如何计费？', answer: '每个活跃席位按月计费。' },
  { id: 'plans', question: '以后可以更换套餐吗？', answer: '升级立即生效；降级在下一个计费周期生效。' },
  { id: 'data', question: '取消后我的数据会怎样？', answer: '数据在 30 天内仍可读取。' },
  { id: 'discount', question: '对非营利组织有优惠吗？', answer: '有——联系我们，我们会为你的工作区应用优惠。' },
];

const expanded = ref<Set<string>>(new Set(['billing']));
const ids = faq.map((item) => item.id);
const expandAll = () => {
  expanded.value = new Set(ids);
};
const collapseAll = () => {
  expanded.value = new Set();
};

const notify = ref(true);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiAccordion variant="contained" indicator="plus" :default-expanded-keys="['billing']" class="w-[360px] shrink-0">
          <MeiAccordionItem id="billing" title="如何计费？">
            <p>每个活跃席位按月计费。</p>
          </MeiAccordionItem>
          <MeiAccordionItem id="plans" title="以后可以更换套餐吗？">
            <p>升级立即生效。</p>
          </MeiAccordionItem>
          <MeiAccordionItem id="data" title="我的数据会怎样？">
            <p>数据在 30 天内仍可读取。</p>
          </MeiAccordionItem>
        </MeiAccordion>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">结构</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiAccordion :default-expanded-keys="['billing']" class="w-full max-w-[460px]">
          <MeiAccordionItem v-for="item in faq" :key="item.id" :id="item.id" :title="item.question">
            <p>{{ item.answer }}</p>
          </MeiAccordionItem>
        </MeiAccordion>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">托盘式</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiAccordion variant="contained" indicator="plus" :default-expanded-keys="['plans']" class="w-full max-w-[460px]">
          <MeiAccordionItem v-for="item in faq" :key="item.id" :id="item.id" :title="item.question">
            <p>{{ item.answer }}</p>
          </MeiAccordionItem>
        </MeiAccordion>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">分离式（带图标）</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiAccordion variant="separated" allows-multiple-expanded :default-expanded-keys="['notifications']" class="w-full max-w-[460px]">
          <MeiAccordionItem id="notifications" :icon="RiNotification3Line" title="通知" description="邮件、推送与即时消息">
            <MeiSwitch v-model="notify">有人提到我时发邮件通知</MeiSwitch>
          </MeiAccordionItem>
          <MeiAccordionItem id="security" :icon="RiShieldKeyholeLine" title="安全" description="两步验证与登录会话">
            <p>两步验证已开启。当前有 2 个活跃会话。</p>
          </MeiAccordionItem>
          <MeiAccordionItem id="billing" :icon="RiBankCardLine" title="账单" description="由工作区所有者管理" is-disabled>
            <p>由工作区所有者管理。</p>
          </MeiAccordionItem>
        </MeiAccordion>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">受控模式</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex items-center gap-2">
          <MeiButton variant="secondary" size="small" @click="expandAll">全部展开</MeiButton>
          <MeiButton variant="secondary" size="small" @click="collapseAll">全部收起</MeiButton>
        </div>
        <MeiAccordion v-model="expanded" allows-multiple-expanded class="w-full max-w-[460px]">
          <MeiAccordionItem v-for="item in faq" :key="item.id" :id="item.id" :title="item.question">
            <p>{{ item.answer }}</p>
          </MeiAccordionItem>
        </MeiAccordion>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">从右向左</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiDirectionProvider locale="ar">
          <MeiAccordion :default-expanded-keys="['billing']" class="w-full max-w-[460px]">
            <MeiAccordionItem id="billing" title="كيف تعمل الفوترة؟">
              <p>تُحسب الخطط شهريًا لكل مقعد نشط.</p>
            </MeiAccordionItem>
            <MeiAccordionItem id="plans" title="هل يمكنني تغيير الخطة لاحقًا؟">
              <p>تُطبق الترقيات فورًا.</p>
            </MeiAccordionItem>
          </MeiAccordion>
        </MeiDirectionProvider>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { MeiQuestionnaire, toast, type QuestionnaireAnswers, type QuestionnaireQuestion } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 Questionnaire，未使用其源码。
const multiple: QuestionnaireQuestion[] = [
  {
    id: 'top-bar',
    question: '顶栏应该保留哪些控制？',
    stepLabel: '顶栏',
    options: [
      { value: 'theme', label: '主题切换', description: '浅色 / 深色一键切换。' },
      { value: 'search', label: '搜索', description: '按名称找任意一个组件。' },
      { value: 'notifications', label: '通知', description: '有人回复或任务完成时提醒。' },
    ],
    other: { placeholder: '还有别的想法？写在这里' },
  },
  {
    id: 'density',
    question: '列表默认用哪种密度？',
    options: [
      { value: 'comfortable', label: '舒适', description: '行高一些，适合触控。' },
      { value: 'compact', label: '紧凑', description: '一屏看到更多行。' },
    ],
  },
  {
    id: 'permission',
    question: '智能体运行时，权限怎么处理？',
    select: 'single',
    options: [
      { value: 'lock', label: '锁定', description: '改动等运行结束再生效。' },
      { value: 'queue', label: '排队', description: '下一轮对话开始时生效。' },
      { value: 'apply', label: '立刻生效', description: '打断当前的工具调用。' },
    ],
  },
];

const single: QuestionnaireQuestion[] = [
  {
    id: 'first',
    question: '第一个要解决的问题是什么？',
    options: [
      { value: 'speed', label: '加载太慢', description: '首屏超过三秒。' },
      { value: 'a11y', label: '键盘用不了', description: '焦点会丢。' },
      { value: 'theme', label: '没有深色模式', description: '晚上太刺眼。' },
    ],
  },
  {
    id: 'second',
    question: '谁来验收？',
    options: [
      { value: 'design', label: '设计' },
      { value: 'qa', label: '测试' },
      { value: 'pm', label: '产品' },
    ],
    other: { placeholder: '其他人' },
  },
];

const step = ref(0);
const answers = ref<QuestionnaireAnswers>({});
const last = ref<QuestionnaireAnswers | null>(null);
const complete = (final: QuestionnaireAnswers) => {
  last.value = final;
  toast('答案已提交，并交回宿主', { duration: 2200 });
};
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">多选（默认）</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        每一行都是复选框，点「下一步」前进；最后一题的按钮变成提交。状态在这里是受控的（<code class="font-mono">v-model:step</code> / <code class="font-mono">v-model:answers</code>）。
      </p>
      <div class="flex min-h-[400px] items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiQuestionnaire v-model:step="step" v-model:answers="answers" :questions="multiple" @complete="complete" @dismiss="toast('已关闭：由宿主决定怎么关')" />
      </div>
      <p class="mt-3 text-caption-1-regular text-text-tertiary">
        当前：第 {{ step + 1 }} 步 · {{ JSON.stringify(answers) }}
      </p>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">单选，选完自动前进</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        行前面带序号，选一个之后 180ms 自动去下一题；在「其他」里打字会清掉已选项。非受控：卡片自己管状态。
      </p>
      <div class="flex min-h-[360px] items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiQuestionnaire :questions="single" select="single" :advance-delay="180" @complete="complete" @dismiss="toast('已关闭：由宿主决定怎么关')" />
      </div>
      <p v-if="last" class="mt-3 text-caption-1-regular text-text-tertiary">最近一次提交：{{ JSON.stringify(last) }}</p>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">答案和步骤</h2>
      <!-- check-copy:ignore -->
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">从中间某一步开始，并带上已有的答案：<code class="font-mono">default-step</code> + <code class="font-mono">default-answers</code>，之后卡片自己管。三个按钮的文字用 <code class="font-mono">labels</code> 换。</p>
      <div class="flex min-h-[360px] items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiQuestionnaire
          :questions="multiple"
          :default-step="1"
          :default-answers="{ 'top-bar': { values: ['theme', 'search'] } }"
          :labels="{ previous: '上一步', next: '继续', complete: '提交' }"
          @complete="complete"
          @dismiss="toast('已关闭：由宿主决定怎么关')"
        />
      </div>
    </section>
  </div>
</template>

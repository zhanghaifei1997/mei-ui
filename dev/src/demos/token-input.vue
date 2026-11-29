<script setup lang="ts">
import { ref, shallowRef } from 'vue';
import {
  MeiButton,
  MeiTokenInput,
  RiFileExcel2Line,
  RiFileTextLine,
  RiImageLine,
  RiSparkling2Line,
  RiTranslate,
  fromText,
  toLabel,
  toText,
  type TokenInputHandle,
  type TokenInputValue,
  type TokenTrigger,
} from '@mei/ui';

const files = [
  { id: 'report.pdf', label: 'report.pdf', description: '文档', icon: RiFileTextLine },
  { id: 'q3-summary.docx', label: 'q3-summary.docx', description: '文档', icon: RiFileTextLine, keywords: ['季度', '总结'] },
  { id: 'budget.xlsx', label: 'budget.xlsx', description: '表格', icon: RiFileExcel2Line },
  { id: 'hero.png', label: 'hero.png', description: '图片', icon: RiImageLine },
];

const commands = [
  { id: 'summarize', label: '总结', description: '写一份摘要', keywords: ['摘要', '总结'], icon: RiSparkling2Line },
  { id: 'translate', label: '翻译', description: '翻译成另一种语言', icon: RiTranslate },
  { id: 'improve', label: '润色', description: '改写这段提示词', keywords: ['润色', '改写'] },
];

const triggers: TokenTrigger[] = [
  { char: '@', type: 'file', title: '文件', items: files },
  { char: '/', type: 'command', title: '命令', boundary: 'start', tone: 'accent', items: commands },
];

const value = shallowRef<TokenInputValue | undefined>(fromText('总结 [@report.pdf](file:report.pdf)，并列出其中的风险'));
const single = shallowRef<TokenInputValue | undefined>(fromText('问问 [@hero.png](file:hero.png) 里画了什么'));
const selecting = shallowRef<TokenInputValue | undefined>(fromText('看看 [@budget.xlsx](file:budget.xlsx)'));
const reverting = shallowRef<TokenInputValue | undefined>(fromText('请看 [@report.pdf](file:report.pdf)'));
const lastSubmit = ref('—');

// 异步加载：停顿 150ms 后请求，带一个 AbortSignal
const searchPeople = (query: string, signal: AbortSignal) =>
  new Promise<typeof files>((resolve, reject) => {
    const timer = setTimeout(() => resolve(files.filter((file) => file.label.toLowerCase().includes(query.toLowerCase()))), 700);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new Error('已中止'));
    });
  });

const handle = ref<TokenInputHandle | null>(null);
const report = (label: string) => (lastSubmit.value = label);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">基础</h2>
      <div class="flex min-h-52 flex-col justify-center gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <div class="mx-auto w-full max-w-[560px] rounded-3xl border border-border-button-default bg-background-primary-default p-3 shadow-xs">
          <MeiTokenInput
            v-model="value"
            aria-label="消息"
            placeholder="随便问点什么，输入 @ 添加文件，输入 / 调用命令"
            :triggers="triggers"
            class="max-h-40 min-h-20"
            @submit="report(`提交：${toText($event)}`)"
          />
        </div>
        <div class="mx-auto w-full max-w-[560px] font-mono text-caption-1-medium break-all text-text-tertiary">
          toText(value)：{{ toText(value ?? []) }}
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">单行与提交</h2>
      <div class="flex min-h-52 flex-col justify-center gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <div class="mx-auto w-full max-w-[560px] rounded-full border border-border-button-default bg-background-primary-default px-3 py-2 shadow-xs">
          <MeiTokenInput v-model="single" aria-label="快捷提问" placeholder="快捷提问…" :triggers="triggers" :multiline="false" @submit="report(`提交：${toLabel($event)}`)" />
        </div>
        <p class="mx-auto w-full max-w-[560px] text-caption-1-medium text-text-tertiary">
          一行字段：Enter 直接提交，Shift+Enter 也不换行；粘贴进来的换行变成空格。上次提交：{{ lastSubmit }}
        </p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">令牌的删除方式</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <div class="w-full max-w-[280px]">
          <p class="mb-2 text-caption-1-medium text-text-tertiary">token-deletion="select"：先选中，再按一次才删除</p>
          <div class="rounded-2xl border border-border-button-default p-3">
            <MeiTokenInput v-model="selecting" aria-label="先选中再删除" :triggers="triggers" token-deletion="select" />
          </div>
        </div>
        <div class="w-full max-w-[280px]">
          <p class="mb-2 text-caption-1-medium text-text-tertiary">token-deletion="revert"：变回文字，并重新打开菜单</p>
          <div class="rounded-2xl border border-border-button-default p-3">
            <MeiTokenInput v-model="reverting" aria-label="变回文字" :triggers="triggers" token-deletion="revert" />
          </div>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">异步建议</h2>
      <div class="flex min-h-52 flex-col justify-center gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <div class="mx-auto w-full max-w-[560px] rounded-3xl border border-border-button-default p-3 shadow-xs">
          <MeiTokenInput
            aria-label="搜索文件"
            placeholder="输入 @ 并继续打字——停顿后加载结果"
            :triggers="[{ char: '@', type: 'file', title: '文件', items: searchPeople, emptyState: '没有匹配的文件' }]"
            class="min-h-20"
          />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">命令式接口</h2>
      <div class="flex min-h-52 flex-col justify-center gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <div class="mx-auto flex w-full max-w-[560px] flex-wrap gap-2">
          <MeiButton variant="secondary" size="small" @click="handle?.focus()">聚焦</MeiButton>
          <MeiButton variant="secondary" size="small" @click="handle?.insert({ type: 'file', value: 'hero.png', label: 'hero.png', data: { icon: RiImageLine, tone: 'neutral', trigger: '@' } })">插入令牌</MeiButton>
          <MeiButton variant="secondary" size="small" @click="handle?.insert(' 然后再', { at: 'end' })">在末尾插入文字</MeiButton>
          <MeiButton variant="secondary" size="small" @click="report(`撤销：${handle?.undo()}`)">撤销</MeiButton>
          <MeiButton variant="secondary" size="small" @click="report(`重做：${handle?.redo()}`)">重做</MeiButton>
          <MeiButton variant="secondary" size="small" @click="report(`清空：${handle?.clear()}`)">清空</MeiButton>
        </div>
        <div class="mx-auto w-full max-w-[560px] rounded-3xl border border-border-button-default p-3 shadow-xs">
          <MeiTokenInput ref="handle" aria-label="命令式接口" placeholder="用上面的按钮操作我" :triggers="triggers" class="min-h-16" />
        </div>
        <p class="mx-auto w-full max-w-[560px] text-caption-1-medium text-text-tertiary">{{ lastSubmit }}</p>
      </div>
    </section>
  </div>
</template>

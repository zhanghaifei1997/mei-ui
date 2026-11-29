<script setup lang="ts">
import { ref, shallowRef } from 'vue';
import {
  MeiButton,
  MeiComposerPanel,
  MeiComposerStatusTab,
  MeiLinkButton,
  MeiModelPicker,
  MeiPermissionMenu,
  RiArrowRightLine,
  RiFileTextLine,
  RiSparkling2Line,
  fromText,
  toast,
  type ComposerAttachment,
  type ComposerPermission,
  type ModelProvider,
  type TokenInputValue,
  type TokenTrigger,
} from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 ComposerPanel，未使用其源码。
const triggers: TokenTrigger[] = [
  { char: '@', type: 'file', title: '文件', items: [{ id: 'page.tsx', label: 'page.tsx', description: 'src/app', icon: RiFileTextLine }] },
  {
    char: '/',
    type: 'command',
    title: '命令',
    boundary: 'start',
    tone: 'accent',
    items: [{ id: 'explain', label: '解释', description: '带我过一遍', icon: RiSparkling2Line }],
  },
];

// 受控：权限、模型、工作量、项目文件夹都由这里持有
const permission = ref<ComposerPermission>('auto');
const PERMISSION_LABELS: Record<ComposerPermission, string> = { auto: '自动', plan: '规划', bypass: '全部放行' };
const model = ref('openai/gpt-5-mini');
const effort = ref(1);
const project = ref('mei-ui');
const draft = shallowRef<TokenInputValue | undefined>();
const last = ref('（还没发送）');
const submit = ({ text }: { text: string }) => {
  last.value = text;
};

// 权限菜单单独用：选了就记下来
const menuPermission = ref<ComposerPermission>('plan');
// 模型选择器单独用：自带一份目录
const catalog: ModelProvider[] = [
  { id: 'xingchen', name: '星辰智能', models: [{ id: 'xingchen/xingchen-1', name: '星辰 1' }, { id: 'xingchen/xingchen-1-mini', name: '星辰 1 Mini' }] },
  { id: 'beiji', name: '北极模型', models: [{ id: 'beiji/bj-7', name: '北极 7' }, { id: 'beiji/bj-7-long', name: '北极 7 长文本' }] },
];
const catalogModel = ref('xingchen/xingchen-1');
const statusProject = ref('mei-ui');

// 接线：发出后发送键变灰，直到 stop
const wired = shallowRef<TokenInputValue | undefined>();
const working = ref(false);
const wiredLast = ref('（还没发送）');
const onWiredSubmit = ({ text }: { text: string }) => {
  wiredLast.value = text;
  working.value = true;
  toast(`已提交：${text.slice(0, 40)}`, { duration: 2000 });
};

// 附件：一条 56px 的文件图块，每个文件落地时画出上传环
const attachments = ref<ComposerAttachment[]>([
  { id: 'f1', name: '发布说明.docx', kind: 'document' },
  { id: 'f2', name: '数据图表.xlsx', kind: 'spreadsheet', progress: 0 },
  { id: 'f3', name: '封面.png', kind: 'image', progress: 0 },
]);

const disabled = ref(false);
const plain = shallowRef<TokenInputValue | undefined>(fromText('更新深色令牌，然后运行 [/解释](command:explain)'));
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">受控的两行编辑器</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        上面是状态条（分支、项目、上下文环），下面是面板：提示词一行，控件一行。权限、模型、工作量、项目文件夹都由这里持有。
      </p>
      <div class="rounded-3xl border border-border-button-default bg-background-secondary-default p-8">
        <MeiComposerPanel
          v-model:value="draft"
          v-model:permission="permission"
          v-model:model="model"
          v-model:effort="effort"
          :triggers="triggers"
          branch="feat/tokens"
          v-model:project="project"
          :projects="['mei-ui', 'design-tokens', 'docs-site']"
          :context="82"
          learn-more-href="#"
          @submit="submit"
        />
        <p class="mt-4 text-caption-1-regular text-text-tertiary">
          权限 {{ PERMISSION_LABELS[permission] }} · 模型 {{ model }} · 工作量 {{ effort }} · 项目 {{ project }} · 最近发送 {{ last }}
        </p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">权限</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        选择器只在悬停、按下或菜单打开时画出底色，静止时读起来就是加号旁边的一个标签。菜单列出三种模式，每种带一行说明；「自动」是默认值。
        <code class="font-mono">learn-more-href</code> 是链接按钮，换成 <code class="font-mono">@learn-more</code> 就是回调。<!-- check-copy:ignore -->
      </p>
      <div class="flex min-h-40 flex-wrap items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiPermissionMenu v-model:permission="menuPermission" learn-more-href="#" />
        <MeiLinkButton :trailing-icon="RiArrowRightLine" @click="toast('已触发「了解更多」回调', { duration: 1200 })">回调版</MeiLinkButton>
        <span class="text-caption-1-medium text-text-tertiary">当前：{{ PERMISSION_LABELS[menuPermission] }}</span>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">模型选择器</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        供应商的导轨，所选供应商的名单，以及所选模型上的工作量弹出。点标题旁的
        <code class="font-mono">⌘K</code>（或面板打开时按 ⌘K / Ctrl K）进入快速搜索：标题变成输入框，一次过滤所有供应商的名单，每条结果带供应商标记，选中后落到该供应商的名单；Esc 回到标题。
      </p>
      <div class="flex min-h-40 flex-wrap items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <!-- 自带一份目录；不传 providers 时用 MeiUI 的 18 个示例名单 -->
        <MeiModelPicker v-model="catalogModel" :providers="catalog" />
        <MeiModelPicker v-model="model" />
        <span class="text-caption-1-medium text-text-tertiary">自带目录：{{ catalogModel }} · 默认目录：{{ model }}</span>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">状态选项卡</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        34px 的灰色条，两边各缩进 28px，只有顶上是圆角，里面是分支、项目文件夹和 16px 的上下文环。项目多于一个时才是菜单；不传上下文值就没有环。
      </p>
      <div class="flex min-h-40 flex-col items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiComposerStatusTab v-model:project="statusProject" branch="release/2.0" :projects="['mei-ui', 'design-tokens', 'docs-site']" :context="16" />
        <span class="text-caption-1-medium text-text-tertiary">项目：{{ statusProject }}</span>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">提及和命令</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        传入触发器配置，提示框就变成令牌输入：<code class="font-mono">@</code> 在光标处打开文件菜单，
        <code class="font-mono">/</code> 打开命令菜单，选中的项目成为不可拆分的标签，按退格键整个删除，撤销可以恢复。提示框仍然提交字符串。
      </p>
      <div class="rounded-3xl border border-border-button-default bg-background-secondary-default p-8">
        <MeiComposerPanel :triggers="triggers" branch="main" :context="41" @submit="({ text }) => toast(`已提交：${text.slice(0, 40)}`, { duration: 2000 })" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">接线</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        提示框是文本域，一次长一行，最多十行。Enter 发送，Shift+Enter 换行；<code class="font-mono">@submit</code> 收到文本，字段不受控时自己清空。<!-- check-copy:ignore -->
        这一轮在途时发送变灰（<code class="font-mono">working</code>），<code class="font-mono">@stop</code> 到达焦点区域。
      </p>
      <div class="rounded-3xl border border-border-button-default bg-background-secondary-default p-8">
        <MeiComposerPanel v-model:value="wired" hide-status :working="working" @submit="onWiredSubmit" @stop="working = false" />
        <p class="mt-4 text-caption-1-regular text-text-tertiary">最近发送：{{ wiredLast }} · 在途：{{ working ? '是（发送键已变灰）' : '否' }}</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">附件</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">同一张卡片，提示词上方多了一条 56px 的文件图块，每个文件落地时画出上传环。</p>
      <div class="rounded-3xl border border-border-button-default bg-background-secondary-default p-8">
        <MeiComposerPanel :attachments="attachments" branch="main" :context="58" @submit="({ text }) => toast(`已提交：${text.slice(0, 40)}`, { duration: 2000 })" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">变体</h2>
      <div class="mb-3 flex flex-wrap items-center gap-2">
        <MeiButton size="small" :variant="disabled ? 'primary' : 'secondary'" @click="disabled = !disabled">{{ disabled ? '恢复' : '禁用' }}</MeiButton>
      </div>
      <div class="flex flex-col gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div>
          <p class="mb-2 text-caption-1-medium text-text-tertiary">隐藏状态条（hide-status）</p>
          <MeiComposerPanel v-model:value="plain" :triggers="triggers" hide-status :disabled="disabled" @submit="({ text }) => toast(`已提交：${text.slice(0, 40)}`, { duration: 2000 })" />
        </div>
        <div>
          <p class="mb-2 text-caption-1-medium text-text-tertiary">没有模型选择、没有麦克风</p>
          <MeiComposerPanel :show-model="false" :show-mic="false" branch="main" :context="14" @submit="({ text }) => toast(`已提交：${text.slice(0, 40)}`, { duration: 2000 })" />
        </div>
      </div>
    </section>
  </div>
</template>

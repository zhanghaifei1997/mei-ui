<script setup lang="ts">
import { ref } from 'vue';
import {
  MeiAlertDialog,
  MeiButton,
  MeiInput,
  MeiModal,
  MeiModalBody,
  MeiModalFooter,
  MeiModalHeader,
  MeiModalTrigger,
  MeiKbd,
  RiFileTextLine,
  RiUserAddLine,
  toast,
  useFormat,
} from '@mei/ui';

const team = ['林晓雨', '周子墨', '陈静怡', '赵一诺', '吴梓涵', '郑亦辰'];
// 受控的确认对话框：由上面的按钮打开，取消 / 确认 / 关闭时由对话框自己置回 false
const alertOpen = ref(false);
const lgOpen = ref(false);

const deleteProject = () =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, 1200);
  });

// 输入确认：要打出工作区名称「星云」才能确认；关上时清空
const WORKSPACE = '星云';
const phraseOpen = ref(false);
const phrase = ref('');
const transfer = () => {
  toast('所有权已转移', { duration: 1400 });
};

// 受控模式：重命名，表单在正文里，提交按钮在页脚
const renameOpen = ref(false);
const draft = ref('星云后台');
const lastSave = ref('（还没保存）');
const saveRename = () => {
  lastSave.value = draft.value;
  renameOpen.value = false;
};

const format = useFormat();
const termsUpdated = format.date(new Date(2026, 9, 1));

// 长内容
const TERMS = [
  '本条款约束你对工作区的使用。创建账号即表示你同意妥善保管自己的凭据，并在怀疑他人使用过它们时立即告知我们。',
  '你的内容始终归你所有。我们只为运行服务而处理它：存储、展示给你分享的对象，以及让它可被搜索。我们不会读取它来训练模型，也不会出售它。',
  '工作区按席位计费，在每个计费周期的第一天扣费。移除成员会释放其席位供他人使用，但已支付的天数不会折抵。',
  '我们力求服务始终可用。计划内维护会至少提前 72 小时公告；事故会发布在状态页上，并在五个工作日内给出书面跟进。',
  '你可以随时在工作区设置里导出全部内容。删除工作区后，其看板、文档和历史记录会在 30 天的宽限期后被清除，宽限期内可联系支持恢复。',
];
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">基础对话框</h2>
      <div class="flex min-h-[360px] flex-wrap items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiModalTrigger default-open>
          <MeiButton>邀请成员</MeiButton>
          <MeiModal>
            <template #default="{ close }">
              <MeiModalHeader title="邀请成员" description="他们会收到一封附带加入链接的邮件。" :icon="RiUserAddLine" />
              <MeiModalBody>
                <ul class="flex flex-col gap-2">
                  <li v-for="person in team" :key="person" class="rounded-2lg bg-background-secondary-default px-3 py-2 text-body-medium text-text-primary">{{ person }}</li>
                </ul>
              </MeiModalBody>
              <MeiModalFooter>
                <MeiButton variant="secondary" @click="close">取消</MeiButton>
                <MeiButton @click="close">发送邀请</MeiButton>
              </MeiModalFooter>
            </template>
          </MeiModal>
        </MeiModalTrigger>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">确认对话框</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiButton variant="secondary" @click="alertOpen = true">删除项目…</MeiButton>
        <MeiAlertDialog
          v-model:open="alertOpen"
          title="删除项目？"
          description="这将永久移除该项目、它的看板和全部历史记录，且无法撤销。"
          confirm-label="删除项目"
          pending-label="删除中…"
          :on-confirm="deleteProject"
        />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸与键盘</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiModalTrigger v-model:open="lgOpen">
          <MeiButton variant="secondary">大号对话框（800px）</MeiButton>
          <MeiModal size="xl">
            <MeiModalHeader title="大号对话框" description="按 Esc 键关闭；焦点被限制在对话框内，关闭后回到触发它的按钮。" />
            <MeiModalBody class="min-h-24" />
            <MeiModalFooter><MeiButton variant="secondary">关闭</MeiButton></MeiModalFooter>
          </MeiModal>
        </MeiModalTrigger>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">无描述 / 无标题栏</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiModalTrigger default-open>
          <MeiButton variant="secondary">无描述</MeiButton>
          <MeiModal size="sm">
            <MeiModalHeader title="更新日志" />
            <MeiModalBody class="min-h-16">只有标题、没有说明文字：对话框的名字只由标题提供。</MeiModalBody>
          </MeiModal>
        </MeiModalTrigger>
        <MeiModalTrigger>
          <MeiButton variant="secondary">无标题栏</MeiButton>
          <MeiModal size="sm" aria-label="键盘快捷键">
            <MeiModalBody class="min-h-24">
              <ul class="flex flex-col gap-2 text-body-regular text-text-secondary">
                <li class="flex items-center justify-between"><span>命令面板</span><MeiKbd>⌘K</MeiKbd></li>
                <li class="flex items-center justify-between"><span>搜索</span><MeiKbd>⌘F</MeiKbd></li>
              </ul>
            </MeiModalBody>
          </MeiModal>
        </MeiModalTrigger>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">输入确认</h2>
      <!-- check-copy:ignore -->
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">危险操作要求打出一个词：<code class="font-mono">is-confirm-disabled</code> 在打对之前拦住确认键。对话框关上时把输入清空。</p>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiModalTrigger v-model:open="phraseOpen" :on-open-change="(value) => { if (!value) phrase = ''; }">
          <MeiButton variant="secondary">转移所有权</MeiButton>
          <MeiAlertDialog
            title="转移工作区所有权？"
            :description="`陈美雅将成为所有者，你变为管理员。请在下方输入「${WORKSPACE}」以确认。`"
            confirm-label="转移所有权"
            :is-confirm-disabled="phrase !== WORKSPACE"
            :on-confirm="transfer"
          >
            <MeiInput v-model="phrase" aria-label="工作区名称" :placeholder="WORKSPACE" autocomplete="off" />
          </MeiAlertDialog>
        </MeiModalTrigger>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">长内容</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">正文想放多少都行：正文自己滚动，标题和页脚留在原处。</p>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiModalTrigger>
          <MeiButton variant="secondary" :leading-icon="RiFileTextLine">查看条款</MeiButton>
          <MeiModal size="lg">
            <template #default="{ close }">
              <MeiModalHeader title="服务条款" :description="`最后更新于 ${termsUpdated}`" />
              <MeiModalBody>
                <div class="flex flex-col gap-3 text-body-regular text-text-secondary">
                  <p v-for="(paragraph, index) in TERMS" :key="index">{{ paragraph }}</p>
                </div>
              </MeiModalBody>
              <MeiModalFooter>
                <MeiButton variant="secondary" @click="close">拒绝</MeiButton>
                <MeiButton @click="close">接受</MeiButton>
              </MeiModalFooter>
            </template>
          </MeiModal>
        </MeiModalTrigger>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">受控模式</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        开关由宿主持有（<code class="font-mono">v-model:open</code>）。表单在正文里，页脚的保存按钮用 <code class="font-mono">form="rename-form"</code>
        挂到它上面，回车也能提交。最近保存：{{ lastSave }}
      </p>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiButton variant="secondary" @click="renameOpen = true">重命名项目</MeiButton>
        <MeiModal v-model:open="renameOpen" size="sm">
          <MeiModalHeader title="重命名项目" />
          <MeiModalBody>
            <form id="rename-form" @submit.prevent="saveRename">
              <MeiInput v-model="draft" aria-label="项目名称" auto-focus />
            </form>
          </MeiModalBody>
          <MeiModalFooter>
            <MeiButton variant="secondary" @click="renameOpen = false">取消</MeiButton>
            <MeiButton type="submit" form="rename-form">保存</MeiButton>
          </MeiModalFooter>
        </MeiModal>
      </div>
    </section>
  </div>
</template>

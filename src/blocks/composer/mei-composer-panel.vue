<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's ComposerPanel.
 *
 * The two-row editor. A status tab along the top — branch, project folder,
 * how full the context window is — and under it the panel: the prompt, then
 * a row of controls. Enter sends, Shift+Enter breaks the line; `@` and `/`
 * open the suggestion menus when `triggers` are given.
 *
 * Attachments sit in the panel above the prompt: pass them as `attachments`
 * and the panel draws their tiles (an upload in progress draws its ring);
 * remove one and `removeAttachment` says which. For the simulated upload
 * queue wrap this in MeiComposerAttachments.
 *
 *   const [permission, setPermission] = useState<ComposerPermission>("auto");
 *   <ComposerPanel permission={permission} onPermissionChange={setPermission} />
 *
 * `submit` hands back the prompt as text — tokens in their codec form,
 * `[@sidebar.tsx](file:src/sidebar.tsx)` — ready for a request body.
 */
import type { TokenTrigger } from '@/base/token-input/token-input-engine';
import type { TokenInputValue } from '@/base/token-input/token-input-model';
import type { ComposerAttachment, ComposerPermission, ModelProvider } from './composer-types';
import type { ComposerLabels } from './mei-composer.vue';

export interface ComposerPanelProps {
  /** Controlled value (`v-model:value`): text and tokens. */
  value?: TokenInputValue;
  modelValue?: TokenInputValue;
  defaultValue?: TokenInputValue;
  disabled?: boolean;
  placeholder?: string;
  /** The agent is working: send becomes stop. */
  working?: boolean;
  /** The microphone is listening (`v-model:listening`). */
  listening?: boolean;
  defaultListening?: boolean;
  triggers?: TokenTrigger[];
  /** How much the agent may do on its own (`v-model:permission`). Default "auto". */
  permission?: ComposerPermission;
  defaultPermission?: ComposerPermission;
  /** Where the permission menu's "了解更多" row links; without it the panel raises `learnMore`. */
  learnMoreHref?: string;
  providers?: ModelProvider[];
  model?: string;
  defaultModel?: string;
  /** 0 Low … 5 Max (`v-model:effort`). */
  effort?: number;
  defaultEffort?: number;
  /** The status tab's branch. */
  branch?: string;
  /** The status tab's project folder (`v-model:project`). */
  project?: string;
  defaultProject?: string;
  projects?: string[];
  /** Percent of the context window used. */
  context?: number;
  /** No status tab at all. */
  hideStatus?: boolean;
  /** Drawn as tiles above the prompt. */
  attachments?: ComposerAttachment[];
  showModel?: boolean;
  showMic?: boolean;
  /** `false` hides the permission menu. Default true. */
  showPermission?: boolean;
  ariaLabel?: string;
  labels?: ComposerPanelLabels;
}

export interface ComposerPanelLabels extends ComposerLabels {
  status?: { projectMenu?: string };
  remove?: (name: string) => string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { toText } from '@/base/token-input/token-input-model';
import MeiTokenInput from '@/base/token-input/mei-token-input.vue';
import { useControllable } from '@/aria/controllable';
import { cx } from '@/utils/cx';
import MeiComposerAttachmentStrip from './mei-composer-attachment-strip.vue';
import MeiComposerLeading from './mei-composer-leading.vue';
import MeiComposerStatusTab from './mei-composer-status-tab.vue';
import MeiComposerTrailing from './mei-composer-trailing.vue';
import type { ComposerSubmit } from './mei-composer.vue';
import { MODEL_PROVIDERS } from './composer-types';

defineOptions({ name: 'MeiComposerPanel', inheritAttrs: false });

const props = withDefaults(defineProps<ComposerPanelProps>(), {
  value: undefined,
  modelValue: undefined,
  defaultValue: () => [],
  disabled: false,
  placeholder: '今天想做点什么？',
  working: false,
  listening: undefined,
  defaultListening: false,
  triggers: () => [],
  permission: undefined,
  defaultPermission: 'auto',
  learnMoreHref: undefined,
  providers: () => MODEL_PROVIDERS,
  model: undefined,
  defaultModel: 'openai/gpt-5-mini',
  effort: undefined,
  defaultEffort: 2,
  branch: undefined,
  project: undefined,
  defaultProject: undefined,
  projects: () => [],
  context: undefined,
  hideStatus: false,
  attachments: () => [],
  showModel: true,
  showPermission: true,
  showMic: true,
  ariaLabel: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  submit: [submission: ComposerSubmit];
  'update:value': [value: TokenInputValue];
  valueChange: [value: TokenInputValue];
  'update:modelValue': [value: TokenInputValue];
  stop: [];
  attach: [source: 'device' | 'link' | 'repository'];
  'update:listening': [listening: boolean];
  'update:model': [model: string];
  modelChange: [model: string];
  'update:effort': [effort: number];
  effortChange: [effort: number];
  'update:permission': [permission: ComposerPermission];
  permissionChange: [permission: ComposerPermission];
  learnMore: [];
  'update:project': [project: string];
  projectChange: [project: string];
  removeAttachment: [id: string];
}>();
const attrs = useAttrs();

const value = useControllable<TokenInputValue>(
  () => props.value ?? props.modelValue,
  () => props.defaultValue,
  (next) => {
    emit('update:value', next);
    emit('valueChange', next);
    emit('update:modelValue', next);
  },
);
const listening = useControllable(() => props.listening, () => props.defaultListening, (next) => emit('update:listening', next));
const project = useControllable(
  () => props.project,
  () => props.defaultProject ?? props.projects[0] ?? '',
  (next) => {
    emit('update:project', next);
    emit('projectChange', next);
  },
);

const hasText = computed(() => toText(value.value).trim().length > 0);
const submit = () => {
  if (props.disabled || props.working || !hasText.value) return;
  const text = toText(value.value);
  emit('submit', { text, value: value.value });
  value.value = [];
};

const showStatus = computed(() => !props.hideStatus && (Boolean(props.branch) || Boolean(project.value) || props.context !== undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div v-bind="restAttrs" :class="cx('relative mx-auto flex w-full max-w-[699px] flex-col', attrs.class as string | undefined)">
    <slot name="status">
      <MeiComposerStatusTab
        v-if="showStatus"
        :branch="props.branch"
        :project="project"
        :projects="props.projects"
        :context="props.context"
        :labels="props.labels?.status"
        @update:project="(next) => (project = next)"
        @project-change="(next) => emit('projectChange', next)"
      />
    </slot>

    <div class="relative flex flex-col rounded-3xl bg-foreground-full p-2.5 shadow-[0_1px_0.5px_rgba(0,0,0,0.02),0_4px_2px_rgba(0,0,0,0.02)]">
      <slot name="attachments">
        <MeiComposerAttachmentStrip
          v-if="props.attachments.length"
          class="px-0.5 pt-0.5 pb-0"
          :attachments="props.attachments"
          @remove="(id) => emit('removeAttachment', id)"
        />
      </slot>

      <div class="flex flex-col gap-5 pt-1.5">
        <div class="px-1.5">
          <MeiTokenInput
            v-model="value"
            class="w-full"
            :triggers="props.triggers"
            :placeholder="props.placeholder"
            :aria-label="props.ariaLabel ?? props.labels?.prompt ?? '消息'"
            :is-disabled="props.disabled"
            @submit="submit"
          />
        </div>

        <div class="flex h-9 shrink-0 items-center justify-between gap-2">
          <MeiComposerLeading
            :disabled="props.disabled"
            :show-permission="props.showPermission"
            :permission="props.permission"
            :default-permission="props.defaultPermission"
            :learn-more-href="props.learnMoreHref"
            :labels="props.labels"
            @attach="(source) => emit('attach', source)"
            @update:permission="(next) => emit('update:permission', next)"
            @permission-change="(next) => emit('permissionChange', next)"
            @learn-more="emit('learnMore')"
          />
          <MeiComposerTrailing
            :disabled="props.disabled"
            :can-send="hasText"
            :working="props.working"
            :listening="listening"
            :show-model="props.showModel"
            :show-mic="props.showMic"
            :providers="props.providers"
            :model="props.model"
            :default-model="props.defaultModel"
            :effort="props.effort"
            :default-effort="props.defaultEffort"
            :labels="props.labels"
            @send="submit"
            @stop="emit('stop')"
            @mic-toggle="(next) => (listening = next)"
            @update:model="(next) => emit('update:model', next)"
            @model-change="(next) => emit('modelChange', next)"
            @update:effort="(next) => emit('update:effort', next)"
            @effort-change="(next) => emit('effortChange', next)"
          />
        </div>
      </div>
    </div>
  </div>
</template>

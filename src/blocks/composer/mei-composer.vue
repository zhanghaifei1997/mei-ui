<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's Composer and
 * GlassComposer.
 *
 * The one-line composer: a pill with an "add" button, the prompt, the model
 * picker, the microphone and send. Enter sends, Shift+Enter does nothing
 * special (a pill is one line); `@` and `/` open the suggestion menus when
 * `triggers` are given.
 *
 * While the agent works (`glass`) the pill stops painting itself and its
 * controls turn to liquid glass: translucent discs that blur whatever is
 * behind them — the light of MeiComposerLoader, usually — with a bright edge.
 *
 *   <MeiComposerLoader :active="working">
 *     <MeiComposer v-model:value="draft" :glass="working" :working="working" :triggers="triggers" @submit="send" @stop="stop" />
 *   </MeiComposerLoader>
 *
 * `submit` hands back the prompt as text — tokens written the way the codec
 * writes them, `[@sidebar.tsx](file:src/sidebar.tsx)` — ready for a request
 * body; `fromText` turns it back into tokens.
 */
import type { TokenTrigger } from '@/base/token-input/token-input-engine';
import type { TokenInputValue } from '@/base/token-input/token-input-model';
import type { ComposerPermission, ModelProvider } from './composer-types';

export interface ComposerProps {
  /** Controlled value (`v-model:value`): text and tokens. */
  value?: TokenInputValue;
  /** Vue spelling of the controlled value. */
  modelValue?: TokenInputValue;
  defaultValue?: TokenInputValue;
  disabled?: boolean;
  placeholder?: string;
  /** The agent is working: send becomes stop, and the pill is usually in glass mode. */
  working?: boolean;
  /** The microphone is listening (`v-model:listening`). */
  listening?: boolean;
  defaultListening?: boolean;
  /** Liquid-glass controls. */
  glass?: boolean;
  triggers?: TokenTrigger[];
  providers?: ModelProvider[];
  model?: string;
  defaultModel?: string;
  effort?: number;
  defaultEffort?: number;
  /** The permission pill. Off in the pill composer, on in the two-row panel. */
  showPermission?: boolean;
  /** Controlled permission (`v-model:permission`). Default "auto". */
  permission?: ComposerPermission;
  defaultPermission?: ComposerPermission;
  /** Where the permission menu's "了解更多" row links; without it the composer raises `learnMore`. */
  learnMoreHref?: string;
  showModel?: boolean;
  showMic?: boolean;
  /** Accessible name of the prompt. */
  ariaLabel?: string;
  labels?: ComposerLabels;
}

export interface ComposerLabels {
  prompt?: string;
  attach?: string;
  upload?: string;
  link?: string;
  repository?: string;
  permissionTitle?: string;
  learnMore?: string;
  mic?: string;
  stopListening?: string;
  send?: string;
  stop?: string;
}

/** What a send hands back: the text, and the value it came from. */
export interface ComposerSubmit {
  /** The prompt as text, tokens in their codec form. */
  text: string;
  value: TokenInputValue;
}
</script>

<script setup lang="ts">
import { computed, useAttrs, watch } from 'vue';
import { toText } from '@/base/token-input/token-input-model';
import MeiTokenInput from '@/base/token-input/mei-token-input.vue';
import { useControllable } from '@/aria/controllable';
import { cx } from '@/utils/cx';
import MeiComposerLeading from './mei-composer-leading.vue';
import MeiComposerTrailing from './mei-composer-trailing.vue';
import { MODEL_PROVIDERS } from './composer-types';

defineOptions({ name: 'MeiComposer', inheritAttrs: false });

const props = withDefaults(defineProps<ComposerProps>(), {
  value: undefined,
  modelValue: undefined,
  defaultValue: () => [],
  disabled: false,
  placeholder: '今天想做点什么？',
  working: false,
  listening: undefined,
  defaultListening: false,
  glass: false,
  triggers: () => [],
  providers: () => MODEL_PROVIDERS,
  model: undefined,
  defaultModel: 'openai/gpt-5-mini',
  effort: undefined,
  defaultEffort: 2,
  showPermission: false,
  permission: undefined,
  defaultPermission: 'auto',
  learnMoreHref: undefined,
  showModel: true,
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
}>();
const attrs = useAttrs();

// Either spelling of the v-model counts as controlled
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

const hasText = computed(() => toText(value.value).trim().length > 0);
const submit = () => {
  if (props.disabled || props.working || !hasText.value) return;
  const text = toText(value.value);
  emit('submit', { text, value: value.value });
  value.value = [];
};

// Working and listening at once makes no sense: the mic gives way to stop
watch(
  () => props.working,
  (working) => {
    if (working && listening.value) listening.value = false;
  },
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div
    v-bind="restAttrs"
    :class="
      cx(
        'relative flex w-full items-center gap-2.5 rounded-full p-2 transition-colors duration-300',
        // In glass mode the pill paints nothing: the controls carry the look,
        // and whatever is behind (the loader's light) shows through
        props.glass ? 'bg-transparent shadow-none' : 'bg-foreground-full shadow-xs',
        attrs.class as string | undefined,
      )
    "
  >
    <MeiComposerLeading
      :disabled="props.disabled"
      :glass="props.glass"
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

    <!-- In its own wrapper: the token input sends `class` to its editor, not to its root -->
    <div class="min-w-0 flex-1">
      <MeiTokenInput
        v-model="value"
        class="w-full"
        :multiline="false"
        submit-shortcut="enter"
        :triggers="props.triggers"
        :placeholder="props.placeholder"
        :aria-label="props.labels?.prompt ?? '消息'"
        :is-disabled="props.disabled"
        @submit="submit"
      />
    </div>

    <MeiComposerTrailing
      :disabled="props.disabled"
      :can-send="hasText"
      :working="props.working"
      :listening="listening"
      :glass="props.glass"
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
</template>

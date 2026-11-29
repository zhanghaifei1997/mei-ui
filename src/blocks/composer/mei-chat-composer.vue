<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour of BoardUI Pro's assembled composer (its
 * AiChatComposerPreview): the one-line composer, the status bar under it, and
 * the working state around them.
 *
 * While the agent works, a thinking line shows above, the composer loader's
 * light runs round the pill, and the pill's controls turn to liquid glass.
 * Pass the composer's own props and listeners straight through.
 *
 *   <MeiChatComposer v-model:value="draft" :working="working" branch="main" project="boardui" :context="57" @submit="send" @stop="stop" />
 */
import type { ComposerMode } from './mei-composer-status-bar.vue';

export interface ChatComposerProps {
  /** The agent is working. */
  working?: boolean;
  /** Hide the status bar. */
  hideStatus?: boolean;
  branch?: string;
  /** The status bar's project folder (`v-model:project`). */
  project?: string;
  defaultProject?: string;
  projects?: string[];
  /** The status bar's agent mode (`v-model:mode`). */
  mode?: string;
  defaultMode?: string;
  modes?: ComposerMode[];
  /** Percent of the context window used. */
  context?: number;
  /** The thinking line's text while working. Default "Thinking". */
  thinkingLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import MeiAgentThinking from '@/blocks/agent-thinking/mei-agent-thinking.vue';
import MeiComposerLoader from '@/blocks/composer-loader/mei-composer-loader.vue';
import MeiComposer from './mei-composer.vue';
import type { ComposerSubmit } from './mei-composer.vue';
import MeiComposerStatusBar from './mei-composer-status-bar.vue';

defineOptions({ name: 'MeiChatComposer', inheritAttrs: false });

const props = withDefaults(defineProps<ChatComposerProps>(), {
  working: false,
  hideStatus: false,
  branch: undefined,
  project: undefined,
  defaultProject: undefined,
  projects: () => [],
  mode: undefined,
  defaultMode: undefined,
  modes: () => [],
  context: undefined,
  thinkingLabel: undefined,
});
const attrs = useAttrs();
// Declared so that listeners on this component type-check; forwarded below
const emit = defineEmits<{
  attach: [source: 'device' | 'link' | 'repository'];
  submit: [submission: ComposerSubmit];
  stop: [];
  'update:project': [project: string];
  projectChange: [project: string];
  'update:mode': [mode: string];
  modeChange: [mode: string];
}>();

// The status bar shows the mode only as a menu, so a single mode is not a reason to show the row
const showStatus = computed(
  () => !props.hideStatus && (Boolean(props.branch) || Boolean(props.project) || props.projects.length > 0 || props.modes.length > 1 || props.context !== undefined),
);
</script>

<template>
  <div class="flex w-full flex-col gap-2.5">
    <MeiAgentThinking v-if="props.working" variant="infinity" :label="props.thinkingLabel" />

    <!-- The loader fades in with `active`; the pill stops painting itself at the same time -->
    <MeiComposerLoader :active="props.working">
      <MeiComposer
        v-bind="attrs"
        :glass="props.working"
        :working="props.working"
        @attach="(source) => emit('attach', source)"
        @submit="(submission) => emit('submit', submission)"
        @stop="emit('stop')"
      />
    </MeiComposerLoader>

    <slot name="status">
      <MeiComposerStatusBar
        v-if="showStatus"
        :branch="props.branch"
        :project="props.project"
        :default-project="props.defaultProject"
        :projects="props.projects"
        :mode="props.mode"
        :default-mode="props.defaultMode"
        :modes="props.modes"
        :context="props.context"
        @update:project="(next) => emit('update:project', next)"
        @project-change="(next) => emit('projectChange', next)"
        @update:mode="(next) => emit('update:mode', next)"
        @mode-change="(next) => emit('modeChange', next)"
      />
    </slot>
  </div>
</template>

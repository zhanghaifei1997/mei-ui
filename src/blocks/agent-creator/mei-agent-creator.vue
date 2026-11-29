<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's AgentCreator.
 *
 * The sidebar that gives an agent its identity. At the top its name; under it
 * a stage — the avatar in the middle, a slowly turning ring of moods around
 * it, an arc of nine shapes under it — then a row of paper colours. Below come
 * the profile fields (tagline, description) and the preferences: language,
 * notifications, and voice with its speed, previewed by the browser's own
 * speech.
 *
 * The block keeps the whole profile in one place and hands it back whole on
 * every change. It stores nothing and asks for nothing: notifications,
 * language and voice are the app's to act on, and the preview only speaks.
 *
 *   <MeiAgentCreator v-model:profile="agent" show-close @close="close" @change="save" />
 *
 * Give its parent a fixed height — a sidebar, a drawer, a dialog: the block
 * fills it and scrolls inside.
 */
import type { AgentProfile, AgentShape, AgentSpeechSpeed, AvatarShapeSpec } from '@/blocks/agent-avatar/avatar-shapes';

export interface AgentCreatorProps {
  /** Controlled profile (`v-model:profile`). */
  profile?: AgentProfile;
  /** What an uncontrolled profile starts from; a partial one is filled in. */
  defaultProfile?: Partial<AgentProfile>;
  /** A close button in the header. `close` says it was pressed. */
  showClose?: boolean;
  /** What the voice preview reads. Default a short greeting. */
  sample?: string;
  /** Accessible name of the editor. Default "编辑智能体". */
  ariaLabel?: string;
  labels?: AgentCreatorLabels;
}

export interface AgentCreatorLabels {
  untitled?: string;
  name?: string;
  tagline?: string;
  description?: string;
  namePlaceholder?: string;
  taglinePlaceholder?: string;
  descriptionPlaceholder?: string;
  moods?: string;
  shapes?: string;
  colours?: string;
  customColor?: string;
  language?: string;
  notifications?: string;
  notificationHint?: string;
  notifySwitch?: string;
  voice?: string;
  /** The choice that leaves the voice to the device. */
  deviceVoice?: string;
  preview?: string;
  stopPreview?: string;
  speed?: string;
  close?: string;
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch } from 'vue';
import MeiAgentAvatar from '@/blocks/agent-avatar/mei-agent-avatar.vue';
import MeiAgentFace from '@/blocks/agent-avatar/mei-agent-face.vue';
import {
  AGENT_FACES,
  AGENT_LANGUAGES,
  AGENT_SPEECH_SPEEDS,
  AVATAR_COLORS,
  AVATAR_SHAPES,
  agentProfile,
  agentVoices,
  avatarPaper,
  speakAgentText,
} from '@/blocks/agent-avatar/avatar-shapes';
import MeiSegmentedControl from '@/base/segmented-control/mei-segmented-control.vue';
import MeiSegmentedControlItem from '@/base/segmented-control/mei-segmented-control-item.vue';
import MeiSelect from '@/base/select/mei-select.vue';
import MeiSelectItem from '@/base/select/mei-select-item.vue';
import MeiSwitch from '@/base/switch/mei-switch.vue';
import type { ListKey } from '@/aria/listbox/list-navigation';
import { useControllable } from '@/aria/controllable';
import { RiCloseLine, RiGlobalLine, RiNotification3Line, RiPauseLine, RiPlayLine, RiSoundModuleLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiAgentCreator', inheritAttrs: false });

const props = withDefaults(defineProps<AgentCreatorProps>(), {
  profile: undefined,
  defaultProfile: () => ({}),
  showClose: false,
  sample: undefined,
  ariaLabel: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  'update:profile': [profile: AgentProfile];
  /** The whole profile, after any part of it changed. */
  change: [profile: AgentProfile];
  close: [];
}>();
const attrs = useAttrs();
// Field ids: one set per editor, so several can share a page
const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

const profile = useControllable(
  () => props.profile,
  () => agentProfile(props.defaultProfile),
  (next) => {
    emit('update:profile', next);
    emit('change', next);
  },
);
const set = <Key extends keyof AgentProfile>(key: Key, value: AgentProfile[Key]) => {
  profile.value = { ...profile.value, [key]: value };
};

const title = computed(() => profile.value.name.trim() || props.labels?.untitled || '新建智能体');
const paper = computed(() => avatarPaper(profile.value.color));

/* ------------------------------------------------------------- the stage */

const MOODS = AGENT_FACES.map((face, index) => ({ face, angle: index * (360 / AGENT_FACES.length) }));
/** The shapes lie on an arc of this radius (in stage units), the middle one lowest. */
const ARC_RADIUS = 210;
const ARC_STEP = 19.45;
const SHAPES = AVATAR_SHAPES.map((shape: AvatarShapeSpec, index) => {
  const angle = ((index - (AVATAR_SHAPES.length - 1) / 2) * ARC_STEP) * (Math.PI / 180);
  return {
    shape,
    x: Math.round(ARC_RADIUS * Math.sin(angle) * 100) / 100,
    y: Math.round(-ARC_RADIUS * (1 - Math.cos(angle)) * 100) / 100,
  };
});

/* ------------------------------------------------------------ the colours */

const NAMED_COLORS = new Set(AVATAR_COLORS.map((colour) => colour.id));
const colourInput = ref<HTMLInputElement | null>(null);
/** The picker takes a hex value; a colour written any other way starts from peach. */
const pickerValue = computed(() => (/^#[0-9a-f]{6}$/i.test(profile.value.color) ? profile.value.color : '#f3bca5'));
const onColourInput = (event: Event) => set('color', (event.target as HTMLInputElement).value);

/* ---------------------------------------------------- fields and choices */

const field =
  (key: 'name' | 'tagline' | 'description') =>
  (event: Event): void => {
    set(key, (event.target as HTMLInputElement | HTMLTextAreaElement).value);
  };
const FIELD =
  'w-full rounded-[10px] bg-background-primary-active px-2.5 py-2 text-body-regular text-text-primary outline-none transition-[box-shadow] duration-150 placeholder:text-foreground-icon-tertiary focus:ring-2 focus:ring-border-focus-ring';

const language = computed({
  get: () => profile.value.language,
  set: (value: ListKey) => set('language', String(value)),
});
const notify = computed({
  get: () => profile.value.notify,
  set: (value: boolean) => set('notify', value),
});
/** The select needs a key for "no voice of its own": `DEVICE_VOICE` is it. */
const DEVICE_VOICE = 'device';
const voice = computed({
  get: () => profile.value.voice || DEVICE_VOICE,
  set: (value: ListKey) => set('voice', value === DEVICE_VOICE ? '' : String(value)),
});
const speed = computed({
  get: () => String(profile.value.speed),
  set: (value: ListKey) => set('speed', Number(value) as AgentSpeechSpeed),
});

/* --------------------------------------------------------- voice preview */

const voices = ref(agentVoices());
const hasSpeech = typeof speechSynthesis !== 'undefined';
const refreshVoices = () => {
  voices.value = agentVoices();
};
const talking = ref(false);
let stopSpeech: (() => void) | undefined;
const stopPreview = () => {
  stopSpeech?.();
  stopSpeech = undefined;
  talking.value = false;
};
const preview = () => {
  if (talking.value) return stopPreview();
  talking.value = true;
  stopSpeech = speakAgentText(profile.value, props.sample ?? '你好，这是我的声音。', stopPreview);
};
// Another voice, speed or language is another preview: the one playing stops
watch(() => [profile.value.voice, profile.value.speed, profile.value.language], stopPreview);

onMounted(() => {
  if (!hasSpeech) return;
  refreshVoices();
  speechSynthesis.addEventListener('voiceschanged', refreshVoices);
});
onBeforeUnmount(() => {
  if (hasSpeech) speechSynthesis.removeEventListener('voiceschanged', refreshVoices);
  stopPreview();
});

const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div
    v-bind="restAttrs"
    :class="cx('flex h-full min-h-0 flex-col overflow-hidden rounded-3xl border border-border-button-default bg-foreground-full p-2', attrs.class as string | undefined)"
  >
    <!-- A group, not a section: a landmark inside the host's own sections would only be noise -->
    <div class="flex min-h-0 flex-1 flex-col pr-1.5 pl-0.5" role="group" :aria-label="props.ariaLabel ?? '编辑智能体'">
      <header class="relative flex shrink-0 items-center justify-center gap-2 pt-4">
        <h2 class="max-w-[260px] truncate text-body-medium text-text-primary">{{ title }}</h2>
        <button
          v-if="props.showClose"
          type="button"
          class="absolute top-2 right-0 flex size-7 cursor-pointer items-center justify-center rounded-full text-foreground-icon-secondary outline-none transition-colors duration-150 hover:bg-background-primary-hover hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          :aria-label="props.labels?.close ?? '关闭'"
          @click="emit('close')"
        >
          <RiCloseLine class="size-4" aria-hidden="true" />
        </button>
      </header>

      <div class="mei-agent-creator-scroll min-h-0 flex-1 overflow-y-auto pb-4">
        <!-- The stage: moods around the avatar, shapes under it -->
        <div class="mei-agent-stage">
          <div class="mei-agent-stage-board">
            <!-- Each mood is turned out from the centre and turned back upright; the face inside bobs -->
            <div class="mei-agent-stage-ring" role="group" :aria-label="props.labels?.moods ?? '心情'">
              <div
                v-for="(mood, index) in MOODS"
                :key="mood.face.id"
                class="mei-agent-stage-mood"
                :style="{ transform: `rotate(${mood.angle}deg) translateY(calc(var(--mei-stage-u) * -116))` }"
              >
                <div :style="{ transform: `rotate(${-mood.angle}deg)` }">
                  <button
                    type="button"
                    class="flex size-full cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-transparent outline-none transition-[border-color,box-shadow] duration-150 hover:shadow-[0_0_0_3px_var(--mei-color-background-primary-hover)] focus-visible:ring-2 focus-visible:ring-border-focus-ring aria-pressed:border-foreground-icon-secondary"
                    :style="{ background: paper }"
                    :aria-pressed="mood.face.id === profile.face"
                    :aria-label="mood.face.label"
                    :title="mood.face.label"
                    @click="set('face', mood.face.id)"
                  >
                    <span class="mei-agent-mood-float block size-full" :style="{ '--mei-mood-beat': `${index * -0.52}s` }">
                      <MeiAgentFace :face="mood.face.id" view="20 18 60 60" class="size-full" />
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <MeiAgentAvatar
              class="absolute top-[calc(var(--mei-stage-u)*164)] left-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
              :shape="profile.shape"
              :face="profile.face"
              :color="profile.color"
              :size="`calc(var(--mei-stage-u) * 162)`"
              :talking="talking"
              :label="title"
            />

            <div class="mei-agent-stage-arc" role="listbox" :aria-label="props.labels?.shapes ?? '头像形状'">
              <div class="mei-agent-stage-anchor">
                <div
                  v-for="entry in SHAPES"
                  :key="entry.shape.id"
                  class="mei-agent-stage-shape"
                  :style="{ transform: `translate(calc(var(--mei-stage-u) * ${entry.x}), calc(var(--mei-stage-u) * ${entry.y}))` }"
                >
                  <button
                    type="button"
                    role="option"
                    class="flex size-full cursor-pointer items-center justify-center rounded-2xl outline-none transition-[background-color,box-shadow] duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring aria-selected:bg-background-primary-hover aria-selected:shadow-[0_0_0_1px_var(--mei-color-background-primary-active)]"
                    :aria-selected="entry.shape.id === profile.shape"
                    :aria-label="entry.shape.label"
                    :title="entry.shape.label"
                    @click="set('shape', entry.shape.id)"
                  >
                    <svg viewBox="0 0 100 100" class="pointer-events-none size-full overflow-visible" aria-hidden="true" focusable="false">
                      <path :d="entry.shape.d" :fill="paper" :stroke="paper" stroke-width="4" stroke-linejoin="round" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Paper colours: the ten of the palette, and one of the host's own -->
        <div class="mt-[15px] flex justify-center">
          <div
            class="flex items-center gap-1 rounded-full border border-border-button-default bg-foreground-full p-[5px] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
            role="group"
            :aria-label="props.labels?.colours ?? '头像颜色'"
          >
            <button
              v-for="colour in AVATAR_COLORS"
              :key="colour.id"
              type="button"
              class="block size-[26px] shrink-0 cursor-pointer overflow-hidden rounded-full outline-none transition-transform duration-150 hover:scale-110 focus-visible:ring-2 focus-visible:ring-border-focus-ring aria-pressed:scale-110 aria-pressed:ring-2 aria-pressed:ring-foreground-icon-tertiary aria-pressed:ring-offset-[3px] aria-pressed:ring-offset-foreground-full"
              :style="{ background: `radial-gradient(circle closest-side, ${colour.light} 0%, ${colour.dark} 100%)` }"
              :aria-pressed="profile.color === colour.id"
              :aria-label="colour.label"
              :title="colour.label"
              @click="set('color', colour.id)"
            />
            <div class="relative size-[26px] shrink-0">
              <button
                type="button"
                class="block size-full cursor-pointer overflow-hidden rounded-full outline-none transition-transform duration-150 hover:scale-110 focus-visible:ring-2 focus-visible:ring-border-focus-ring aria-pressed:scale-110 aria-pressed:ring-2 aria-pressed:ring-foreground-icon-tertiary aria-pressed:ring-offset-[3px] aria-pressed:ring-offset-foreground-full"
                :style="{ background: 'conic-gradient(from 210deg, #f26d6d, #f3b23c, #8fd14f, #3ec3c9, #5a8cf0, #b06ef0, #f26d6d)' }"
                :aria-pressed="!NAMED_COLORS.has(profile.color)"
                :aria-label="props.labels?.customColor ?? '自定义颜色'"
                :title="props.labels?.customColor ?? '自定义颜色'"
                aria-haspopup="dialog"
                @click="colourInput?.click()"
              />
              <input
                ref="colourInput"
                type="color"
                class="sr-only"
                tabindex="-1"
                :value="pickerValue"
                :aria-label="props.labels?.customColor ?? '自定义颜色'"
                @input="onColourInput"
              />
            </div>
          </div>
        </div>

        <!-- The profile. A rule above each row but the first: `divide-y` would also rule under the last label alone -->
        <div
          class="mt-4 grid grid-cols-[96px_1fr] overflow-hidden rounded-2xl bg-background-primary-hover pr-2.5 [&>*:nth-child(n+3)]:border-t [&>*:nth-child(n+3)]:border-background-primary-active"
        >
          <label :for="`${uid}-name`" class="flex items-center self-stretch text-body-regular text-text-primary">{{ props.labels?.name ?? '名称' }}</label>
          <div class="py-2">
            <input
              :id="`${uid}-name`"
              :value="profile.name"
              :class="FIELD"
              :placeholder="props.labels?.namePlaceholder ?? '简短的名称'"
              @input="field('name')($event)"
            />
          </div>

          <label :for="`${uid}-tagline`" class="flex items-center self-stretch text-body-regular text-text-primary">{{ props.labels?.tagline ?? '一句话介绍' }}</label>
          <div class="py-2">
            <input
              :id="`${uid}-tagline`"
              :value="profile.tagline"
              :class="FIELD"
              :placeholder="props.labels?.taglinePlaceholder ?? '用一句话介绍它'"
              @input="field('tagline')($event)"
            />
          </div>

          <label :for="`${uid}-description`" class="flex items-start self-stretch pt-[18px] text-body-regular text-text-primary">{{ props.labels?.description ?? '描述' }}</label>
          <div class="py-2.5">
            <textarea
              :id="`${uid}-description`"
              :value="profile.description"
              rows="2"
              class="mei-agent-creator-scroll resize-none"
              :class="FIELD"
              :placeholder="props.labels?.descriptionPlaceholder ?? '它能做什么，如何帮你'"
              @input="field('description')($event)"
            />
          </div>
        </div>

        <!-- Preferences: what the app does with the agent -->
        <div class="mt-4 flex flex-col gap-3 rounded-2xl bg-background-primary-hover px-3">
          <div class="flex min-h-14 items-center justify-between gap-3">
            <span class="flex items-center gap-2 text-body-medium text-text-primary">
              <RiGlobalLine class="size-5 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
              {{ props.labels?.language ?? '语言' }}
            </span>
            <MeiSelect v-model="language" size="sm" class-name="max-w-36" popover-class-name="w-44" :aria-label="props.labels?.language ?? '语言'">
              <MeiSelectItem v-for="entry in AGENT_LANGUAGES" :key="entry.id" :id="entry.id">{{ entry.label }}</MeiSelectItem>
            </MeiSelect>
          </div>
          <div class="flex items-center gap-3 pb-3">
            <RiNotification3Line class="size-5 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
            <div class="min-w-0 flex-1">
              <p class="text-body-medium text-text-primary">{{ props.labels?.notifications ?? '通知' }}</p>
              <p class="text-caption-1-regular text-text-secondary">{{ props.labels?.notificationHint ?? '回复就绪时显示通知' }}</p>
            </div>
            <MeiSwitch v-model="notify" size="sm" :aria-label="props.labels?.notifySwitch ?? '回复通知'" />
          </div>
        </div>

        <div class="mt-3 flex flex-col gap-3 rounded-2xl bg-background-primary-hover p-3">
          <div class="flex items-center justify-between gap-3">
            <span class="flex items-center gap-2 text-body-medium text-text-primary">
              <RiSoundModuleLine class="size-5 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
              {{ props.labels?.voice ?? '声音' }}
            </span>
            <div class="flex min-w-0 items-center gap-1">
              <button
                type="button"
                class="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-foreground-icon-secondary outline-none transition-colors duration-150 hover:bg-background-primary-active hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:cursor-not-allowed disabled:opacity-50"
                :class="talking && 'text-foreground-icon-primary'"
                :aria-label="talking ? (props.labels?.stopPreview ?? '停止试听') : (props.labels?.preview ?? '试听声音')"
                :aria-pressed="talking"
                :title="talking ? (props.labels?.stopPreview ?? '停止试听') : (props.labels?.preview ?? '试听声音')"
                :disabled="!hasSpeech"
                @click="preview"
              >
                <RiPauseLine v-if="talking" class="size-[18px]" aria-hidden="true" />
                <RiPlayLine v-else class="size-[18px]" aria-hidden="true" />
              </button>
              <MeiSelect v-model="voice" size="sm" class-name="max-w-36" popover-class-name="w-52" :aria-label="props.labels?.voice ?? '声音'">
                <MeiSelectItem :id="DEVICE_VOICE">{{ props.labels?.deviceVoice ?? '设备默认声音' }}</MeiSelectItem>
                <MeiSelectItem v-if="profile.voice && !voices.some((entry) => entry.name === profile.voice)" :id="profile.voice">{{ profile.voice }}</MeiSelectItem>
                <MeiSelectItem v-for="entry in voices" :key="entry.name" :id="entry.name">{{ entry.name }}</MeiSelectItem>
              </MeiSelect>
            </div>
          </div>
          <div class="flex flex-col gap-2">
            <span class="text-caption-1-regular text-text-secondary">{{ props.labels?.speed ?? '语速' }}</span>
            <MeiSegmentedControl v-model="speed" class="w-full" :aria-label="props.labels?.speed ?? '语速'">
              <MeiSegmentedControlItem v-for="entry in AGENT_SPEECH_SPEEDS" :key="entry.value" :id="String(entry.value)" class="flex-1">
                {{ entry.label }}
              </MeiSegmentedControlItem>
            </MeiSegmentedControl>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's AI Image
 * Generation.
 *
 * An image generation agent's screen on the AI chat shell: prompts in the
 * thread, each answered by a generation frame (see MeiAiGenerationFrame),
 * and, in place of the code panel, a gallery of everything made so far with
 * a download and an overflow menu on each picture.
 *
 *   const generations = [{ id: 'g1', prompt: '芦苇上的苍鹭，水粉画', src: url, ratio: '3 / 4' }];
 *   <MeiAiImageGeneration :generations="generations" v-model:active-id="active" :playing="playing" @send="generate" @download="save" />
 *
 * `send` carries the new prompt; the host makes the picture and appends it.
 * The picture of the active generation is shown live while `playing` lasts.
 */
import type { PageHeaderCrumb } from '@/templates/app-shell/mei-page-header.vue';
import type { TokenInputValue } from '@/base/token-input/token-input-model';
import type { TokenTrigger } from '@/base/token-input/token-input-engine';
import type { ComposerSubmit } from '@/blocks/composer/mei-composer.vue';
import type { ComposerPermission, ModelProvider } from '@/blocks/composer/composer-types';
import type { AiSidebarAction, AiSidebarChat, AiSidebarRepo } from './mei-ai-sidebar.vue';
import type { AiGeneration } from './ai-placeholder-art';
import { aiPlaceholderArt } from './ai-placeholder-art';
import { formatRelativeTime } from '@/foundations/format';
import { RiDownload2Line, RiGalleryLine, RiImageAddLine, RiMoreLine } from '@/icons/generated/index';

export interface AiImageGenerationProps {
  title?: string;
  crumbs?: PageHeaderCrumb[];
  workspace?: string;
  repos?: AiSidebarRepo[];
  activeChatId?: string | null;
  planName?: string;
  planUsed?: number;
  /** Everything made so far, oldest first; the active one is drawn live in the thread. */
  generations?: AiGeneration[];
  activeId?: string;
  defaultActiveId?: string;
  /** The active generation is still being made. */
  playing?: boolean;
  working?: boolean;
  triggers?: TokenTrigger[];
  contained?: boolean;
  /** The model the prompt goes to (`v-model:model`); the catalogue's first by default. */
  model?: string;
  defaultModel?: string;
  /** 0 Low … 5 Max (`v-model:effort`). */
  effort?: number;
  defaultEffort?: number;
  /** What the model may do without asking (`v-model:permission`). Default "auto". */
  permission?: ComposerPermission;
  defaultPermission?: ComposerPermission;
  /** The model catalogue the picker shows. Default MeiUI's starter catalogue. */
  providers?: ModelProvider[];
  /** The status tab's branch. Default "主干". */
  branch?: string;
  /** The project folder the pictures go to (`v-model:project`). Default "海报系列". */
  project?: string;
  defaultProject?: string;
  /** The folders to pick from. */
  projects?: string[];
  /** Percent of the context window used. Default 38. */
  context?: number;
}

const PROMPTS = [
  '丝网印刷网点风格的绿猴',
  '戴着王冠的云，杂志人像',
  '喝汽水的猫，粗单线描边',
  '韩屋里的一家书店，柔和双色',
  '歇脚的跑者，水彩漫画风',
  '漩涡里的花朵，厚涂抽象',
  '橄榄枝上的戴胜，水粉画',
  '穿粉色衣服的读者，蜡笔质感',
  '水下公路，扁平矢量',
  '香水静物，颗粒感霓虹',
  '黄色出租车，刮刀油画',
  '咖啡馆外的骑行快递员，孔版印刷',
];

/** The template's gallery: twelve made pictures, the last one still being made. */
export const AI_IMAGE_GENERATIONS: AiGeneration[] = PROMPTS.map((prompt, index) => ({
  id: `g${index + 1}`,
  prompt,
  src: aiPlaceholderArt(index + 1, index % 3 === 1 ? 300 : 400, index % 3 === 2 ? 400 : 300),
  ratio: index % 3 === 2 ? '3 / 4' : index % 3 === 1 ? '1 / 1' : '4 / 3',
  when: index === 0 ? '刚刚' : formatRelativeTime(Date.now() - (index + 1) * 60_000 * 4),
}));

export const AI_IMAGE_REPOS: AiSidebarRepo[] = [
  {
    name: '工作室插画',
    chats: [
      { id: 'i1', title: '海报系列', time: '刚刚' },
      { id: 'i2', title: '包装样机', time: '昨天' },
      { id: 'i3', title: '杂志人像', time: '星期一' },
    ],
  },
  {
    name: '品牌插画',
    chats: [
      { id: 'i4', title: '吉祥物探索', time: '星期二' },
      { id: 'i5', title: '新手引导配图', time: '上周' },
    ],
  },
];
</script>

<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiDropdown from '@/base/dropdown/mei-dropdown.vue';
import MeiDropdownGroup from '@/base/dropdown/mei-dropdown-group.vue';
import MeiDropdownItem from '@/base/dropdown/mei-dropdown-item.vue';
import MeiDropdownPopover from '@/base/dropdown/mei-dropdown-popover.vue';
import MeiDropdownTrigger from '@/base/dropdown/mei-dropdown-trigger.vue';
import MeiAgentMessage from '@/templates/chat-starter/mei-agent-chat-message.vue';
import MeiAgentThinking from '@/blocks/agent-thinking/mei-agent-thinking.vue';
import MeiComposerPanel from '@/blocks/composer/mei-composer-panel.vue';
import { MODEL_PROVIDERS } from '@/blocks/composer/composer-types';
import { useControllable } from '@/aria/controllable';
import { RiFileList3Line } from '@/icons/generated/index';
import { downloadUrl } from '@/utils/download';
import MeiAiSidebar from './mei-ai-sidebar.vue';
import MeiAiWorkspace from './mei-ai-workspace.vue';
import MeiAiGenerationFrame from './mei-ai-generation-frame.vue';

defineOptions({ name: 'MeiAiImageGeneration' });

const props = withDefaults(defineProps<AiImageGenerationProps>(), {
  title: undefined,
  crumbs: () => [],
  workspace: '拾光工作室',
  repos: () => AI_IMAGE_REPOS,
  activeChatId: 'i1',
  planName: '工作室版',
  planUsed: 0.58,
  generations: () => AI_IMAGE_GENERATIONS,
  activeId: undefined,
  defaultActiveId: 'g1',
  playing: true,
  working: false,
  triggers: () => [],
  contained: false,
  model: undefined,
  defaultModel: 'openai/gpt-5-mini',
  effort: undefined,
  defaultEffort: 2,
  permission: undefined,
  defaultPermission: 'auto',
  providers: () => MODEL_PROVIDERS,
  branch: '主干',
  project: undefined,
  defaultProject: '海报系列',
  projects: () => ['海报系列', '包装设计', '杂志插画'],
  context: 38,
});
const emit = defineEmits<{
  send: [submission: ComposerSubmit];
  stop: [];
  selectChat: [chat: AiSidebarChat, repo: string];
  action: [action: AiSidebarAction];
  upgrade: [];
  'update:activeId': [id: string];
  'update:model': [model: string];
  'update:effort': [effort: number];
  'update:permission': [permission: ComposerPermission];
  'update:project': [project: string];
  select: [generation: AiGeneration];
  /** "下载" was pressed on a picture. MeiUI saves it first (a new tab when the browser will not let it). */
  download: [generation: AiGeneration];
  more: [generation: AiGeneration];
  copy: [prompt: string];
  feedback: [generation: AiGeneration, verdict: 'up' | 'down'];
  regenerate: [generation: AiGeneration];
  /** The active picture's countdown is over: the host gives it its `src`, and it is uncovered. */
  ready: [generation: AiGeneration];
  revealed: [generation: AiGeneration];
  navigate: [crumb: PageHeaderCrumb];
}>();

const activeId = useControllable<string>(
  () => props.activeId,
  () => props.defaultActiveId ?? props.generations[0]?.id ?? '',
  (next) => emit('update:activeId', next),
);
const active = computed(() => props.generations.find((generation) => generation.id === activeId.value) ?? props.generations[0]);
/** The thread: every generation before the active one, finished; then the active one, live. */
const earlier = computed(() => props.generations.filter((generation) => generation.id !== active.value?.id));
/** The gallery, newest first. */
const gallery = computed(() => [...props.generations].reverse());

const title = computed(() => props.title ?? '海报系列');
const draft = shallowRef<TokenInputValue | undefined>();
const TABS = [{ id: 'gallery', label: '画廊', icon: RiGalleryLine }];
const submit = (submission: ComposerSubmit) => emit('send', submission);

/* The composer's choices, each controlled when the host binds it and kept here otherwise */
const model = useControllable<string>(
  () => props.model,
  () => props.defaultModel,
  (next) => emit('update:model', next),
);
const effort = useControllable<number>(
  () => props.effort,
  () => props.defaultEffort,
  (next) => emit('update:effort', next),
);
const permission = useControllable<ComposerPermission>(
  () => props.permission,
  () => props.defaultPermission,
  (next) => emit('update:permission', next),
);
const project = useControllable<string>(
  () => props.project,
  () => props.defaultProject,
  (next) => emit('update:project', next),
);

/** "下载" saves the picture through MeiUI, then tells the host which one it was. */
const download = async (generation: AiGeneration) => {
  emit('download', generation);
  if (generation.src) await downloadUrl(generation.src, generation.alt || undefined);
};
</script>

<template>
  <MeiAiWorkspace
    :title="title"
    :crumbs="props.crumbs"
    :tabs="TABS"
    :contained="props.contained"
    @navigate="emit('navigate', $event)"
  >
    <template #sidebar="{ mobile }">
      <MeiAiSidebar
        :workspace="props.workspace"
        :repos="props.repos"
        :active-chat-id="props.activeChatId"
        :plan-name="props.planName"
        :plan-used="props.planUsed"
        :actions="[{ id: 'agent', label: '新建生成', icon: RiImageAddLine }, { id: 'automation', label: '风格', icon: RiFileList3Line }, { id: 'action', label: '自定义操作', icon: RiMoreLine }]"
        :mobile="Boolean(mobile)"
        @select-chat="(chat, repo) => emit('selectChat', chat, repo)"
        @action="emit('action', $event)"
        @upgrade="emit('upgrade')"
      />
    </template>

    <template #thread>
      <div class="mx-auto flex w-full max-w-[640px] flex-col gap-4 px-2 pb-4">
        <template v-for="generation in earlier" :key="generation.id">
          <MeiAgentMessage role="user" :text="generation.prompt" />
          <MeiAiGenerationFrame :prompt="generation.prompt" :src="generation.src" :alt="generation.alt ?? generation.prompt" :aspect="generation.ratio ?? '4 / 3'" :playing="false" @copy="emit('copy', generation.prompt)" @feedback="(verdict) => emit('feedback', generation, verdict)" @regenerate="emit('regenerate', generation)" />
        </template>
        <MeiAgentMessage v-if="active" role="user" :text="active.prompt" />
        <MeiAiGenerationFrame
          v-if="active"
          :key="active.id"
          :prompt="active.prompt"
          :src="active.src"
          :alt="active.alt ?? active.prompt"
          :aspect="active.ratio ?? '4 / 3'"
          :playing="props.playing"
          :progress="active.progress"
          :stage-label="active.stage"
          :download-name="active.alt || undefined"
          @ready="active && emit('ready', active)"
          @revealed="active && emit('revealed', active)"
          @copy="active && emit('copy', active.prompt)"
          @feedback="(verdict) => active && emit('feedback', active, verdict)"
          @regenerate="active && emit('regenerate', active)"
          @download="active && emit('download', active)"
        />
        <MeiAgentThinking v-if="props.working" variant="stars" label="生成中" />
      </div>
    </template>

    <template #composer>
      <div class="mx-auto w-full max-w-[640px]">
        <MeiComposerPanel
          v-model:value="draft"
          v-model:model="model"
          v-model:effort="effort"
          v-model:permission="permission"
          v-model:project="project"
          :working="props.working"
          :triggers="props.triggers"
          :providers="props.providers"
          :branch="props.branch"
          :projects="props.projects"
          :context="props.context"
          :show-mic="false"
          aria-label="提示词"
          placeholder="描述想要的画面"
          @submit="submit"
          @stop="emit('stop')"
        />
      </div>
    </template>

    <template #panel>
      <!-- The gallery: a masonry of everything made, newest first, with a download and more on each -->
      <div class="columns-2 gap-2 p-2 [column-fill:_balance]">
        <div v-for="generation in gallery" :key="generation.id" class="group relative mb-2 break-inside-avoid overflow-hidden rounded-xl" :class="generation.id === active?.id && 'ring-2 ring-border-focus-ring'">
          <button type="button" class="block w-full cursor-pointer outline-none" :aria-label="generation.prompt" @click="emit('select', generation)">
            <!-- A picture still being made waits as a breathing tile -->
            <img v-if="generation.src" :src="generation.src" :alt="generation.alt ?? generation.prompt" class="block w-full" loading="lazy" />
            <span v-else class="mei-ai-waiting block aspect-[4/3] w-full animate-pulse rounded-xl bg-background-secondary-default" aria-hidden="true" />
          </button>
          <div class="absolute right-1.5 bottom-1.5 flex items-center gap-1 opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100">
            <MeiButton size="xs" variant="secondary" class="shadow-sm" :leading-icon="RiDownload2Line" @click="download(generation)">下载</MeiButton>
            <MeiDropdown>
              <MeiDropdownTrigger class="flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border-button-default bg-foreground-full text-foreground-icon-primary shadow-sm outline-none hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring" aria-label="更多">
                <RiMoreLine class="size-4" aria-hidden="true" />
              </MeiDropdownTrigger>
              <MeiDropdownPopover aria-label="更多" panel-class-name="w-[180px]">
                <MeiDropdownGroup>
                  <MeiDropdownItem @select="emit('more', generation)">用作参考</MeiDropdownItem>
                  <MeiDropdownItem @select="emit('regenerate', generation)">重新生成</MeiDropdownItem>
                  <MeiDropdownItem @select="emit('copy', generation.prompt)">复制提示词</MeiDropdownItem>
                </MeiDropdownGroup>
              </MeiDropdownPopover>
            </MeiDropdown>
          </div>
        </div>
      </div>
    </template>
  </MeiAiWorkspace>
</template>

/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API of BoardUI Pro's composer family (Composer, ComposerPanel,
 * PermissionMenu, ModelPicker, ComposerStatusTab, attachments).
 *
 * The data behind the composer controls: the permission modes, the effort
 * levels, a default model catalogue, and the shape of an attachment.
 */
import type { Component } from 'vue';
import { RiShieldCheckLine, RiSpeedUpLine, RiTaskLine } from '@/icons/generated/index';

/* ------------------------------------------------------ permissions */

/** How much an agent is allowed to do on its own. */
export type ComposerPermission = 'auto' | 'plan' | 'bypass';

export interface PermissionMode {
  id: ComposerPermission;
  label: string;
  description: string;
  icon: Component;
}

export const PERMISSION_MODES: PermissionMode[] = [
  {
    id: 'auto',
    label: '自动',
    description: '自行读取和修改，遇到有风险的操作会先询问你。',
    icon: RiSpeedUpLine,
  },
  {
    id: 'plan',
    label: '规划',
    description: '只读，不做修改。每一处改动都要等你确认。',
    icon: RiTaskLine,
  },
  {
    id: 'bypass',
    label: '全部放行',
    description: '不做任何询问。速度最快，也最需要你信任它。',
    icon: RiShieldCheckLine,
  },
];

export const permissionMode = (id: ComposerPermission | undefined): PermissionMode =>
  PERMISSION_MODES.find((mode) => mode.id === id) ?? PERMISSION_MODES[0]!;

/* ------------------------------------------------- models and effort */

/**
 * Effort, from 0 (Low) to 5 (Max): how long a model thinks before it answers.
 * The values are ids; MeiModelPicker maps each one to its Chinese label for display.
 */
export const EFFORT_LEVELS = ['Low', 'Medium', 'High', 'Extra high', 'Max', 'Extended'] as const; // check-copy:ignore — ids, not copy
export type ComposerEffort = (typeof EFFORT_LEVELS)[number];

export interface ModelProviderModel {
  /** `provider/model`, e.g. "openai/gpt-5-mini". */
  id: string;
  name: string;
}

export interface ModelProvider {
  id: string;
  name: string;
  /** A logo: an image URL or an icon component. Providers without one show their initial. */
  logo?: string | Component;
  models: ModelProviderModel[];
}

/** A starter catalogue. Pass your own `providers` to the pickers to replace it. */
export const MODEL_PROVIDERS: ModelProvider[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    models: [
      { id: 'openai/gpt-5', name: 'GPT-5' },
      { id: 'openai/gpt-5-mini', name: 'GPT-5 Mini' },
      { id: 'openai/gpt-4.1', name: 'GPT-4.1' },
    ],
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    models: [
      { id: 'anthropic/claude-opus-4-1', name: 'Claude Opus 4.1' },
      { id: 'anthropic/claude-sonnet-4-5', name: 'Claude Sonnet 4.5' },
      { id: 'anthropic/claude-haiku-4-5', name: 'Claude Haiku 4.5' },
    ],
  },
  {
    id: 'google',
    name: 'Google',
    models: [
      { id: 'google/gemini-2.5-pro', name: 'Gemini 2.5 Pro' },
      { id: 'google/gemini-2.5-flash', name: 'Gemini 2.5 Flash' },
    ],
  },
  {
    id: 'mistral',
    name: 'Mistral',
    models: [
      // check-copy:ignore — a model's product name, written as its maker does
      { id: 'mistral/mistral-large-2', name: 'Mistral Large 2' },
      { id: 'mistral/codestral', name: 'Codestral' },
    ],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    models: [
      { id: 'deepseek/deepseek-chat', name: 'DeepSeek Chat' },
      { id: 'deepseek/deepseek-reasoner', name: 'DeepSeek Reasoner' },
    ],
  },
  {
    id: 'xai',
    name: 'xAI',
    models: [
      { id: 'xai/grok-4', name: 'Grok 4' },
      { id: 'xai/grok-3-mini', name: 'Grok 3 Mini' },
    ],
  },
];

export interface ResolvedModel {
  provider: ModelProvider;
  model: ModelProviderModel;
}

/** The provider and model entry a model id refers to, when the catalogue has it. */
export function resolveModel(providers: ModelProvider[], modelId: string | undefined): ResolvedModel | undefined {
  if (!modelId) return undefined;
  for (const provider of providers) {
    const model = provider.models.find((entry) => entry.id === modelId);
    if (model) return { provider, model };
  }
  return undefined;
}

/** "openai/gpt-5-mini" reads as "gpt-5-mini" when the catalogue does not know it. */
export function shortModelId(modelId: string): string {
  const slash = modelId.lastIndexOf('/');
  return slash === -1 ? modelId : modelId.slice(slash + 1);
}

/* ----------------------------------------------------- attachments */

export type ComposerAttachmentKind = 'image' | 'document' | 'spreadsheet' | 'presentation' | 'code' | 'video';

export interface ComposerAttachment {
  id: string;
  name: string;
  kind: ComposerAttachmentKind;
  /** The image to show, for the image kind. */
  src?: string;
  /**
   * How far an upload is, 0–100. A number means it is still uploading and
   * draws the ring; `undefined` means it has landed.
   */
  progress?: number;
}

const EXTENSIONS: Record<Exclude<ComposerAttachmentKind, 'image'>, string[]> = {
  document: ['doc', 'docx', 'pdf', 'txt', 'md', 'rtf', 'odt'],
  spreadsheet: ['xls', 'xlsx', 'csv', 'ods', 'numbers'],
  presentation: ['ppt', 'pptx', 'key', 'odp'],
  code: ['js', 'jsx', 'ts', 'tsx', 'vue', 'py', 'go', 'rs', 'java', 'json', 'html', 'css', 'sh', 'sql'],
  video: ['mp4', 'mov', 'webm', 'avi', 'mkv'],
};

/** What kind of tile a file gets, from its MIME type and then its extension. */
export function attachmentKindOf(file: Pick<File, 'name' | 'type'>): ComposerAttachmentKind {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  for (const [kind, list] of Object.entries(EXTENSIONS) as [Exclude<ComposerAttachmentKind, 'image'>, string[]][]) {
    if (list.includes(extension)) return kind;
  }
  return 'document';
}

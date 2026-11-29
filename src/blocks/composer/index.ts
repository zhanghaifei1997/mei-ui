/* Composer：聊天输入框家族（原创实现，对标 BoardUI Pro 的 composer / composer-panel / composer-attachments）。 */
export { default as MeiComposer } from './mei-composer.vue';
export type { ComposerLabels, ComposerProps, ComposerSubmit } from './mei-composer.vue';
export { MeiGlassComposer } from './mei-glass-composer';
export type { MeiGlassComposerProps } from './mei-glass-composer';
export { default as MeiComposerPanel } from './mei-composer-panel.vue';
export type { ComposerPanelLabels, ComposerPanelProps } from './mei-composer-panel.vue';
export { default as MeiChatComposer } from './mei-chat-composer.vue';
export type { ChatComposerProps } from './mei-chat-composer.vue';
export { default as MeiPermissionMenu } from './mei-permission-menu.vue';
export type { PermissionMenuLabels, PermissionMenuProps } from './mei-permission-menu.vue';
export { default as MeiModelPicker } from './mei-model-picker.vue';
export type { ModelPickerLabels, ModelPickerProps } from './mei-model-picker.vue';
export { default as MeiComposerStatusTab } from './mei-composer-status-tab.vue';
export type { ComposerStatusTabLabels, ComposerStatusTabProps } from './mei-composer-status-tab.vue';
export { default as MeiComposerStatusBar } from './mei-composer-status-bar.vue';
export type { ComposerMode, ComposerStatusBarLabels, ComposerStatusBarProps } from './mei-composer-status-bar.vue';
export { default as MeiContextRing } from './mei-context-ring.vue';
export type { ContextRingProps } from './mei-context-ring.vue';
export { default as MeiComposerAttachments } from './mei-composer-attachments.vue';
export type { ComposerAttachmentsProps } from './mei-composer-attachments.vue';
export { default as MeiComposerAttachmentStrip } from './mei-composer-attachment-strip.vue';
export type { ComposerAttachmentStripProps } from './mei-composer-attachment-strip.vue';
export { default as MeiComposerAttachmentTile } from './mei-composer-attachment-tile.vue';
export type { ComposerAttachmentTileProps } from './mei-composer-attachment-tile.vue';
export {
  EFFORT_LEVELS,
  MODEL_PROVIDERS,
  PERMISSION_MODES,
  attachmentKindOf,
  permissionMode,
  resolveModel,
  shortModelId,
} from './composer-types';
export type {
  ComposerAttachment,
  ComposerAttachmentKind,
  ComposerEffort,
  ComposerPermission,
  ModelProvider,
  ModelProviderModel,
  PermissionMode,
  ResolvedModel,
} from './composer-types';

/* Chat Starter：免费组件搭成的流式聊天模板（对应上游 templates/chat-starter）。 */
export { default as MeiAgentChat } from './mei-agent-chat.vue';
export type { AgentChatProps } from './mei-agent-chat.vue';
export { starterNav } from './mei-agent-chat.vue';

export { default as MeiAgentChatHistory } from './mei-agent-chat-history.vue';
export type { AgentChatHistoryProps } from './mei-agent-chat-history.vue';
export { default as MeiAgentChatThreadRow } from './mei-agent-chat-thread-row.vue';
export type { AgentChatThreadRowProps } from './mei-agent-chat-thread-row.vue';
export { default as MeiAgentChatAccountMenu } from './mei-agent-chat-account-menu.vue';
export type { AgentChatAccountMenuProps } from './mei-agent-chat-account-menu.vue';
export { default as MeiAgentChatActions } from './mei-agent-chat-actions.vue';
export type { AgentChatActionsProps } from './mei-agent-chat-actions.vue';
export { default as MeiAgentMessage } from './mei-agent-chat-message.vue';
export type {
  AgentMessageProps,
  AgentMessageAction,
  AgentMessageMarkdownSlot,
  AgentMessageToolSlot,
  AgentMessageFileSlot,
  AgentMessageActionsSlot,
} from './mei-agent-chat-message.vue';
export { default as MeiAgentComposer } from './mei-agent-composer.vue';
export type { AgentComposerProps, AgentComposerSubmit, AgentComposerUpload, AgentComposerFile } from './mei-agent-composer.vue';
export { composerToText, composerFromText } from './mei-agent-composer.vue';

/* 流式契约与无界面的组合函数：只要零件、不要整屏的使用方从这里取。 */
export type {
  AgentRole,
  AgentMessage,
  AgentMessagePart,
  AgentStreamChunk,
  AgentChatStatus,
  AgentChatFinishState,
  AgentChatSendContext,
  AgentChatBackend,
} from './agent-chat-types';
export { applyAgentChunk, agentMessageText, newMessageId } from './agent-chat-types';
export type { UseAgentChat, UseAgentChatOptions, AgentChatSendOptions } from './use-agent-chat';
export { useAgentChat } from './use-agent-chat';
export type { SseFrame, SseMapContext, SseBackendOptions, StreamBackendRequestOptions, UiMessageStreamBackendOptions, OpenAiBackendOptions, OpenAiMapContext, FetchLike } from './stream-backends';
export { createOpenAiBackend, createSseBackend, createUiMessageStreamBackend, mapOpenAiChunk, mapUiMessageStreamFrame, readSse, toOpenAiMessages } from './stream-backends';
export { createDemoBackend, splitStreamChunks } from './demo-backend';
export type { DemoBackendOptions } from './demo-backend';
export { pickDemoAnswer, pickDemoTurn } from './demo-answers';
export type { DemoAnswer } from './demo-answers';

export type { ChatThreadSummary, StoredThread } from './chat-starter-types';
export { isStoredThread } from './chat-starter-types';
export { CHAT_DEMO_STORAGE_KEY, CHAT_THREADS_STORAGE_KEY, MAX_THREADS, measureStoredBytes, newThreadId, orderThreads, readThreads, writeThreads } from './chat-starter-storage';

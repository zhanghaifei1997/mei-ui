/**
 * MeiUI's own streaming-chat contract. Ported from BoardUI
 * 'components/application/agent-chat' (MIT) in shape, but it does not depend
 * on the AI SDK: a conversation is a list of messages made of typed parts, a
 * backend is an async iterable of chunks, and anything that can produce those
 * chunks on the other side of a wire can drive `MeiAgentChat`.
 *
 * Three backends ship with the template:
 *   - `createUiMessageStreamBackend` — the AI SDK's UI message stream over
 *     SSE, the endpoint contract of BoardUI's React starter;
 *   - `createSseBackend` — any SSE endpoint, with a `map` function that turns
 *     one frame into chunks (`mapOpenAiChunk` covers OpenAI-style streams);
 *   - `createDemoBackend` — scripted answers, for previews and tests.
 */

export type AgentRole = 'user' | 'assistant' | 'system';

/** What a message is made of. Text alone for a plain conversation; reasoning, tool calls and files as the backend reports them. */
export type AgentMessagePart =
  | { type: 'text'; text: string; id?: string }
  | { type: 'reasoning'; text: string; state?: 'streaming' | 'done'; id?: string }
  | {
      type: 'tool';
      /** Matches the `id` of the `tool-call` / `tool-result` chunks that describe the same call. */
      toolCallId: string;
      toolName: string;
      input?: unknown;
      output?: unknown;
      state: 'running' | 'complete' | 'error';
      error?: string;
    }
  | { type: 'file'; url: string; mediaType: string; name?: string };

export interface AgentMessage {
  id: string;
  role: AgentRole;
  parts: AgentMessagePart[];
  /** Epoch milliseconds, for the transcript's hover timestamp. */
  createdAt?: number;
  /** Free-form: a backend may tag what answered (model, provider). */
  metadata?: Record<string, unknown>;
}

/** One step of a reply as it streams in. Ids are optional for text and reasoning: a chunk without one continues the latest part of its type. */
export type AgentStreamChunk =
  | { type: 'start'; messageId?: string }
  | { type: 'text-delta'; delta: string; id?: string }
  | { type: 'text-end'; id?: string }
  | { type: 'reasoning-delta'; delta: string; id?: string }
  | { type: 'reasoning-end'; id?: string }
  | { type: 'tool-call'; id: string; toolName: string; input?: unknown }
  | { type: 'tool-input-delta'; id: string; delta: string }
  | { type: 'tool-result'; id: string; output?: unknown; error?: string }
  | { type: 'file'; url: string; mediaType: string; name?: string }
  | { type: 'finish'; finishReason?: string }
  | { type: 'error'; error: string };

export type AgentChatStatus = 'ready' | 'submitted' | 'streaming' | 'error';

/** How the chat ended a turn, for `onFinish`. */
export type AgentChatFinishState = 'complete' | 'stopped' | 'error';

export interface AgentChatSendContext {
  /** Aborted by Stop, or by the component unmounting. A backend must stop reading once it fires. */
  signal: AbortSignal;
  /** Whatever the caller passed to `sendMessage`, to merge into the request. */
  body?: Record<string, unknown>;
}

/**
 * A streaming backend: everything `MeiAgentChat` needs to talk to a model.
 *
 *   const backend: AgentChatBackend = {
 *     async *send(messages, { signal }) {
 *       const response = await fetch('/api/chat', { method: 'POST', body: JSON.stringify({ messages }), signal });
 *       for await (const frame of readSse(response)) {
 *         yield* mapOpenAiChunk(frame.data); // or any mapping of your own
 *       }
 *     },
 *   };
 *   <MeiAgentChat :backend="backend" />
 */
export interface AgentChatBackend {
  /** The conversation so far, ending with the message to answer. Yields the chunks of the reply. */
  send(messages: AgentMessage[], context: AgentChatSendContext): AsyncIterable<AgentStreamChunk>;
}

/** Folds one chunk into the parts of the message being written. Pure; `useAgentChat` and the SSE backends share it. */
export function applyAgentChunk(parts: AgentMessagePart[], chunk: AgentStreamChunk): AgentMessagePart[] {
  const lastIndexOf = (type: AgentMessagePart['type'], id?: string) => {
    for (let index = parts.length - 1; index >= 0; index--) {
      const part = parts[index];
      if (part === undefined || part.type !== type) continue;
      if (id !== undefined && (part as { id?: string }).id !== id) continue;
      return index;
    }
    return -1;
  };
  const replace = (index: number, part: AgentMessagePart) => parts.map((current, at) => (at === index ? part : current));

  switch (chunk.type) {
    case 'start':
      return parts;
    case 'text-delta': {
      const index = lastIndexOf('text', chunk.id);
      if (index === -1) return [...parts, { type: 'text', text: chunk.delta, id: chunk.id }];
      const current = parts[index];
      if (current === undefined || current.type !== 'text') return parts;
      return replace(index, { ...current, text: current.text + chunk.delta });
    }
    case 'text-end':
      return parts;
    case 'reasoning-delta': {
      const index = lastIndexOf('reasoning', chunk.id);
      if (index === -1) return [...parts, { type: 'reasoning', text: chunk.delta, state: 'streaming', id: chunk.id }];
      const current = parts[index];
      if (current === undefined || current.type !== 'reasoning' || current.state === 'done') {
        return [...parts, { type: 'reasoning', text: chunk.delta, state: 'streaming', id: chunk.id }];
      }
      return replace(index, { ...current, text: current.text + chunk.delta });
    }
    case 'reasoning-end': {
      const index = lastIndexOf('reasoning', chunk.id);
      const current = parts[index];
      if (index === -1 || current === undefined || current.type !== 'reasoning') return parts;
      return replace(index, { ...current, state: 'done' });
    }
    case 'tool-call': {
      const index = parts.findIndex((part) => part.type === 'tool' && part.toolCallId === chunk.id);
      const next: AgentMessagePart = { type: 'tool', toolCallId: chunk.id, toolName: chunk.toolName, input: chunk.input, state: 'running' };
      return index === -1 ? [...parts, next] : replace(index, next);
    }
    case 'tool-input-delta': {
      // The arguments arrive as text before they are parsed; kept as text until the backend sends the whole input
      const index = parts.findIndex((part) => part.type === 'tool' && part.toolCallId === chunk.id);
      const current = parts[index];
      if (index === -1) {
        return [...parts, { type: 'tool', toolCallId: chunk.id, toolName: '', input: chunk.delta, state: 'running' }];
      }
      if (current === undefined || current.type !== 'tool') return parts;
      const input = typeof current.input === 'string' ? current.input + chunk.delta : chunk.delta;
      return replace(index, { ...current, input });
    }
    case 'tool-result': {
      const index = parts.findIndex((part) => part.type === 'tool' && part.toolCallId === chunk.id);
      const settled: AgentMessagePart = {
        type: 'tool',
        toolCallId: chunk.id,
        toolName: '',
        output: chunk.output,
        state: chunk.error ? 'error' : 'complete',
        error: chunk.error,
      };
      if (index === -1) return [...parts, settled];
      const current = parts[index];
      if (current === undefined || current.type !== 'tool') return parts;
      return replace(index, { ...current, ...settled, toolName: current.toolName || settled.toolName, input: current.input });
    }
    case 'file':
      return [...parts, { type: 'file', url: chunk.url, mediaType: chunk.mediaType, name: chunk.name }];
    case 'finish':
      // Whatever was still streaming has stopped: the turn is over
      return parts.map((part) => (part.type === 'reasoning' && part.state !== 'done' ? { ...part, state: 'done' } : part));
    case 'error':
      return parts;
  }
}

/** The text of a message's text parts, joined. What a transcript, a title or a clipboard wants. */
export function agentMessageText(message: Pick<AgentMessage, 'parts'> | AgentMessagePart[]): string {
  const parts = Array.isArray(message) ? message : message.parts;
  return parts
    .filter((part): part is { type: 'text'; text: string; id?: string } => part.type === 'text')
    .map((part) => part.text)
    .join('');
}

/** A new message id. `randomUUID` needs a secure context, so there is a fallback for plain-http previews. */
export function newMessageId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `m-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

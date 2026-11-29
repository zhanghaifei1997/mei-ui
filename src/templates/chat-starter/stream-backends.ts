/**
 * Streaming backends for `MeiAgentChat` (and `useAgentChat`), none of which
 * needs the AI SDK:
 *
 *   - `readSse` — one Server-Sent-Events response as async frames;
 *   - `createUiMessageStreamBackend` — POSTs the conversation and reads the
 *     AI SDK's *UI message stream* over SSE. This is the endpoint contract of
 *     BoardUI's React starter (`result.toUIMessageStreamResponse()` on the
 *     server), so a server written for it works here unchanged;
 *   - `createOpenAiBackend` — any OpenAI-compatible `/chat/completions` stream
 *     (text, reasoning and tool calls), with a hook for custom frames;
 *   - `createSseBackend` — the same plumbing with a `map` of your own.
 */
import type { AgentChatBackend, AgentMessage, AgentStreamChunk } from './agent-chat-types';

/* ------------------------------------------------------------------ SSE */

/** One event of an SSE stream. `event` is `message` when the server sent no `event:` line. */
export interface SseFrame {
  event: string;
  data: string;
  id?: string;
}

/**
 * Reads a `text/event-stream` response frame by frame: blank-line separated
 * events, `event:` / `data:` / `id:` fields, multi-line data joined with
 * newlines, comment lines (`: heartbeat`) skipped. A stream that ends or
 * errors mid-event (Stop aborts the fetch) is released and ends the loop.
 *
 *   for await (const frame of readSse(response)) { … frame.event, frame.data … }
 */
export async function* readSse(response: Response): AsyncGenerator<SseFrame> {
  if (!response.body) throw new Error('流式响应没有可读取的正文');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let event = '';
  let data: string[] = [];
  let id: string | undefined;

  const take = (): SseFrame | null => {
    const frame = data.length > 0 || event !== '' ? { event: event || 'message', data: data.join('\n'), id } : null;
    event = '';
    data = [];
    id = undefined;
    return frame;
  };

  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline = buffer.indexOf('\n');
      while (newline !== -1) {
        const line = buffer.slice(0, newline).replace(/\r$/, '');
        buffer = buffer.slice(newline + 1);
        newline = buffer.indexOf('\n');
        if (line === '') {
          const frame = take();
          if (frame) yield frame;
          continue;
        }
        if (line.startsWith(':')) continue;
        const colon = line.indexOf(':');
        const field = colon === -1 ? line : line.slice(0, colon);
        let text = colon === -1 ? '' : line.slice(colon + 1);
        if (text.startsWith(' ')) text = text.slice(1);
        if (field === 'event') event = text;
        else if (field === 'data') data.push(text);
        else if (field === 'id') id = text;
      }
    }
    buffer += decoder.decode();
    if (buffer.trim() !== '') {
      // A last line without a newline terminator
      const colon = buffer.indexOf(':');
      const field = colon === -1 ? buffer.trim() : buffer.slice(0, colon);
      if (field === 'data') data.push(buffer.slice(colon + 1).trimStart());
      else if (field === 'event') event = buffer.slice(colon + 1).trim();
    }
    const frame = take();
    if (frame) yield frame;
  } finally {
    reader.releaseLock();
  }
}

/* ------------------------------------------------------- request plumbing */

export type FetchLike = (input: string | URL, init?: RequestInit) => Promise<Response>;

export interface StreamBackendRequestOptions {
  /** Request headers, merged over `Content-Type: application/json`. A function is called for each request (a token that changes). */
  headers?: HeadersInit | (() => HeadersInit);
  /** `include` to send cookies across origins. */
  credentials?: RequestCredentials;
  /** A fetch of the host's (one with an auth interceptor, a mocked one in tests). */
  fetch?: FetchLike;
}

function requestFetch(options: StreamBackendRequestOptions): FetchLike {
  const fetcher = options.fetch ?? ((input, init) => globalThis.fetch(input, init));
  return (input, init) => fetcher(input, init);
}

function requestInit(options: StreamBackendRequestOptions, body: unknown, signal: AbortSignal): RequestInit {
  const headers = new Headers(typeof options.headers === 'function' ? options.headers() : options.headers);
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  return { method: 'POST', headers, credentials: options.credentials, body: JSON.stringify(body), signal };
}

async function requestStream(url: string, init: RequestInit, fetch: FetchLike): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    // `fetch` aborts with a DOMException; anything else is a network failure
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new Error(`无法连接到 ${url}：${error instanceof Error ? error.message : String(error)}`);
  }
  if (!response.ok) throw new Error(`请求失败（HTTP ${response.status}）${response.status === 404 ? '：接口不存在' : ''}`);
  return response;
}

/* --------------------------------------------- AI SDK UI message stream */

/** One JSON frame of the AI SDK's UI message stream → chunks. Exported for tests and for custom readers. */
export function mapUiMessageStreamFrame(frame: SseFrame): AgentStreamChunk | AgentStreamChunk[] | null {
  if (frame.data.trim() === '' || frame.data.trim() === '[DONE]') return null;
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(frame.data) as Record<string, unknown>;
  } catch {
    return null;
  }
  const type = parsed.type;
  switch (type) {
    case 'text-start':
    case 'text-delta':
      return { type: 'text-delta', id: parsed.id as string | undefined, delta: (parsed.delta as string | undefined) ?? '' };
    case 'text-end':
      return { type: 'text-end', id: parsed.id as string | undefined };
    case 'reasoning-start':
    case 'reasoning-delta':
      return { type: 'reasoning-delta', id: parsed.id as string | undefined, delta: (parsed.delta as string | undefined) ?? '' };
    case 'reasoning-end':
      return { type: 'reasoning-end', id: parsed.id as string | undefined };
    case 'tool-input-start':
      return { type: 'tool-call', id: parsed.toolCallId as string, toolName: (parsed.toolName as string) ?? '' };
    case 'tool-input-delta':
      return { type: 'tool-input-delta', id: parsed.toolCallId as string, delta: (parsed.inputTextDelta as string) ?? '' };
    case 'tool-input-available':
      return { type: 'tool-call', id: parsed.toolCallId as string, toolName: (parsed.toolName as string) ?? '', input: parsed.input };
    case 'tool-output-available':
      return { type: 'tool-result', id: parsed.toolCallId as string, output: parsed.output };
    case 'tool-output-error':
      return { type: 'tool-result', id: parsed.toolCallId as string, error: (parsed.errorText as string) ?? '工具执行失败' };
    case 'file':
      return { type: 'file', url: parsed.url as string, mediaType: (parsed.mediaType as string) ?? 'application/octet-stream', name: parsed.filename as string | undefined };
    case 'error':
      return { type: 'error', error: (parsed.errorText as string) ?? '服务端返回了错误' };
    case 'abort':
    case 'finish':
      return { type: 'finish' };
    default:
      // start, start-step, finish-step, source-*, data-*, raw-* carry nothing the transcript shows
      return null;
  }
}

export interface UiMessageStreamBackendOptions extends StreamBackendRequestOptions {
  /** The UI-message-stream route. Default `/api/chat`. */
  api?: string;
}

/**
 * Talks to the starter's endpoint contract:
 *
 *   POST /api/chat  { id, messageId, trigger: 'submit-message', messages, …body }
 *   → text/event-stream of UI message stream chunks (`data: {"type":"text-delta",…}`)
 *
 * A server using the AI SDK answers it with `result.toUIMessageStreamResponse()`;
 * the request body is what `readUIMessages` / `convertToModelMessages` expect.
 */
export function createUiMessageStreamBackend(options: UiMessageStreamBackendOptions = {}): AgentChatBackend {
  const fetch = requestFetch(options);
  return {
    async *send(messages, { signal, body }) {
      const last = messages[messages.length - 1];
      const init = requestInit(
        options,
        {
          id: last?.id,
          messageId: last?.id,
          trigger: 'submit-message',
          messages: messages.map(({ id, role, parts, metadata }) => ({ id, role, parts, metadata })),
          ...body,
        },
        signal,
      );
      const response = await requestStream(options.api ?? '/api/chat', init, fetch);
      for await (const frame of readSse(response)) {
        const chunk = mapUiMessageStreamFrame(frame);
        if (chunk === null) continue;
        if (Array.isArray(chunk)) yield* chunk;
        else yield chunk;
      }
    },
  };
}

/* ------------------------------------------------------- generic SSE */

/** The per-request state a `map` may keep between frames (accumulators, ids). */
export interface SseMapContext {
  signal: AbortSignal;
  state: Record<string, unknown>;
}

export interface SseBackendOptions<B = unknown> extends StreamBackendRequestOptions {
  url: string;
  /** The request body for the conversation. Default: `{ messages }`. */
  body?: (messages: AgentMessage[], context: SseMapContext & { body?: Record<string, unknown> }) => B;
  /** Turns one frame into chunks. Return `null` (or nothing) to ignore the frame. */
  map: (frame: SseFrame, context: SseMapContext) => AgentStreamChunk | AgentStreamChunk[] | null | undefined | void;
}

/** Any SSE endpoint: `createSseBackend({ url, map })`. See `createOpenAiBackend` for a complete `map`. */
export function createSseBackend<B = unknown>(options: SseBackendOptions<B>): AgentChatBackend {
  const fetch = requestFetch(options);
  return {
    async *send(messages, { signal, body }) {
      const context: SseMapContext & { body?: Record<string, unknown> } = { signal, state: {}, body };
      const init = requestInit(options, (options.body ? options.body(messages, context) : { messages }) as B, signal);
      const response = await requestStream(options.url, init, fetch);
      for await (const frame of readSse(response)) {
        const chunk = options.map(frame, context);
        if (chunk === null || chunk === undefined) continue;
        if (Array.isArray(chunk)) yield* chunk;
        else yield chunk;
      }
    },
  };
}

/* ------------------------------------------------------------ OpenAI */

export interface OpenAiBackendOptions extends StreamBackendRequestOptions {
  /** A `/chat/completions`-style route. */
  url: string;
  /** Sent as `model`. OpenAI-compatible servers usually require it. */
  model?: string;
  /** The request fields for reasoning deltas, in order of preference. Default `['reasoning_content', 'reasoning']`. */
  reasoningFields?: string[];
  /** Merged into the request body (`temperature`, `tools`, …). */
  extraBody?: Record<string, unknown>;
  /** Sees every frame first: a server that adds frames of its own (progress, citations, custom events) is mapped here. */
  mapFrame?: (frame: SseFrame, context: SseMapContext) => AgentStreamChunk | AgentStreamChunk[] | null | undefined | void;
}

/**
 * An OpenAI-compatible chat stream (`choices[0].delta.content`,
 * `delta.reasoning_content`, `delta.tool_calls[…].arguments`, `finish_reason`),
 * which covers most self-hosted gateways. A gateway that interleaves frames
 * of its own keeps them through `mapFrame`.
 */
export function createOpenAiBackend(options: OpenAiBackendOptions): AgentChatBackend {
  const reasoningFields = options.reasoningFields ?? ['reasoning_content', 'reasoning'];
  return createSseBackend<Record<string, unknown>>({
    url: options.url,
    headers: options.headers,
    credentials: options.credentials,
    fetch: options.fetch,
    body: (messages) => ({
      model: options.model,
      stream: true,
      messages: toOpenAiMessages(messages),
      ...options.extraBody,
    }),
    map: (frame, context) => {
      const custom = options.mapFrame?.(frame, context);
      if (custom !== null && custom !== undefined) return custom;
      return mapOpenAiChunk(frame, { ...context, reasoningFields });
    },
  });
}

/** The conversation as `chat/completions` messages: text in and out, tool calls and their results. */
export function toOpenAiMessages(messages: AgentMessage[]): Record<string, unknown>[] {
  return messages.map((message) => {
    const text = message.parts.filter((part) => part.type === 'text').map((part) => (part as { text: string }).text).join('');
    if (message.role === 'assistant') {
      const calls = message.parts.filter((part) => part.type === 'tool').map((part, index) => ({
        id: (part as { toolCallId: string }).toolCallId,
        type: 'function' as const,
        function: { name: (part as { toolName: string }).toolName, arguments: JSON.stringify((part as { input?: unknown }).input ?? {}) },
        index,
      }));
      const results = message.parts
        .filter((part) => part.type === 'tool' && (part as { output?: unknown }).output !== undefined)
        .map((part) => ({ role: 'tool', tool_call_id: (part as { toolCallId: string }).toolCallId, content: JSON.stringify((part as { output?: unknown }).output) }));
      return [
        { role: 'assistant', content: text || null, ...(calls.length > 0 ? { tool_calls: calls } : {}) },
        ...results,
      ];
    }
    return [{ role: message.role, content: text }];
  }).flat();
}

export interface OpenAiMapContext extends SseMapContext {
  reasoningFields: string[];
}

type OpenAiToolCall = { index?: number; id?: string; type?: string; function?: { name?: string; arguments?: string } };

/**
 * One `chat/completions` chunk (`data:` of an SSE frame, JSON) → chunks.
 * Tool calls arrive in fragments keyed by `index`; the pieces are joined in
 * `context.state` until the call has an id and a name, and its arguments are
 * parsed once complete (`finish_reason: "tool_calls"`).
 */
export function mapOpenAiChunk(frame: SseFrame, context: OpenAiMapContext): AgentStreamChunk[] | null {
  if (frame.data.trim() === '' || frame.data.trim() === '[DONE]') return null;
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(frame.data) as Record<string, unknown>;
  } catch {
    return null;
  }
  const chunks: AgentStreamChunk[] = [];
  if (parsed.error) {
    const error = parsed.error as { message?: string } | string;
    return [{ type: 'error', error: typeof error === 'string' ? error : (error.message ?? '服务端返回了错误') }];
  }
  const choice = (parsed.choices as Array<Record<string, unknown>> | undefined)?.[0];
  if (!choice) return null;
  const delta = (choice.delta ?? {}) as Record<string, unknown>;
  const content = delta.content;
  if (typeof content === 'string' && content !== '') chunks.push({ type: 'text-delta', delta: content });
  for (const field of context.reasoningFields) {
    const reasoning = delta[field];
    if (typeof reasoning === 'string' && reasoning !== '') chunks.push({ type: 'reasoning-delta', delta: reasoning });
  }

  const calls = (context.state.calls ??= {}) as Record<number, { id?: string; name?: string; arguments: string; announced?: boolean }>;
  const toolCalls = delta.tool_calls as OpenAiToolCall[] | undefined;
  if (toolCalls) {
    for (const call of toolCalls) {
      const index = call.index ?? 0;
      const slot = (calls[index] ??= { arguments: '' });
      if (call.id) slot.id = call.id;
      if (call.function?.name) slot.name = call.function.name;
      if (call.function?.arguments) slot.arguments += call.function.arguments;
      if (slot.id && slot.name && !slot.announced) {
        slot.announced = true;
        chunks.push({ type: 'tool-call', id: slot.id, toolName: slot.name });
      }
    }
  }

  const finishReason = choice.finish_reason as string | undefined | null;
  if (finishReason) {
    if (finishReason === 'tool_calls') {
      for (const slot of Object.values(calls)) {
        if (!slot.id || !slot.name) continue;
        let input: unknown = slot.arguments;
        try {
          input = slot.arguments.trim() === '' ? {} : JSON.parse(slot.arguments);
        } catch {
          input = slot.arguments;
        }
        chunks.push({ type: 'tool-call', id: slot.id, toolName: slot.name, input });
      }
    }
    chunks.push({ type: 'finish', finishReason });
  }
  return chunks;
}

import { computed, getCurrentScope, onScopeDispose, ref, shallowRef, toValue, type ComputedRef, type Ref, type ShallowRef } from 'vue';
import {
  agentMessageText,
  applyAgentChunk,
  newMessageId,
  type AgentChatBackend,
  type AgentChatFinishState,
  type AgentChatSendContext,
  type AgentChatStatus,
  type AgentMessage,
  type AgentMessagePart,
} from './agent-chat-types';

/**
 * The chat without any of its screen: message list, status, send and stop.
 * `MeiAgentChat` is built on it, and a host that only wants the parts
 * (`MeiAgentMessage`, `MeiAgentComposer`) can drive them from here instead.
 *
 *   const { messages, status, sendMessage, stop } = useAgentChat({ backend });
 *   <MeiAgentMessage v-for="message in messages" :key="message.id" :role="message.role" :parts="message.parts" />
 *   <MeiAgentComposer :busy="status !== 'ready'" @submit="sendMessage($event.text)" @stop="stop" />
 */
export interface UseAgentChatOptions {
  /** The streaming backend. A ref or getter, so the host can swap it without remounting. */
  backend: AgentChatBackend | Ref<AgentChatBackend | null | undefined> | (() => AgentChatBackend | null | undefined);
  /** Called once per turn, with the assistant message as it ended up. */
  onFinish?: (message: AgentMessage, state: AgentChatFinishState) => void;
  /** Called when the backend fails for a reason other than Stop. */
  onError?: (error: Error) => void;
}

export interface AgentChatSendOptions {
  /** Merged into the request the backend makes (see `AgentChatSendContext`). */
  body?: Record<string, unknown>;
}

export interface UseAgentChat {
  messages: ShallowRef<AgentMessage[]>;
  status: Ref<AgentChatStatus>;
  /** Set while `status` is `error`. */
  error: ShallowRef<Error | null>;
  /** True from send until the reply ends, is stopped or fails. */
  busy: ComputedRef<boolean>;
  /** Replaces the conversation whole (restoring a thread, clearing). */
  setMessages: (messages: AgentMessage[]) => void;
  /** Appends the message and streams a reply. Ignored while a reply is running, or for an empty message with no backend. */
  sendMessage: (input: string | AgentMessagePart[] | { parts: AgentMessagePart[] }, options?: AgentChatSendOptions) => Promise<void>;
  /** Stops the running reply; what has arrived so far stays. */
  stop: () => void;
}

function isAbortError(error: unknown) {
  return error instanceof DOMException ? error.name === 'AbortError' : error instanceof Error && error.name === 'AbortError';
}

export function useAgentChat(options: UseAgentChatOptions): UseAgentChat {
  const messages = shallowRef<AgentMessage[]>([]);
  const status = ref<AgentChatStatus>('ready');
  const error = shallowRef<Error | null>(null);
  const busy = computed(() => status.value === 'submitted' || status.value === 'streaming');

  let controller: AbortController | null = null;

  const setMessages = (next: AgentMessage[]) => {
    messages.value = next;
  };

  const sendMessage: UseAgentChat['sendMessage'] = async (input, sendOptions = {}) => {
    if (busy.value) return;
    const backend = toValue(options.backend);
    if (!backend) return;

    const parts = typeof input === 'string' ? (input.trim() ? [{ type: 'text' as const, text: input.trim() }] : []) : Array.isArray(input) ? input : input.parts;
    if (parts.length === 0) return;

    error.value = null;
    const now = Date.now();
    const user: AgentMessage = { id: newMessageId(), role: 'user', parts, createdAt: now };
    const assistant: AgentMessage = { id: newMessageId(), role: 'assistant', parts: [], createdAt: now };
    const history = [...messages.value, user];
    messages.value = [...history, assistant];
    status.value = 'submitted';
    controller = new AbortController();
    const signal = controller.signal;

    const finish = (state: AgentChatFinishState) => {
      options.onFinish?.(messages.value[messages.value.length - 1] ?? assistant, state);
    };

    let stopped = false;
    // Stop must end the loop even if a backend pays no attention to the signal
    const aborted = new Promise<never>((_resolve, reject) => {
      signal.addEventListener(
        'abort',
        () => {
          stopped = true;
          reject(new DOMException('Aborted', 'AbortError'));
        },
        { once: true },
      );
    });

    try {
      const iterator = backend.send(history, { signal, body: sendOptions.body })[Symbol.asyncIterator]();
      try {
        for (;;) {
          const { value: chunk, done } = await Promise.race([iterator.next(), aborted]);
          if (done) break;
          if (chunk.type === 'error') throw new Error(chunk.error);
          assistant.parts = applyAgentChunk(assistant.parts, chunk);
          // A new object each time, so the message re-renders wherever it is shown
          messages.value = [...history, { ...assistant }];
          const streaming = chunk.type === 'text-delta' || chunk.type === 'reasoning-delta' || chunk.type === 'tool-call';
          if (status.value === 'submitted' && streaming) status.value = 'streaming';
        }
      } finally {
        // Releases the backend's reader whether the loop ended by completion, Stop or a failure
        await iterator.return?.();
      }
      status.value = 'ready';
      finish('complete');
    } catch (cause) {
      if (stopped || isAbortError(cause)) {
        status.value = 'ready';
        finish('stopped');
      } else {
        const failure = cause instanceof Error ? cause : new Error(String(cause));
        error.value = failure;
        status.value = 'error';
        finish('error');
        options.onError?.(failure);
      }
    } finally {
      controller = null;
    }
  };

  const stop = () => controller?.abort();
  // A component that goes away mid-reply must not leave the stream running
  if (getCurrentScope()) onScopeDispose(stop);

  return { messages, status, error, busy, setMessages, sendMessage, stop };
}

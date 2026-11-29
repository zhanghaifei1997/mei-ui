/**
 * Ported from BoardUI 'components/application/agent-chat/agent-chat-history.tsx' (types, MIT).
 *
 * The shape of a chat as the history rail lists it, and as it is stored.
 */
import type { AgentMessage } from './agent-chat-types';

export interface ChatThreadSummary {
  id: string;
  title: string;
  updatedAt: number;
  unread?: boolean;
}

export interface StoredThread extends ChatThreadSummary {
  messages: AgentMessage[];
  /** Message id -> when it arrived, so a restored chat shows real times
   *  rather than reporting every message as having just landed. */
  messageAt: Record<string, number>;
}

/** Whether something read back from storage (or handed over by a host) is a thread this template can show. */
export function isStoredThread(value: unknown): value is StoredThread {
  if (typeof value !== 'object' || value === null) return false;
  const thread = value as Partial<StoredThread>;
  return (
    typeof thread.id === 'string' &&
    typeof thread.title === 'string' &&
    typeof thread.updatedAt === 'number' &&
    Array.isArray(thread.messages) &&
    thread.messages.every(
      (message) =>
        typeof message === 'object' &&
        message !== null &&
        typeof (message as Partial<AgentMessage>).id === 'string' &&
        typeof (message as Partial<AgentMessage>).role === 'string' &&
        Array.isArray((message as Partial<AgentMessage>).parts),
    )
  );
}

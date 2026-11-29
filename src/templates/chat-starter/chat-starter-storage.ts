/**
 * Ported from BoardUI 'components/application/agent-chat/agent-chat.tsx' (storage helpers, MIT).
 *
 * Where the starter keeps its chats: the visitor's own browser. That is the
 * honest ceiling for a starter with no database — hosted history across
 * devices is what a backend buys you, and this is the free version of it.
 *
 * The rail needs the same key to report how much storage the chats occupy, so
 * it lives here rather than inside the shell.
 */
import { isStoredThread, type StoredThread } from './chat-starter-types';

export const CHAT_THREADS_STORAGE_KEY = 'mei-ui:agent-chat-threads';
/** Remembered so a reload of a keyless deploy lands back in the demo, not on the notice. */
export const CHAT_DEMO_STORAGE_KEY = 'mei-ui:agent-chat-demo';
/** Enough history to be useful without letting localStorage grow unbounded. */
export const MAX_THREADS = 30;

/** Newest message first, and trimmed from the oldest end. */
export function orderThreads(threads: StoredThread[]): StoredThread[] {
  return [...threads].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_THREADS);
}

/** Storage is a convenience, never a source of truth — every access can throw
 *  (private browsing, disabled site data) and must not take the chat with it. */
export function readThreads(): StoredThread[] {
  try {
    const raw = window.localStorage.getItem(CHAT_THREADS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isStoredThread);
  } catch {
    return [];
  }
}

export function writeThreads(threads: StoredThread[]) {
  try {
    window.localStorage.setItem(CHAT_THREADS_STORAGE_KEY, JSON.stringify(threads));
  } catch {
    // Quota or blocked storage: history is best-effort, the chat still works.
  }
}

/** Bytes the stored chats occupy. UTF-16 in storage, so two bytes a character. */
export function measureStoredBytes() {
  try {
    return (window.localStorage.getItem(CHAT_THREADS_STORAGE_KEY)?.length ?? 0) * 2;
  } catch {
    return 0;
  }
}

export function newThreadId() {
  // randomUUID needs a secure context; a deployed starter usually has one, but
  // plain-http previews and older browsers do not.
  return globalThis.crypto?.randomUUID?.() ?? `t-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

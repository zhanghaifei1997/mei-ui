/**
 * Ported from BoardUI 'components/application/agent-chat/demo-transport.ts' (MIT).
 *
 * 演示模式的后端：没有模型密钥时替模型回答。它走的是和真实后端一样的流式分片，所以 `useAgentChat`
 * 分不出区别——文字一块块到达、可以停止、会话照常保存，只是内容来自脚本。
 *
 * 流式分片按"字"切：中文没有空格，按空白切会让整段回答一次到达。
 */
import type { AgentChatBackend, AgentStreamChunk } from './agent-chat-types';
import { pickDemoTurn } from './demo-answers';

export interface DemoBackendOptions {
  /** 第一段文字出现之前的停顿，让"思考中"的提示读起来像在思考。 */
  thinkMs?: number;
  /** 每个分片之间的间隔。 */
  chunkMs?: number;
}

/** A beat before the reasoning starts, so the thinking indicator reads as thinking. */
const THINK_MS = 700;
/** Per chunk. Slightly faster than a model, since there is nothing to wait for. */
const CHUNK_MS = 38;

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, ms);
    const abort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', abort, { once: true });
  });

/** 取最后一条用户消息的文字。 */
function lastUserText(messages: Parameters<AgentChatBackend['send']>[0]): string {
  const last = [...messages].reverse().find((message) => message.role === 'user');
  return (
    last?.parts
      .filter((part) => part.type === 'text')
      .map((part) => (part as { text: string }).text)
      .join('\n') ?? ''
  );
}

/**
 * 把一段文字切成流式分片：拉丁单词整词到达，中文（及其它没有空格的文字）一到两个字一块。
 *
 *   [...splitStreamChunks('使用 Vue 3 搭成')]  // ['使用', ' Vue', ' 3 ', '搭', '成']
 */
export function* splitStreamChunks(text: string): Generator<string> {
  const tokens = text.match(/[A-Za-z0-9_][A-Za-z0-9_./@-]*|\s+|[\s\S]/gu) ?? [];
  let cjk = '';
  for (const token of tokens) {
    const isCjk = /^[\u3000-\u9fff\uff00-\uffef\u3400-\u4dbf]$/.test(token);
    if (!isCjk) {
      if (cjk) {
        yield cjk;
        cjk = '';
      }
      yield token;
      continue;
    }
    cjk += token;
    // Punctuation ends a piece early, so it never opens the next one
    if (cjk.length >= 2 || /^[\u3000-\u303f\uff01-\uff60]$/.test(token)) {
      yield cjk;
      cjk = '';
    }
  }
  if (cjk) yield cjk;
}

export function createDemoBackend(options: DemoBackendOptions = {}): AgentChatBackend {
  const thinkMs = options.thinkMs ?? THINK_MS;
  const chunkMs = options.chunkMs ?? CHUNK_MS;

  return {
    async *send(messages, { signal }) {
      const turn = pickDemoTurn(lastUserText(messages));
      const part = `demo-${Date.now()}`;

      yield { type: 'start', messageId: part };
      await wait(thinkMs, signal);

      if (turn.reasoning) {
        for (const delta of splitStreamChunks(turn.reasoning)) {
          await wait(chunkMs * 2, signal);
          yield { type: 'reasoning-delta', id: part, delta };
        }
        yield { type: 'reasoning-end', id: part };
      }

      if (turn.tool) {
        yield { type: 'tool-call', id: `${part}-tool`, toolName: turn.tool.name, input: turn.tool.input };
        await wait(900, signal);
        yield { type: 'tool-result', id: `${part}-tool`, output: turn.tool.output };
        await wait(250, signal);
      }

      for (const delta of splitStreamChunks(turn.reply)) {
        await wait(chunkMs, signal);
        yield { type: 'text-delta', id: part, delta } satisfies AgentStreamChunk;
      }
      yield { type: 'text-end', id: part };
      yield { type: 'finish', finishReason: 'stop' };
    },
  };
}

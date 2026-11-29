import { defineConfig, type Plugin } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { ServerResponse } from 'node:http';
import { splitStreamChunks } from '../src/templates/chat-starter/demo-backend';

const root = dirname(fileURLToPath(import.meta.url));
const THEME_CSS = resolve(root, '..', 'src', 'styles', 'theme.css');

/** 流式回复的节奏：先"想"一会儿，再逐块输出。 */
const THINK_MS = 500;
const CHUNK_MS = 35;

/** 取最后一条用户消息的文本，和库内演示后端的取法一致。 */
function lastUserText(messages: unknown): string {
  if (!Array.isArray(messages)) return '';
  for (let index = messages.length - 1; index >= 0; index--) {
    const message = messages[index] as { role?: string; parts?: unknown } | null;
    if (message?.role !== 'user' || !Array.isArray(message.parts)) continue;
    return message.parts
      .map((part) => (part as { type?: string; text?: string } | null))
      .filter((part) => part?.type === 'text')
      .map((part) => part?.text ?? '')
      .join('\n');
  }
  return '';
}

/**
 * 按 AI SDK 的 UI message stream 协议（SSE，每条 `data: {json}`）回一段完整的回复：先输出思考过程，
 * 再走一次工具调用，最后逐块输出正文——思考块、工具卡、正文三种分片都经过真实协议走一遍。
 * 分块用库里的切法：中文按字切，拉丁词整词到达。
 */
function streamReply(res: ServerResponse, reply: string) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  const id = `dev-${Date.now()}`;
  const send = (chunk: Record<string, unknown>) => res.write(`data: ${JSON.stringify(chunk)}\n\n`);
  const reasoning = '收到用户的消息，先确认意图，再组织回答。';
  let timer: ReturnType<typeof setTimeout> | undefined;
  // 客户端点了 Stop 会断开连接：停表，不再往已关闭的响应里写
  let stopped = false;
  res.on('close', () => {
    stopped = true;
    clearTimeout(timer);
  });

  const chunks = [...splitStreamChunks(reply)];
  const reasoningChunks = [...splitStreamChunks(reasoning)];
  let reasoningIndex = 0;
  let textIndex = 0;

  send({ type: 'start' });
  send({ type: 'start-step' });
  send({ type: 'reasoning-start', id: `r-${id}` });
  const nextReasoning = () => {
    if (stopped) return;
    if (reasoningIndex >= reasoningChunks.length) {
      send({ type: 'reasoning-end', id: `r-${id}` });
      send({ type: 'tool-input-start', toolCallId: `t-${id}`, toolName: '查询上下文' });
      send({ type: 'tool-input-available', toolCallId: `t-${id}`, toolName: '查询上下文', input: { query: reply.slice(0, 12) } });
      timer = setTimeout(() => {
        if (stopped) return;
        send({ type: 'tool-output-available', toolCallId: `t-${id}`, output: { matched: 2, source: 'dev-route' } });
        send({ type: 'text-start', id });
        timer = setTimeout(nextText, THINK_MS);
      }, 600);
      return;
    }
    send({ type: 'reasoning-delta', id: `r-${id}`, delta: reasoningChunks[reasoningIndex++] });
    timer = setTimeout(nextReasoning, CHUNK_MS * 2);
  };
  const nextText = () => {
    if (stopped) return;
    if (textIndex >= chunks.length) {
      send({ type: 'text-end', id });
      send({ type: 'finish-step' });
      send({ type: 'finish' });
      res.end();
      return;
    }
    send({ type: 'text-delta', id, delta: chunks[textIndex++] });
    timer = setTimeout(nextText, CHUNK_MS);
  };
  timer = setTimeout(nextReasoning, THINK_MS);
}

/**
 * 演示站专用的假 /api/chat：让 Chat Starter 的三条路径（未配置提示 / 脚本演示 / 真实流式路由）
 * 在没有模型密钥的本地都能跑通。只在 dev server 里存在，不进库的产物，也不会调用任何外部服务。
 *
 *   GET  /api/chat[?unconfigured=1]  → { configured, provider, providerLabel, model }
 *   POST /api/chat                   → UI message stream（SSE）
 */
function devChatRoute(): Plugin {
  return {
    name: 'mei-dev-chat',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://127.0.0.1');
        if (!url.pathname.startsWith('/api/chat')) {
          next();
          return;
        }

          if (req.method === 'GET') {
            const unconfigured = url.searchParams.get('unconfigured') === '1';
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify(
                unconfigured
                  ? { configured: false }
                  : { configured: true, provider: 'dev-replay', providerLabel: '演示路由', model: 'mei/dev-replay' },
              ),
            );
            return;
          }

        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end();
          return;
        }

        req.setEncoding('utf8');
        let raw = '';
        req.on('data', (chunk: string) => {
          raw += chunk;
        });
        req.on('end', () => {
          let body: { messages?: unknown; demo?: boolean } = {};
          try {
            body = raw ? (JSON.parse(raw) as typeof body) : {};
          } catch {
            body = {};
          }
          const prompt = lastUserText(body.messages);
          // 走"真实"路由的回答措辞和脚本演示不同，一眼能看出是谁答的
          const reply = `这条回复来自演示服务器的 /api/chat 路由，按 UI message stream 协议逐块流式返回，和真实模型运行时走的是同一条路。你刚才写的是：「${prompt}」。`;
          streamReply(res, reply);
        });
      });
    },
  };
}

/**
 * 取出一段样式表里某个选择器块中的自定义属性声明：`{ '--color-text-primary': 'var(--color-neutral-950)' }`。
 * 注释先剥掉（文件头的说明里也写着 `:root { ... }` 的字样），值里的空白压成一个空格。
 */
function declarationsOf(css: string, selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) return {};
  const open = css.indexOf('{', start);
  let depth = 0;
  let end = open;
  for (; end < css.length; end += 1) {
    if (css[end] === '{') depth += 1;
    else if (css[end] === '}' && --depth === 0) break;
  }
  const declarations: Record<string, string> = {};
  for (const declaration of css.slice(open + 1, end).split(';')) {
    const match = declaration.match(/^\s*(--[\w-]+)\s*:\s*([\s\S]+?)\s*$/);
    if (match) declarations[match[1]!] = match[2]!.replace(/\s+/g, ' ');
  }
  return declarations;
}

/** "颜色"演示页的数据：库的 theme.css 里 :root（浅色）与 .dark（深色）两套语义令牌的声明值。 */
function readThemeTokens() {
  const css = readFileSync(THEME_CSS, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  return { light: declarationsOf(css, ':root'), dark: declarationsOf(css, '.dark') };
}

/**
 * 把 theme.css 的令牌经 `virtual:mei-tokens` 交给"颜色"演示页。表格直接从样式表解析，
 * 库里新增或改写令牌后演示页自动跟上；theme.css 变化时整页刷新。
 */
function devTokens(): Plugin {
  const virtualId = 'virtual:mei-tokens';
  const resolvedId = `\0${virtualId}`;
  return {
    name: 'mei-dev-tokens',
    resolveId(id) {
      return id === virtualId ? resolvedId : undefined;
    },
    load(id) {
      return id === resolvedId ? `export default ${JSON.stringify(readThemeTokens())};` : undefined;
    },
    configureServer(server) {
      const onChange = (path: string) => {
        if (path !== THEME_CSS) return;
        const module = server.moduleGraph.getModuleById(resolvedId);
        if (module) server.moduleGraph.invalidateModule(module);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.add(THEME_CSS);
      server.watcher.on('change', onChange);
      server.watcher.on('unlink', onChange);
    },
  };
}

export default defineConfig({
  root,
  plugins: [vue(), devChatRoute(), devTokens()],
  resolve: {
    alias: [
      // 演示站直接吃库的源码（不用先打包 JS）
      { find: /^@mei\/ui$/, replacement: resolve(root, '..', 'src', 'index.ts') },
      // 样式走演示站自己的那份：scripts/build-css.mjs --watch 写的 dev/.vite/mei-ui.dev.css（含演示页的类名，不进发布产物）
      { find: /^@mei\/ui\/styles\.css$/, replacement: resolve(root, '.vite', 'mei-ui.dev.css') },
      { find: /^@\//, replacement: resolve(root, '..', 'src') + '/' },
      { find: /^@dev\//, replacement: resolve(root, 'src') + '/' },
    ],
  },
  server: {
    host: '127.0.0.1',
    port: 5180,
    strictPort: false,
    fs: { allow: [resolve(root, '..')] },
    // dev/.vite/mei-ui.dev.css 重建后页面要能自动刷新：Vite 默认忽略点目录里的变化
    watch: {
      ignored: ['**/node_modules/.pnpm/**', '!**/node_modules/@mei/**', `!${resolve(root, '.vite')}/**`],
    },
  },
  build: { outDir: 'dist' },
});

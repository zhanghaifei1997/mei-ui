import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const here = (path: string) => resolve(fileURLToPath(new URL('.', import.meta.url)), path);

// 三个入口：
//   index.html  接入示例 + 库外断言页（App.vue）
//   size.html   只引 MeiButton + MeiUIRoot，给体积预算当"下限"
//   chat.html   只引 MeiAgentChat，给体积预算当"聊天模板的增量"
export default defineConfig({
  plugins: [vue()],
  server: { host: '127.0.0.1', port: 4180, strictPort: true },
  preview: { host: '127.0.0.1', port: 4180, strictPort: true },
  css: {
    // 和第一个消费方一样，CSS 交给 Lightning CSS 按较老的浏览器目标压缩：MeiUI 的样式要能原样活过这一步
    lightningcss: {
      targets: { chrome: 49 << 16, firefox: 44 << 16, safari: (10 << 16) | (1 << 8) },
    },
  },
  build: {
    cssMinify: 'lightningcss',
    rollupOptions: {
      input: {
        main: here('index.html'),
        size: here('size.html'),
        chat: here('chat.html'),
      },
    },
  },
});

import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: { '@': resolve(root, 'src') },
  },
  plugins: [vue()],
  build: {
    outDir: 'dist',
    // The stylesheet is written here by scripts/build-css.mjs before this step;
    // scripts/clean-dist.mjs empties dist/ at the start of `pnpm build` instead.
    emptyOutDir: false,
    // No `target` on purpose: Vite's default (modern syntax). Down-leveling the
    // library itself to es2015 makes Rolldown merge the top-level `var`
    // declarations and drop their `/* @__PURE__ */` annotations, and a consumer
    // can then no longer tell that creating a component or an icon has no side
    // effects: importing one button costs the whole library (2 MB instead of
    // ~250 KB). A consumer that targets es2015 down-levels this output itself,
    // after tree-shaking, which is the order that works.
    lib: {
      entry: resolve(root, 'src/index.ts'),
      formats: ['es'],
      fileName: () => 'index.js',
    },
    rollupOptions: {
      // Everything the host app provides or that is better deduplicated there
      external: (id) =>
        id === 'vue' ||
        id.startsWith('vue/') ||
        id === 'reka-ui' ||
        id.startsWith('reka-ui/') ||
        id === '@floating-ui/dom' ||
        id === '@internationalized/date' ||
        id === '@internationalized/number' ||
        id === '@tanstack/vue-table' ||
        id === 'tailwind-merge' ||
        id === '@vueuse/core' ||
        id.startsWith('@vueuse/'),
    },
  },
});

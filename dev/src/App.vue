<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref, watch } from 'vue';
import {
  MeiButton,
  MeiSegmentedControl,
  MeiSegmentedControlItem,
  MeiToaster,
  MeiUIRoot,
  RiFileCopyLine,
  THEME_STORAGE_KEY,
  applyTheme,
  toast,
  useThemeMode,
} from '@mei/ui';
import { catalog, groups } from './catalog';
import { parseDemo } from './demo-source';
import DemoCodeList from './DemoCodeList.vue';
import DemoFrame from './DemoFrame.vue';

// 极简的 hash 路由：#/button → demos/button.vue；#/embed/button → 只渲染这个演示（给固定宽度的 iframe 用）
const hash = ref(typeof location !== 'undefined' ? location.hash : '');
if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => {
    hash.value = location.hash;
  });
}

type ViewMode = 'preview' | 'code' | 'split';
type Device = 'desktop' | 'tablet' | 'phone';
/** 平板 / 手机走 iframe，视口宽高固定、内容在窗口里滚动；桌面直接内联渲染 */
const DEVICES: Record<Device, { width: number | null; height: string; label: string }> = {
  desktop: { width: null, height: '', label: '桌面' },
  tablet: { width: 768, height: 'min(1024px, calc(100vh - 190px))', label: '平板' },
  phone: { width: 390, height: 'min(844px, calc(100vh - 190px))', label: '手机' },
};

// 内嵌模式下锁住启动时的 slug：演示里的 #/xxx 链接只在 iframe 里改 hash，不该把它变成完整的演示站
const EMBED = /^#\/embed\/([\w-]+)/;
const embedSlug = EMBED.exec(hash.value)?.[1];
const embedded = computed(() => Boolean(embedSlug));
const slug = computed(() => embedSlug ?? (hash.value.replace(/^#\/?/, '') || catalog[0]!.slug));
const entry = computed(() => catalog.find((item) => item.slug === slug.value) ?? catalog[0]!);
const Demo = computed(() => defineAsyncComponent(entry.value!.load));

// 源码：代码视图按小节展示，"复制页面"复制整页。快速切换页面时只认最后一次请求的结果
const source = ref('');
let sourceLoad = 0;
watch(
  entry,
  async (current) => {
    const load = ++sourceLoad;
    const text = await current.source();
    if (load === sourceLoad) source.value = text;
  },
  { immediate: true },
);
const parsed = computed(() => parseDemo(source.value));

const view = ref<ViewMode>('preview');
const device = ref<Device>('desktop');
const framed = computed(() => DEVICES[device.value].width !== null);
const embedSrc = computed(() => `${location.origin}${location.pathname}#/embed/${slug.value}`);

// 走主题区块的 store，而不是直接改 <html> 的类名：这样和演示页里的 MeiThemeToggle 看到的是同一份状态
const dark = useThemeMode();
const rtl = ref(false);
// 写进 localStorage：固定宽度的 iframe 收到 storage 事件后跟着切，和父页面保持同一主题
const toggleDark = () => applyTheme(dark.value === 'dark' ? 'light' : 'dark');
const toggleRtl = () => {
  rtl.value = !rtl.value;
  document.documentElement.dir = rtl.value ? 'rtl' : 'ltr';
};
// iframe 里的页面启动时对齐父页面已经保存的主题
onMounted(() => {
  if (!embedded.value) return;
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    stored = null;
  }
  applyTheme(stored === 'dark' ? 'dark' : 'light', { persist: false });
});

const copyText = async (text: string, message: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast(message, { duration: 1600 });
  } catch {
    toast('复制失败：浏览器没有授予剪贴板权限', { duration: 1600 });
  }
};
const copyPage = () => copyText(source.value, `已复制「${entry.value.title}」整页源码`);
</script>

<template>
  <!-- 整个演示站是一座岛：MeiUIRoot 提供岛的上下文（主题、传送目标等），演示页里的组件都在它里面 -->
  <MeiUIRoot class="min-h-screen bg-background-full text-text-primary">
    <!-- 内嵌模式：只渲染演示本身 -->
    <template v-if="embedded">
      <Suspense>
        <Demo />
        <template #fallback><div class="p-8 text-body-regular text-text-tertiary">加载中…</div></template>
      </Suspense>
    </template>

    <div v-else class="flex min-h-screen">
      <aside
        class="sticky top-0 hidden h-screen w-[250px] shrink-0 flex-col overflow-y-auto border-e border-separator-border p-3 md:flex"
      >
        <a href="#/" class="flex w-full items-center gap-2 px-1 no-underline">
          <span
            class="flex size-8 items-center justify-center rounded-2lg bg-linear-to-b from-accent-500 to-accent-600 text-text-white"
          >
            M
          </span>
          <span class="text-title-3-semibold text-text-primary">MeiUI</span>
        </a>
        <div class="mt-3 flex flex-col gap-1">
          <button
            class="rounded-2lg bg-background-tertiary-default px-3 py-2 text-left text-body-medium text-text-secondary transition-colors duration-150 hover:bg-background-tertiary-hover"
            @click="toggleDark"
          >
            {{ dark === 'dark' ? '浅色模式' : '深色模式' }}
          </button>
          <button
            class="rounded-2lg bg-background-tertiary-default px-3 py-2 text-left text-body-medium text-text-secondary transition-colors duration-150 hover:bg-background-tertiary-hover"
            @click="toggleRtl"
          >
            方向：{{ rtl ? 'RTL' : 'LTR' }}
          </button>
        </div>
        <nav class="mt-3 flex flex-col gap-0.5" aria-label="组件目录">
          <template v-for="group in groups" :key="group">
            <h3
              v-if="catalog.some((item) => item.group === group)"
              class="mt-3 mb-1 px-2 text-caption-1-semibold text-text-tertiary"
            >
              {{ group }}
            </h3>
            <a
              v-for="item in catalog.filter((it) => it.group === group)"
              :key="item.slug"
              :href="`#/${item.slug}`"
              class="rounded-2lg px-2 py-1.5 text-body-medium text-text-secondary no-underline transition-colors duration-150 hover:bg-background-primary-hover hover:text-text-primary aria-[current=page]:bg-button-ghost-background aria-[current=page]:text-button-ghost-foreground"
              :aria-current="item.slug === slug ? 'page' : undefined"
            >
              {{ item.title }}
            </a>
          </template>
        </nav>
      </aside>

      <main class="min-w-0 flex-1">
        <header class="flex flex-wrap items-center justify-between gap-4 border-b border-separator-border px-8 py-5">
          <h1 class="text-title-2-medium text-text-primary">
            {{ entry.title }}
            <small class="ms-2 text-caption-1-medium text-text-tertiary">MeiUI · Vue 3</small>
          </h1>
          <a
            :href="`https://www.boardui.com/zh-hans${entry.upstream}`"
            target="_blank"
            rel="noreferrer"
            class="text-caption-1-medium text-accent-600 hover:underline"
          >
            对照原站 ↗
          </a>
        </header>

        <!-- 工具栏：视图（预览 / 代码 / 并排）、预览宽度（桌面 / 平板 / 手机）、复制页面 -->
        <div
          class="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-separator-border bg-background-full px-8 py-3"
          data-testid="demo-toolbar"
        >
          <MeiSegmentedControl
            :model-value="view"
            aria-label="视图"
            @update:model-value="(key) => (view = key as ViewMode)"
          >
            <MeiSegmentedControlItem id="preview">预览</MeiSegmentedControlItem>
            <MeiSegmentedControlItem id="code">代码</MeiSegmentedControlItem>
            <MeiSegmentedControlItem id="split">并排</MeiSegmentedControlItem>
          </MeiSegmentedControl>
          <div class="flex flex-wrap items-center gap-3">
            <MeiSegmentedControl
              :model-value="device"
              aria-label="预览宽度"
              @update:model-value="(key) => (device = key as Device)"
            >
              <MeiSegmentedControlItem id="desktop">桌面</MeiSegmentedControlItem>
              <MeiSegmentedControlItem id="tablet">平板 · 768</MeiSegmentedControlItem>
              <MeiSegmentedControlItem id="phone">手机 · 390</MeiSegmentedControlItem>
            </MeiSegmentedControl>
            <MeiButton variant="secondary" size="small" :leading-icon="RiFileCopyLine" @click="copyPage">复制页面</MeiButton>
          </div>
        </div>

        <div class="px-8 pt-4 pb-24">
          <div
            class="flex items-center gap-2 rounded-2lg bg-background-secondary-default px-3 py-2 text-caption-1-medium text-text-secondary"
          >
            <span>页面前缀</span>
            <code class="font-mono">.mei-ui</code>
            <span>岛 · 暗色：{{ dark === 'dark' ? '开' : '关' }} · 方向：{{ rtl ? 'RTL' : 'LTR' }}</span>
          </div>

          <!-- 代码视图 -->
          <div v-if="view === 'code'" class="mt-4" data-testid="demo-code">
            <DemoCodeList :source="parsed" />
          </div>

          <!-- 预览 / 并排 -->
          <div v-else class="mt-4" :class="view === 'split' ? 'flex flex-col gap-6 xl:flex-row xl:items-start' : undefined">
            <div class="min-w-0 flex-1" data-testid="demo-preview">
              <DemoFrame
                v-if="framed"
                :src="embedSrc"
                :width="DEVICES[device].width!"
                :height="DEVICES[device].height"
                :label="DEVICES[device].label"
              />
              <Suspense v-else>
                <Demo />
                <template #fallback><div class="p-8 text-body-regular text-text-tertiary">加载中…</div></template>
              </Suspense>
            </div>
            <aside
              v-if="view === 'split'"
              class="w-full shrink-0 xl:sticky xl:top-[76px] xl:max-h-[calc(100vh-92px)] xl:w-[44%] xl:overflow-y-auto"
              data-testid="demo-code"
            >
              <DemoCodeList :source="parsed" />
            </aside>
          </div>
        </div>
      </main>
    </div>
    <!-- 全局只挂一个 Toaster：演示页里的 toast() 调用都落到这里 -->
    <MeiToaster />
  </MeiUIRoot>
</template>

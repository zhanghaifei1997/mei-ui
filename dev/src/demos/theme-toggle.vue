<script setup lang="ts">
import { ref } from 'vue';
import { MeiThemeToggle, applyTheme, applyThemeWithTransition, useThemeMode, type ThemeMode } from '@mei/ui';

// 当前主题就是 <html> 上的 .dark；无论谁改的（这个控件、别的标签页、宿主应用自己的开关），这里都跟得上
const theme = useThemeMode();

const isDark = () => theme.value === 'dark';
const next = () => (isDark() ? 'light' : 'dark');

const toggleNow = () => applyTheme(next()); // 立即切换，并记住偏好
const toggleRemember = () => applyTheme(next(), { persist: false }); // 立即切换，不写存储
const revealFromCorner = () => applyThemeWithTransition(next(), { origin: { x: window.innerWidth - 32, y: 32 } });
const resetToLight = () => applyTheme('light');

// 受控写法：宿主自己管主题，控件只展示 hostTheme，并把点击上报给宿主
const hostTheme = ref<ThemeMode>('light');
const lastChange = ref('（还没点）');
const onHostChange = (mode: ThemeMode) => {
  lastChange.value = mode === 'dark' ? '深色' : '浅色';
};
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">项目设置</h2>
      <div class="flex min-h-52 flex-col justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <p class="max-w-3xl text-body-regular text-text-secondary">
          首屏渲染前先读取保存的偏好，避免闪一下浅色。把下面这一行放进 <code class="font-mono">index.html</code> 的
          <code class="font-mono">&lt;head&gt;…&lt;/head&gt;</code> 里：
        </p>
        <pre class="overflow-x-auto rounded-2lg bg-background-secondary-default p-4 font-mono text-caption-1-regular text-text-primary"><code>(function(){try{var dark=localStorage.getItem("mei-ui:theme")==="dark";document.documentElement.classList.toggle("dark",dark)}catch(e){document.documentElement.classList.remove("dark")}})();</code></pre>
        <p class="max-w-3xl text-caption-1-medium text-text-tertiary">
          上游用的是同一个模式，键名是 <code class="font-mono">boardui:theme</code>。MeiUI 的主题存储键
          <code class="font-mono">mei-ui:theme</code> 与变更事件 <code class="font-mono">mei-ui:theme-change</code> 都已加命名空间。
        </p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">折叠的侧边栏</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-16 flex-col items-center gap-1 rounded-2xl border border-border-button-default p-2">
          <span class="mb-2 flex size-9 items-center justify-center rounded-2lg bg-linear-to-b from-accent-500 to-accent-600 text-title-3-semibold text-text-white">M</span>
          <span class="flex size-9 items-center justify-center rounded-2lg bg-background-secondary-hover text-body-medium text-text-primary">1</span>
          <span class="flex size-9 items-center justify-center rounded-2lg text-body-medium text-text-secondary">2</span>
          <span class="flex size-9 items-center justify-center rounded-2lg text-body-medium text-text-secondary">3</span>
          <!-- <MeiThemeToggle collapsed /> -->
          <MeiThemeToggle collapsed />
        </div>
        <!-- check-copy:ignore -->
        <p class="max-w-xs text-body-regular text-text-secondary"><code class="font-mono">collapsed</code>：收起的侧栏里只留一个图标按钮，点一下在明暗之间切换，揭示动画从按钮中心展开。</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">侧边栏行</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <!-- <MeiThemeToggle /> — 默认外观 -->
        <nav class="flex w-64 flex-col gap-0.5 rounded-2xl border border-border-button-default p-2" aria-label="示例侧边栏">
          <span class="rounded-2lg px-2 py-2 text-body-medium text-text-primary">仪表盘</span>
          <span class="rounded-2lg px-2 py-2 text-body-medium text-text-secondary">订单</span>
          <span class="rounded-2lg px-2 py-2 text-body-medium text-text-secondary">客户</span>
          <MeiThemeToggle />
        </nav>
        <p class="max-w-xs text-body-regular text-text-secondary">
          默认外观是一整行的开关：悬停有底色，键盘聚焦时是内嵌的焦点环。指示的是当前状态——点亮表示深色。
        </p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">分段</h2>
      <div class="flex min-h-52 flex-col justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-wrap items-center gap-8">
          <div class="flex flex-col gap-2">
            <MeiThemeToggle appearance="segmented" />
            <p class="text-caption-1-medium text-text-tertiary">appearance="segmented"</p>
          </div>
          <div class="flex flex-col gap-2">
            <MeiThemeToggle appearance="segmented" size="small" />
            <p class="text-caption-1-medium text-text-tertiary">size="small"</p>
          </div>
          <div class="flex flex-col gap-2">
            <MeiThemeToggle appearance="segmented" :transition-duration="1600" />
            <p class="text-caption-1-medium text-text-tertiary">:transition-duration="1600"</p>
          </div>
          <div class="flex flex-col gap-2">
            <MeiThemeToggle appearance="sidebar-segmented" />
            <p class="text-caption-1-medium text-text-tertiary">appearance="sidebar-segmented"</p>
          </div>
          <div class="flex flex-col gap-2">
            <MeiThemeToggle appearance="sidebar-segmented" size="small" />
            <p class="text-caption-1-medium text-text-tertiary">appearance="sidebar-segmented" size="small"</p>
          </div>
          <!-- 玻璃外观：控件自己不画轨道，表面由宿主提供 -->
          <div class="flex flex-col gap-2">
            <div class="flex items-center justify-center rounded-full border border-white/40 bg-white/50 p-2 backdrop-blur-md dark:border-white/10 dark:bg-white/10">
              <MeiThemeToggle appearance="glass-segmented" />
            </div>
            <p class="text-caption-1-medium text-text-tertiary">appearance="glass-segmented"</p>
          </div>
        </div>
        <p class="max-w-3xl text-body-regular text-text-secondary">
          一对「太阳 / 月亮」按钮，各自带 <code class="font-mono">:aria-pressed="true"</code>。玻璃外观用的是字面上的黑白而不是主题令牌，因为它落在首页着色器上方的近白条带里，跟随页面的令牌在深色下会看不见。
        </p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">受控（跟随宿主）</h2>
      <!-- check-copy:ignore -->
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">传入 <code class="font-mono">v-model</code> 后，控件只展示宿主给的模式：点击不再改 <code class="font-mono">&lt;html&gt;</code>，也不写本地存储、不播揭示动画，只发出 <code class="font-mono">update:modelValue</code> 和 <code class="font-mono">change</code>。下面用两个按钮模拟宿主自己的主题系统。</p>
      <div class="flex min-h-52 flex-col justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <p class="font-mono text-caption-1-medium text-text-secondary">宿主的主题：{{ hostTheme }} · 页面的主题：{{ theme }}</p>
        <div class="flex flex-wrap items-center gap-8">
          <MeiThemeToggle v-model="hostTheme" @change="onHostChange" />
          <MeiThemeToggle v-model="hostTheme" appearance="segmented" @change="onHostChange" />
          <MeiThemeToggle v-model="hostTheme" collapsed @change="onHostChange" />
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <button type="button" class="cursor-pointer rounded-2lg bg-background-secondary-default px-3 py-2 text-body-medium text-text-primary transition-colors duration-150 hover:bg-background-secondary-hover" @click="hostTheme = 'light'">宿主切到浅色</button>
          <button type="button" class="cursor-pointer rounded-2lg bg-background-secondary-default px-3 py-2 text-body-medium text-text-primary transition-colors duration-150 hover:bg-background-secondary-hover" @click="hostTheme = 'dark'">宿主切到深色</button>
        </div>
        <p class="max-w-3xl text-caption-1-medium text-text-tertiary">
          点控件或点「宿主」的按钮，三个开关一起变，但页面的主题没有跟着变。最近一次点击上报：{{ lastChange }}
        </p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">编程式</h2>
      <div class="flex min-h-52 flex-col justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <code class="block font-mono text-caption-1-medium text-text-secondary">useThemeMode().value === '{{ theme }}'</code>
        <div class="flex flex-wrap items-center gap-3">
          <button type="button" class="cursor-pointer rounded-2lg bg-background-secondary-default px-3 py-2 text-body-medium text-text-primary transition-colors duration-150 hover:bg-background-secondary-hover" @click="toggleNow">立即切换</button>
          <button type="button" class="cursor-pointer rounded-2lg bg-background-secondary-default px-3 py-2 text-body-medium text-text-primary transition-colors duration-150 hover:bg-background-secondary-hover" @click="toggleRemember">切换但不记住</button>
          <button type="button" class="cursor-pointer rounded-2lg bg-background-secondary-default px-3 py-2 text-body-medium text-text-primary transition-colors duration-150 hover:bg-background-secondary-hover" @click="revealFromCorner">从右上角揭示</button>
          <button type="button" class="cursor-pointer rounded-2lg bg-background-secondary-default px-3 py-2 text-body-medium text-text-primary transition-colors duration-150 hover:bg-background-secondary-hover" @click="resetToLight">回到浅色</button>
        </div>
        <p class="mt-2 max-w-3xl text-caption-1-medium text-text-tertiary">
          四个按钮分别调用 <code class="font-mono">applyTheme(next)</code>、<code class="font-mono">applyTheme(next, {'{ persist: false }'})</code>、<code class="font-mono">applyThemeWithTransition(next, {'{ origin }'})</code>
          和 <code class="font-mono">applyTheme('light')</code>。揭示动画用的是浏览器的视图过渡 API：新主题从一个圆形遮罩里展开。不支持该 API
          的浏览器、以及开了「减少动态效果」的用户，得到的是同样的即时切换。
        </p>
      </div>
    </section>
  </div>
</template>

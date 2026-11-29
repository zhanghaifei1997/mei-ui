<script lang="ts">
/**
 * Ported from BoardUI 'components/application/settings/settings-tools.tsx' (MIT).
 *
 * The settings modal's Tools page — MCP server management, structured after
 * the classic tools/servers settings layout: a scope switcher (per-project
 * pills), an Authentication toggle, the selected scope's server list, an
 * empty-state Team section, and the global Plugin servers.
 *
 * No Figma frame for this page — composed from the settings modal's own
 * recipes (SettingsCard/SettingsRow chrome, Switch, secondary Buttons, the
 * dropdown menu pattern) plus page-local pieces that follow the system:
 * icon tiles use the inbox-feed swatch pairs (bg-*-200 / text-*-700), the
 * status dot is ringed with the card background like the sidebar's badge
 * treatments, and the expandable tool list reuses the grid-rows grow
 * transition from the Storage table.
 */
export type ServerStatus = 'connected' | 'error';

export interface McpServer {
  id: string;
  name: string;
  /** Letter tile — bg/text pair from the swatch palette. */
  initial: string;
  tileClass: string;
  status: ServerStatus;
  /** e.g. "26 tools, 1 prompts, 104 resources enabled" */
  summary?: string;
  /** Names revealed by the expander chevron. */
  tools?: string[];
}

export const SERVERS: Record<string, McpServer> = {
  astro: {
    id: 'astro',
    name: 'astro',
    initial: 'A',
    tileClass: 'bg-background-tertiary-default text-text-secondary',
    status: 'error',
  },
  figma: {
    id: 'figma',
    name: 'Figma',
    initial: 'F',
    tileClass: 'bg-pink-200 text-pink-700',
    status: 'connected',
    summary: '已启用 26 个工具、1 个提示词、104 个资源',
    tools: ['get_design_context', 'get_metadata', 'get_screenshot', 'get_variable_defs', 'create_new_file'],
  },
  paper: {
    id: 'paper',
    name: 'paper',
    initial: 'P',
    tileClass: 'bg-blue-200 text-blue-700',
    status: 'error',
  },
  posthog: {
    id: 'posthog',
    name: 'posthog',
    initial: 'P',
    tileClass: 'bg-amber-200 text-amber-700',
    status: 'connected',
    summary: '已启用 521 个工具、173 个资源',
    tools: ['query_insights', 'list_dashboards', 'capture_event', 'feature_flags', 'session_recordings'],
  },
  vercel: {
    id: 'vercel',
    name: 'vercel',
    initial: 'V',
    tileClass: 'bg-neutral-950 text-white',
    status: 'connected',
    summary: '已启用 30 个工具、13 个提示词',
    tools: ['list_deployments', 'get_build_logs', 'promote_deployment', 'env_variables'],
  },
};

/** Per-scope server lists — switching a pill swaps the section below. */
export const SCOPES: { id: string; label: string; servers: McpServer[] }[] = [
  { id: 'home', label: '个人项目', servers: [SERVERS.astro!, SERVERS.figma!] },
  { id: 'boardui', label: '梅界面库', servers: [SERVERS.figma!, SERVERS.vercel!] },
  { id: 'iospoke', label: '销售看板', servers: [SERVERS.astro!] },
  { id: 'mideo', label: '视频工场', servers: [SERVERS.posthog!] },
  { id: 'bereal', label: '设计评审任务', servers: [SERVERS.figma!] },
  { id: 'poke', label: '演示项目', servers: [] },
  { id: 'cloud', label: '云端', servers: [SERVERS.vercel!, SERVERS.posthog!] },
];

export const PLUGIN_SERVERS: McpServer[] = [SERVERS.paper!, SERVERS.posthog!, SERVERS.vercel!];
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiSwitch from '@/base/switch/mei-switch.vue';
import MeiPillTab from '@/base/tabs/mei-pill-tab.vue';
import MeiPillTabList from '@/base/tabs/mei-pill-tab-list.vue';
import { RiAddLine } from '@/icons/generated/index';
import MeiServerRow from './mei-server-row.vue';
import { MeiSettingsCard, MeiSettingsRow, MeiSettingsSectionLabel } from './settings-rows';

defineOptions({ name: 'MeiSettingsTools' });

const scopeId = ref('home');
const waitForAuth = ref(true);
const scope = computed(() => SCOPES.find((s) => s.id === scopeId.value) ?? SCOPES[0]!);
</script>

<template>
  <div class="flex w-full flex-col gap-6">
    <!-- Scope switcher — the shared fully-rounded pill tabs -->
    <MeiPillTabList aria-label="项目范围" class="-mx-1 flex w-[calc(100%+8px)] overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <MeiPillTab v-for="s in SCOPES" :key="s.id" variant="gray" :is-selected="s.id === scopeId" @select="scopeId = s.id">
        {{ s.label }}
      </MeiPillTab>
    </MeiPillTabList>

    <!-- Authentication -->
    <div class="flex w-full flex-col gap-2">
      <MeiSettingsSectionLabel class="px-2">身份验证</MeiSettingsSectionLabel>
      <MeiSettingsCard>
        <MeiSettingsRow label="等待 MCP 身份验证" description="提示时一直等待，直到完成验证。关闭后，30 秒内没有响应就跳过验证提示。">
          <MeiSwitch v-model="waitForAuth" aria-label="等待 MCP 身份验证" />
        </MeiSettingsRow>
      </MeiSettingsCard>
    </div>

    <!-- Scope servers -->
    <div class="flex w-full flex-col gap-2">
      <div class="flex w-full flex-col gap-0.5">
        <MeiSettingsSectionLabel class="px-2">{{ scope.label }} 的 MCP 服务器</MeiSettingsSectionLabel>
        <p class="w-full px-2 text-body-2-regular text-text-tertiary">来自 {{ scope.label }} 的服务器。</p>
      </div>
      <MeiSettingsCard>
        <MeiServerRow v-for="server in scope.servers" :key="server.id" :server="server" />
        <button
          type="button"
          class="group flex w-full cursor-pointer items-center gap-2.5 py-2.5 pe-2.5 text-start outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus-ring"
        >
          <span class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-background-tertiary-default transition-colors duration-150 ease group-hover:bg-background-tertiary-hover">
            <RiAddLine class="size-5 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
          </span>
          <span class="flex min-w-0 flex-col">
            <span class="text-body-medium whitespace-nowrap text-text-primary">新建 MCP 服务器</span>
            <span class="text-body-2-regular whitespace-nowrap text-text-secondary">添加自定义的 MCP 服务器</span>
          </span>
        </button>
      </MeiSettingsCard>
    </div>

    <!-- Team servers — empty state -->
    <div class="flex w-full flex-col gap-2">
      <div class="flex w-full items-end justify-between gap-3">
        <div class="flex min-w-0 flex-col gap-0.5">
          <MeiSettingsSectionLabel class="px-2">团队的 MCP 服务器</MeiSettingsSectionLabel>
          <p class="w-full px-2 text-body-2-regular text-text-tertiary">在控制台里统一配置</p>
        </div>
        <MeiButton variant="secondary" size="small" class="shrink-0">管理</MeiButton>
      </div>
      <div class="flex w-full flex-col items-center gap-3 rounded-2xl bg-background-secondary-default px-6 py-8">
        <div class="flex flex-col items-center gap-1 text-center">
          <p class="text-body-medium text-text-primary">还没有团队的 MCP 服务器</p>
          <p class="max-w-[360px] text-body-2-regular text-text-secondary">
            在控制台里配置 MCP 服务器，团队在桌面端和云端都能用。
          </p>
        </div>
        <MeiButton variant="secondary" size="small">配置团队的 MCP 服务器</MeiButton>
      </div>
    </div>

    <!-- Plugin servers -->
    <div class="flex w-full flex-col gap-2">
      <MeiSettingsSectionLabel class="px-2">插件自带的 MCP 服务器</MeiSettingsSectionLabel>
      <MeiSettingsCard>
        <MeiServerRow v-for="server in PLUGIN_SERVERS" :key="server.id" :server="server" />
      </MeiSettingsCard>
    </div>
  </div>
</template>

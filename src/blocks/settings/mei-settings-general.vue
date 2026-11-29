<script lang="ts">
/**
 * Ported from BoardUI 'components/application/settings/settings-general.tsx' (MIT).
 * Figma source: Board UI → "Settings/General" (node 4079:13037), the right
 * pane of the settings modal. Taller than the 614px modal, so the pane
 * scrolls within the shell.
 *
 * Sections, 24px apart:
 *   plan          "当前套餐" chip, Ultra ¥149/月, upgrade button, and the
 *                 artwork bleeding off the right edge under a radial fade
 *                 into the card background.
 *   limits        single row with a "管理额度限制" button.
 *   pull requests two select rows (评审平台 / 合并请求打开位置).
 *   notifications four toggle rows, only "关键请求" on by default.
 */
export interface SettingsGeneralProps {
  /** Optional product artwork used by the animated Current plan card. */
  planArtSrc?: string;
}
</script>

<script setup lang="ts">
import { reactive } from 'vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiSelect from '@/base/select/mei-select.vue';
import MeiSelectItem from '@/base/select/mei-select-item.vue';
import MeiSwitch from '@/base/switch/mei-switch.vue';
import { useFormat } from '@/foundations/format';
import MeiPlanArtFlame from './mei-plan-art-flame.vue';
import { MeiSettingsCard, MeiSettingsRow, MeiSettingsSectionLabel } from './settings-rows';

defineOptions({ name: 'MeiSettingsGeneral' });

withDefaults(defineProps<SettingsGeneralProps>(), { planArtSrc: undefined });
const format = useFormat();

const toggles = reactive({
  critical: true,
  system: false,
  sound: false,
  dispatch: false,
});

/** Compact white select trigger (h 32, radius/lg) per the Figma rows. */
const SELECT_TRIGGER = 'h-8 w-auto gap-1 rounded-lg px-2 py-1.5';

// Fades into the card, whatever colour that is: the stops mix the card's own
// token rather than a hardcoded #f7f7f7, which stayed white and haloed the
// artwork in dark mode. Mixing toward 0% of the token instead of
// `transparent` also avoids the grey fringe sRGB interpolation gives when a
// colour fades to rgba(0,0,0,0).
const artFadeStyle = {
  background: `radial-gradient(closest-side at center,
    color-mix(in srgb, var(--mei-color-background-secondary-default) 0%, transparent) 13%,
    color-mix(in srgb, var(--mei-color-background-secondary-default) 13%, transparent) 37%,
    color-mix(in srgb, var(--mei-color-background-secondary-default) 85%, transparent) 86%,
    var(--mei-color-background-secondary-default) 100%)`,
};
</script>

<template>
  <div class="flex w-full flex-col gap-6">
    <!-- Current plan -->
    <div class="relative w-full overflow-hidden rounded-2xl bg-background-secondary-default">
      <!-- Artwork bleeding off the right edge, fading into the card bg.
           Rendered through a WebGL shader: waving like a wind-torn flag with
           a continuous burning-edge effect (see MeiPlanArtFlame). -->
      <div aria-hidden="true" class="absolute -top-[11px] start-[328px] size-[277px]">
        <MeiPlanArtFlame :src="planArtSrc" class="size-full object-cover" />
        <div class="absolute inset-0" :style="artFadeStyle" />
      </div>

      <div class="relative flex flex-col gap-2.5 py-3 pe-2.5 ps-3">
        <div class="flex flex-col gap-2">
          <span class="inline-flex w-fit items-center rounded-md bg-background-tertiary-default px-1.5 py-0.5 text-body-2-medium text-text-secondary">
            当前套餐
          </span>
          <div class="flex flex-col gap-0.5">
            <p class="text-headline-medium text-text-primary">Ultra {{ format.currency(149, { maximumFractionDigits: 0 }) }}/月</p>
            <p class="text-body-2-regular text-text-secondary">你的额度是 Regular 套餐的 7 倍。</p>
          </div>
        </div>
        <MeiButton variant="secondary" size="small" class="w-fit">升级到 Max</MeiButton>
      </div>
    </div>

    <!-- Limits -->
    <MeiSettingsCard>
      <MeiSettingsRow label="额度限制" description="你的额度是 Premium 套餐的 7 倍">
        <MeiButton variant="secondary" size="small">管理额度限制</MeiButton>
      </MeiSettingsRow>
    </MeiSettingsCard>

    <!-- Pull Requests -->
    <div class="flex w-full flex-col gap-2">
      <MeiSettingsSectionLabel>合并请求</MeiSettingsSectionLabel>
      <MeiSettingsCard>
        <MeiSettingsRow label="评审平台" description="选择 GitHub 或其他平台进行代码评审">
          <MeiSelect aria-label="评审平台" default-selected-key="github" :trigger-class-name="SELECT_TRIGGER">
            <MeiSelectItem id="github">GitHub</MeiSelectItem>
            <MeiSelectItem id="gitlab">GitLab</MeiSelectItem>
            <MeiSelectItem id="bitbucket">Bitbucket</MeiSelectItem>
          </MeiSelect>
        </MeiSettingsRow>
        <MeiSettingsRow label="合并请求打开位置" description="选择在应用内还是浏览器中打开合并请求链接">
          <MeiSelect aria-label="合并请求打开位置" default-selected-key="inside" :trigger-class-name="SELECT_TRIGGER">
            <MeiSelectItem id="inside">在 MeiUI 内打开</MeiSelectItem>
            <MeiSelectItem id="browser">在浏览器中打开</MeiSelectItem>
          </MeiSelect>
        </MeiSettingsRow>
      </MeiSettingsCard>
    </div>

    <!-- Notifications -->
    <div class="flex w-full flex-col gap-2">
      <MeiSettingsSectionLabel>通知</MeiSettingsSectionLabel>
      <MeiSettingsCard>
        <MeiSettingsRow label="关键请求" description="当模式需要做出关键决策时通知你">
          <MeiSwitch v-model="toggles.critical" aria-label="关键请求" />
        </MeiSettingsRow>
        <MeiSettingsRow label="系统通知" description="智能体完成任务时显示基础通知">
          <MeiSwitch v-model="toggles.system" aria-label="系统通知" />
        </MeiSettingsRow>
        <MeiSettingsRow label="完成提示音" description="任务完成时播放提示音">
          <MeiSwitch v-model="toggles.sound" aria-label="完成提示音" />
        </MeiSettingsRow>
        <MeiSettingsRow label="推送提醒" description="MeiUI 给你发消息时向手机推送通知">
          <MeiSwitch v-model="toggles.dispatch" aria-label="推送提醒" />
        </MeiSettingsRow>
      </MeiSettingsCard>
    </div>
  </div>
</template>

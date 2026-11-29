<script lang="ts">
/**
 * Ported from BoardUI 'components/application/settings/settings-profile.tsx' (MIT).
 * Figma source: Board UI → "Settings/Profile" (node 4081:13943), the right
 * pane of the settings modal.
 *
 * Two cards, 24px apart:
 *   1. identity   邮箱 / 名 / 姓 as editable design-system
 *                 Inputs (small, 202px — mail icon on 邮箱), 出生日期
 *                 (white date-picker trigger, 202px)
 *   2. account    MeiUI 账号 → "管理", 公开资料 toggle (on),
 *                 设备 ID (muted, truncated), 在所有设备上退出登录.
 *
 *   <MeiSettingsProfile @saved="showSavedToast" />
 */
export interface SettingsProfileProps {}
</script>

<script setup lang="ts">
import { ref, shallowRef } from 'vue';
import { CalendarDate } from '@internationalized/date';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiDatePicker from '@/base/date-picker/mei-date-picker.vue';
import MeiSwitch from '@/base/switch/mei-switch.vue';
import { useFormat } from '@/foundations/format';
import { RiCalendarLine, RiExternalLinkLine, RiLogoutBoxRLine, RiMailLine } from '@/icons/generated/index';
import MeiSavableInput from './mei-savable-input.vue';
import { MeiSettingsCard, MeiSettingsRow, MeiSettingsValueField } from './settings-rows';

defineOptions({ name: 'MeiSettingsProfile' });

defineProps<SettingsProfileProps>();
const emit = defineEmits<{ saved: [] }>();
const format = useFormat();

const birthDate = shallowRef<CalendarDate | null>(new CalendarDate(1997, 7, 28));
const birthOpen = ref(false);
const birthTrigger = shallowRef<HTMLElement | null>(null);
const publicProfile = ref(true);

/** `1997年7月28日` — the picker's calendar date, handed to the formatter as a plain date. */
const formatBirthDate = (date: CalendarDate) => format.date(new Date(date.year, date.month - 1, date.day));
</script>

<template>
  <div class="flex w-full flex-col gap-6">
    <MeiSettingsCard>
      <MeiSettingsRow label="邮箱">
        <MeiSavableInput aria-label="邮箱" type="email" :leading-icon="RiMailLine" initial-value="hi@mertcan.works" @saved="emit('saved')" />
      </MeiSettingsRow>
      <MeiSettingsRow label="名">
        <MeiSavableInput aria-label="名" initial-value="晓峰" @saved="emit('saved')" />
      </MeiSettingsRow>
      <MeiSettingsRow label="姓">
        <MeiSavableInput aria-label="姓" initial-value="林" @saved="emit('saved')" />
      </MeiSettingsRow>
      <MeiSettingsRow label="出生日期">
        <!-- The trigger is the page's own button; the picker only supplies the calendar -->
        <button
          ref="birthTrigger"
          type="button"
          class="flex h-8 w-[202px] shrink-0 cursor-pointer items-center gap-0.5 rounded-lg px-2 border border-border-button-default bg-background-primary-default shadow-xs transition-colors duration-150 ease hover:bg-background-primary-hover outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          @click="birthOpen = !birthOpen"
        >
          <RiCalendarLine class="size-[18px] shrink-0 text-foreground-icon-primary" aria-hidden="true" />
          <span class="px-0.5 text-body-regular whitespace-nowrap text-text-primary">{{ birthDate ? formatBirthDate(birthDate) : '' }}</span>
        </button>
        <MeiDatePicker
          aria-label="出生日期"
          :trigger="birthTrigger"
          :is-open="birthOpen"
          :value="birthDate"
          @update:is-open="birthOpen = $event"
          @update:model-value="birthDate = $event"
        />
      </MeiSettingsRow>
    </MeiSettingsCard>

    <MeiSettingsCard>
      <MeiSettingsRow label="MeiUI 账号">
        <MeiButton variant="secondary" size="small" :leading-icon="RiExternalLinkLine">管理</MeiButton>
      </MeiSettingsRow>
      <MeiSettingsRow label="公开资料" description="开启后，任何人都可以查看你的资料页">
        <MeiSwitch v-model="publicProfile" aria-label="公开资料" />
      </MeiSettingsRow>
      <MeiSettingsRow label="设备 ID">
        <MeiSettingsValueField muted>593e2611-b9e3-44e2-1289-ab3f9d21</MeiSettingsValueField>
      </MeiSettingsRow>
      <MeiSettingsRow label="在所有设备上退出登录">
        <MeiButton variant="secondary" size="small" :leading-icon="RiLogoutBoxRLine">退出登录</MeiButton>
      </MeiSettingsRow>
    </MeiSettingsCard>
  </div>
</template>

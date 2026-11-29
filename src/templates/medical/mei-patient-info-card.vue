<script lang="ts">
/**
 * Ported from BoardUI `components/application/medical/patient-info-card.tsx` (MIT).
 *
 * Figma source: Board UI → medical profile dashboard → Frame 125 (node
 * 3950:5657). Patient photo, name, and a stack of label/value rows.
 *
 * Vertical rhythm from Figma's absolute positions: avatar top 24, name top
 * 105 (avatar bottom 90 → 15px gap), details top 146 (name bottom 131 →
 * 15px gap again) — hence the odd-looking `gap-[15px]`, replicated rather
 * than rounded to a spacing step.
 *
 * Upstream shows one fixed patient; here the name and the rows can be
 * replaced, and the photo button reports `add-photo` when it is pressed.
 *
 *   <MeiPatientInfoCard />
 *   <MeiPatientInfoCard name="Ruth Adeyemi" :details="[{ label: 'Blood type', value: 'O+' }]" @add-photo="pick" />
 */
import type { IconComponent } from '@/icons/create-icon';
import { RiAsterisk, RiDropLine, RiMenLine, RiStethoscopeLine } from '@/icons/generated/index';

export interface PatientDetail {
  label: string;
  value: string;
  /** The row's leading icon; a default row keeps its own when left out. */
  icon?: IconComponent;
}

export interface PatientInfoCardProps {
  /** The patient's name. Default upstream's. */
  name?: string;
  /** The avatar's initials. Default the first letter of the name. */
  initials?: string;
  /** The label / value rows. Default upstream's four. */
  details?: PatientDetail[];
}

/** The icons of the four default rows, in order; a row without an icon takes the next one. */
const ROW_ICONS: IconComponent[] = [RiAsterisk, RiMenLine, RiDropLine, RiStethoscopeLine];

const DEFAULT_PATIENT_DETAILS: PatientDetail[] = [
  { label: '出生日期', value: '1997年7月28日', icon: RiAsterisk },
  { label: '性别', value: '女', icon: RiMenLine },
  { label: '血型', value: 'A 型 Rh 阳性', icon: RiDropLine },
  { label: '主治医生', value: '陈景明', icon: RiStethoscopeLine },
];
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import { RiAddLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiPatientInfoCard', inheritAttrs: false });

const props = withDefaults(defineProps<PatientInfoCardProps>(), { name: '林晚晴', initials: undefined, details: () => DEFAULT_PATIENT_DETAILS });
const emit = defineEmits<{ addPhoto: [] }>();
const attrs = useAttrs();

/** A row without an icon takes the icon the default row in its place has. */
const rows = computed(() => props.details.map((detail, index) => ({ ...detail, icon: detail.icon ?? ROW_ICONS[index % ROW_ICONS.length]! })));
const initials = computed(() => props.initials ?? props.name.trim().charAt(0).toUpperCase());
</script>

<template>
  <section
    v-bind="attrs"
    :class="
      cx(
        'flex h-[330px] w-full min-w-0 flex-col items-center gap-[15px] rounded-[20px] bg-background-secondary-default px-2.5 pt-6 pb-2.5',
        attrs.class as string | undefined,
      )
    "
  >
    <div class="relative">
      <MeiAvatar size="lg" :initials="initials" class="size-[66px] text-[24.75px]" />
      <MeiButton
        variant="secondary"
        size="xs"
        icon-only
        :leading-icon="RiAddLine"
        aria-label="添加档案照片"
        class="absolute -top-0.5 -end-0.5 rounded-full"
        @click="emit('addPhoto')"
      />
    </div>
    <p class="text-title-2-medium whitespace-nowrap text-text-primary">{{ props.name }}</p>
    <div class="flex w-full flex-1 flex-col gap-2.5">
      <div v-for="detail in rows" :key="detail.label" class="flex w-full items-center justify-between rounded-2lg bg-background-inner-default px-2.5 py-2">
        <div class="flex items-center gap-1.5">
          <component :is="detail.icon" class="size-4 shrink-0 text-text-secondary" aria-hidden="true" />
          <span class="text-body-regular whitespace-nowrap text-text-secondary">{{ detail.label }}</span>
        </div>
        <span class="text-body-medium whitespace-nowrap text-text-primary">{{ detail.value }}</span>
      </div>
    </div>
  </section>
</template>

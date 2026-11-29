<script lang="ts">
/**
 * Ported from BoardUI `app/login/page.tsx` (MIT).
 *
 * The starter's sign-in screen, reached from the sidebar and from Log out: a centred
 * AuthCard on the page background.
 *
 *   <MeiStarterLoginPage @submit="signIn" />
 *   <MeiStarterLoginPage base="/starter" @submit="signIn" @provider="oauth" />
 */
export interface StarterLoginPageProps {
  /** "" in a deployed copy, the site prefix on boardui.com; the switch link leads to `${base}/signup`. */
  base?: string;
  /** Where "创建账号" leads, when it is not `${base}/signup`. */
  switchHref?: string;
  /** Fit a fixed-height host instead of the viewport: `--mei-template-preview-height` at minimum, not 100dvh. */
  contained?: boolean;
}
</script>

<script setup lang="ts">
import type { SocialProvider } from '@/base/social-button/social-providers';
import MeiAuthCard from '@/blocks/auth/mei-auth-card.vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiStarterLoginPage' });

const props = withDefaults(defineProps<StarterLoginPageProps>(), { base: '', switchHref: undefined, contained: false });
// The form's own FormData, and a social provider's button; wire either to your auth library
const emit = defineEmits<{
  submit: [data: FormData];
  provider: [provider: SocialProvider];
}>();
</script>

<template>
  <main
    :class="
      cx(
        'flex items-center justify-center bg-background-full p-6',
        props.contained ? 'min-h-[var(--mei-template-preview-height)]' : 'min-h-dvh',
      )
    "
  >
    <MeiAuthCard :switch-href="props.switchHref ?? `${props.base}/signup`" @submit="(data) => emit('submit', data)" @provider="(provider) => emit('provider', provider)" />
  </main>
</template>

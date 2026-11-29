<script lang="ts">
/**
 * Ported from BoardUI `app/signup/page.tsx` (MIT).
 *
 * The starter's sign-up screen: the split layout, form beside artwork. The carousel
 * shows the seven pictures the starter ships in `public/carousel/`.
 *
 *   <MeiStarterSignupPage @submit="signUp" />
 *   <MeiStarterSignupPage base="/starter" :slides="[{ src: '/art/one.webp' }]" />
 */
import type { AuthMediaSlide } from '@/blocks/auth/mei-auth-media-carousel.vue';
import type { SocialProvider } from '@/base/social-button/social-providers';

export interface StarterSignupPageProps {
  /** "" in a deployed copy, the site prefix on boardui.com; the switch link leads to `${base}/login`. */
  base?: string;
  /** Where "Sign in" leads, when it is not `${base}/login`. */
  switchHref?: string;
  /** The artwork's slides. Default the starter's seven. */
  slides?: AuthMediaSlide[];
  /** Fit a fixed-height host instead of the viewport: `--mei-template-preview-height` at minimum, not 100dvh. */
  contained?: boolean;
}

/** The starter's artwork, one file per slide, in order. */
export const STARTER_SIGNUP_SLIDES: AuthMediaSlide[] = [
  { src: '/carousel/floral.webp' },
  { src: '/carousel/space-squid.webp' },
  { src: '/carousel/sunrise.webp' },
  { src: '/carousel/shark-collage.webp' },
  { src: '/carousel/kitchen.webp' },
  { src: '/carousel/seafood.webp' },
  { src: '/carousel/vending-machine.webp' },
];
</script>

<script setup lang="ts">
import MeiAuthCard from '@/blocks/auth/mei-auth-card.vue';
import MeiAuthMediaCarousel from '@/blocks/auth/mei-auth-media-carousel.vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiStarterSignupPage' });

const props = withDefaults(defineProps<StarterSignupPageProps>(), { base: '', switchHref: undefined, slides: () => STARTER_SIGNUP_SLIDES, contained: false });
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
    <MeiAuthCard
      mode="signup"
      layout="grid"
      centered
      confirm-password
      :providers="['apple', 'google', 'figma']"
      title="创建账号"
      description="在下方输入邮箱，创建你的账号"
      :switch-href="props.switchHref ?? `${props.base}/login`"
      footnote="点击继续，即表示你同意我们的服务条款和隐私政策。"
      @submit="(data) => emit('submit', data)"
      @provider="(provider) => emit('provider', provider)"
    >
      <template #media>
        <MeiAuthMediaCarousel :slides="props.slides" />
      </template>
    </MeiAuthCard>
  </main>
</template>

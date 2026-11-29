<script lang="ts">
/**
 * Ported from BoardUI 'components/application/auth/auth-card.tsx' (MIT).
 *
 * Sign-in and sign-up cards built on the social buttons.
 *
 * The providers render one of three ways, because each is right somewhere:
 *
 *   layout="stacked"  full-width buttons with labels, one per row. Names each
 *                     provider, so it suits a dedicated sign-in page with the
 *                     room to spell them out.
 *   layout="inline"   icon-only squares side by side. Compact enough for a
 *                     modal or a narrow panel, and carries more providers in
 *                     the same space.
 *   layout="grid"     icon-only across equal columns, so a small set reads as
 *                     one row of controls rather than loose squares.
 *
 * All three sit below the email form, never above it, and all three take the
 * same `providers` array, so switching is one prop and the set never has to
 * be written twice.
 *
 * The `media` slot turns the whole thing into a two-column split with artwork
 * beside the form — pass MeiAuthMediaCarousel for a set of images that cycles
 * on its own — and the `logo` slot puts a mark above the title.
 *
 * `mode="verify"` is the step after either one: OTP boxes instead of email
 * and password, a resend action instead of a link to the other mode, and no
 * providers at all, since the visitor has already chosen how they sign in.
 *
 * The form is deliberately uncontrolled and submit-based: an auth card is
 * the shell around whatever the host app's auth library does, not an opinion
 * about it. Listen to `@submit` and `@provider`, or swap the CTA for your own.
 *
 *   <MeiAuthCard mode="signin" />
 *   <MeiAuthCard mode="signup" layout="grid" centered confirm-password>
 *     <template #media><MeiAuthMediaCarousel :slides="slides" /></template>
 *   </MeiAuthCard>
 *   <MeiAuthCard mode="verify" email="you@team.com" @complete="verifyCode" @resend="resend" />
 */
import type { SocialProvider } from '@/base/social-button/social-providers';

export type AuthLayout = 'stacked' | 'inline' | 'grid';
export type AuthMode = 'signin' | 'signup' | 'verify';

export interface AuthCardProps {
  /**
   * `signin` (default), `signup`, or `verify` for the one-time-code step.
   * `verify` swaps the email fields for OTP boxes and drops the providers:
   * the visitor has already chosen how they are signing in.
   */
  mode?: AuthMode;
  /** `verify` only: the address the code went to, shown in the description. */
  email?: string;
  /** `verify` only: how many digits. Defaults to 6. */
  codeLength?: number;
  /** How the provider buttons are arranged. Defaults to `stacked`. */
  layout?: AuthLayout;
  providers?: SocialProvider[];
  /** Card title; the `title` slot replaces it. */
  title?: string;
  /** Line under the title; the `description` slot replaces it. */
  description?: string;
  /** Centre the heading, as the split layout usually wants. */
  centered?: boolean;
  /** Sign-up only: adds a stacked confirm-password field. */
  confirmPassword?: boolean;
  /** Small print under the card, outside its border; the `footnote` slot replaces it. */
  footnote?: string;
  /** Footer link target, e.g. to the opposite mode. */
  switchHref?: string;
  /**
   * Heading level for the card title. Defaults to `1`, because on a real
   * sign-in screen the card *is* the page. Drop it to `2`+ wherever the card
   * is embedded as a preview inside a page that already has an `<h1>` — two
   * `<h1>`s in one document flattens the outline for screen readers and for
   * anything reading the page as a document.
   */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

const COPY = {
  signin: {
    title: '欢迎回来',
    description: '登录，从上次停下的地方继续。',
    cta: '登录',
    switchLead: '还没有账号？',
    switchAction: '创建账号',
  },
  signup: {
    title: '创建你的账号',
    description: '只需几分钟，就能开始用 BoardUI 构建。',
    cta: '注册',
    switchLead: '已有账号？',
    switchAction: '登录',
  },
  verify: {
    title: '查看你的收件箱',
    description: '输入我们发送的验证码，完成登录。',
    cta: '验证并继续',
    switchLead: '收不到验证码？',
    switchAction: '重新发送',
  },
} as const;

const DEFAULT_PROVIDERS: SocialProvider[] = ['google', 'apple', 'github'];
</script>

<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue';
import { createReusableTemplate } from '@vueuse/core';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiLinkButton from '@/base/buttons/mei-link-button.vue';
import MeiCheckbox from '@/base/checkbox/mei-checkbox.vue';
import MeiDivider from '@/base/divider/mei-divider.vue';
import MeiInput from '@/base/input/mei-input.vue';
import MeiInputOtp from '@/base/input-otp/mei-input-otp.vue';
import MeiSocialButton from '@/base/social-button/mei-social-button.vue';
import { SOCIAL_PROVIDERS } from '@/base/social-button/social-providers';
import { RiMailCheckLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';
import { hasSlotContent } from '@/utils/vnode';

defineOptions({ name: 'MeiAuthCard', inheritAttrs: false });

const props = withDefaults(defineProps<AuthCardProps>(), {
  mode: 'signin',
  email: undefined,
  codeLength: 6,
  layout: 'stacked',
  providers: () => DEFAULT_PROVIDERS,
  title: undefined,
  description: undefined,
  centered: false,
  confirmPassword: false,
  footnote: undefined,
  switchHref: '#',
  headingLevel: 1,
});
const emit = defineEmits<{
  /** `verify` only: fires once the last box is filled. */
  complete: [code: string];
  /** `verify` only: the resend action. */
  resend: [];
  /** Fires with the form's own FormData; wire it to your auth library. */
  submit: [data: FormData];
  provider: [provider: SocialProvider];
}>();
const slots = defineSlots<{
  /** Artwork for the right half. Passing it turns the card into the split layout, which drops to the form alone below `md`. */
  media?: () => unknown;
  /** Mark above the title — a wordmark, an app icon, anything. */
  logo?: () => unknown;
  title?: () => unknown;
  description?: () => unknown;
  footnote?: () => unknown;
}>();
const attrs = useAttrs();

const remember = ref(true);
const code = ref('');
const copy = computed(() => COPY[props.mode]);
const signup = computed(() => props.mode === 'signup');
const verify = computed(() => props.mode === 'verify');

const hasMedia = computed(() => hasSlotContent(slots.media));
const hasFootnote = computed(() => hasSlotContent(slots.footnote) || Boolean(props.footnote));
// The code step carries a mark by default: it is a single-purpose screen, and
// the icon is what says at a glance which one.
const hasMark = computed(() => hasSlotContent(slots.logo) || verify.value);

const submit = (event: Event) => {
  emit('submit', new FormData(event.currentTarget as HTMLFormElement));
};

const socialClasses = computed(() =>
  cx(
    props.layout === 'stacked' && 'flex flex-col gap-2.5',
    // Wraps rather than scrolls: six providers on a narrow card should
    // fall to a second row, not clip.
    props.layout === 'inline' && 'flex flex-wrap justify-center gap-2',
    // Equal columns that share the full width, so three providers read as
    // one row of controls rather than three loose squares.
    props.layout === 'grid' && 'grid grid-flow-col auto-cols-fr gap-2.5',
  ),
);

const cardClasses = computed(() =>
  cx(
    hasMedia.value
      ? // Hidden rather than stacked below `md`: a tall image above the fields
        // pushes the form off a phone screen for no gain.
        'grid w-full max-w-[880px] overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default shadow-xs md:grid-cols-2 dark:bg-background-secondary-default'
      : 'flex w-full max-w-[400px] flex-col rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-xs sm:p-8 dark:bg-background-secondary-default',
    attrs.class as string | undefined,
  ),
);

// The card body is written once and mounted by whichever shell applies: the
// card alone, or the card with its footnote under it.
const [DefineBody, ReuseBody] = createReusableTemplate();
</script>

<template>
  <DefineBody>
    <div v-if="hasMark" :class="cx('mb-5 flex', props.centered ? 'justify-center' : 'justify-start')">
      <slot name="logo">
        <RiMailCheckLine class="size-8 text-foreground-icon-primary" aria-hidden="true" />
      </slot>
    </div>

    <div :class="cx('flex flex-col gap-1.5', props.centered && 'text-center')">
      <component :is="`h${props.headingLevel}`" class="text-title-2-medium text-text-primary">
        <slot name="title">{{ props.title ?? copy.title }}</slot>
      </component>
      <p class="text-body-regular text-text-secondary">
        <slot name="description">
          <template v-if="props.description">{{ props.description }}</template>
          <template v-else-if="verify && props.email">
            输入我们发送到 <span class="text-body-medium text-text-primary">{{ props.email }}</span> 的验证码，完成登录。
          </template>
          <template v-else>{{ copy.description }}</template>
        </slot>
      </p>
    </div>

    <form class="mt-6 flex flex-col gap-4" @submit.prevent="submit">
      <div v-if="verify" class="flex flex-col gap-1.5">
        <span class="text-body-medium text-text-secondary">验证码</span>
        <MeiInputOtp
          v-model="code"
          :length="props.codeLength"
          :group-every="props.codeLength % 2 === 0 ? props.codeLength / 2 : undefined"
          aria-label="验证码"
          class="justify-start"
          @complete="emit('complete', $event)"
        />
      </div>

      <MeiInput v-if="signup && !props.confirmPassword" name="name" label="姓名" placeholder="王小明" is-required />

      <MeiInput
        v-if="!verify"
        name="email"
        type="email"
        label="邮箱"
        placeholder="you@company.com"
        autocomplete="email"
        :hint="signup ? '我们只用它联系你，不会分享给他人。' : undefined"
        is-required
      />

      <template v-if="!verify && signup && props.confirmPassword">
        <!-- Stacked, full width: a password field pair is easier to fill at
             full width than in two half-width columns, and it keeps the whole
             form on one rhythm. -->
        <MeiInput name="password" type="password" label="密码" placeholder="至少 8 个字符" autocomplete="new-password" is-required />
        <MeiInput
          name="confirmPassword"
          type="password"
          label="确认密码"
          placeholder="再次输入密码"
          autocomplete="new-password"
          is-required
        />
      </template>
      <MeiInput
        v-else-if="!verify"
        name="password"
        type="password"
        label="密码"
        :placeholder="signup ? '至少 8 个字符' : '输入密码'"
        :autocomplete="signup ? 'new-password' : 'current-password'"
        is-required
      />

      <div v-if="props.mode === 'signin'" class="flex items-center justify-between">
        <MeiCheckbox v-model="remember" size="sm">记住我</MeiCheckbox>
        <MeiLinkButton href="#">忘记密码？</MeiLinkButton>
      </div>

      <MeiButton type="submit" class="w-full">{{ copy.cta }}</MeiButton>

      <!-- The split layout carries its terms line under the card instead,
           through `footnote`, so it does not crowd the CTA. -->
      <p v-if="signup && !hasFootnote" class="text-caption-1-regular text-text-tertiary">
        创建账号即表示你同意我们的服务条款和隐私政策。
      </p>
    </form>

    <!-- Providers always follow the form, in every layout: the email fields
         are the path this card is built around, and a bank of provider
         buttons above them buries the thing people came to fill in. The
         code step shows none — the visitor has already picked a method. -->
    <template v-if="!verify && props.providers.length > 0">
      <div class="my-5">
        <MeiDivider>或使用以下方式继续</MeiDivider>
      </div>
      <div :class="socialClasses">
        <MeiSocialButton
          v-for="provider in props.providers"
          :key="provider"
          :brand="provider"
          appearance="white"
          :icon-only="props.layout !== 'stacked'"
          :full-width="props.layout === 'stacked'"
          :class="props.layout === 'grid' ? 'w-full' : undefined"
          :aria-label="props.layout !== 'stacked' ? `使用 ${SOCIAL_PROVIDERS[provider].label} 继续` : undefined"
          @click="emit('provider', provider)"
        >
          使用 {{ SOCIAL_PROVIDERS[provider].label }} 继续
        </MeiSocialButton>
      </div>
    </template>

    <!-- Resend is an action, not a destination, so on the code step the
         footer is a button. MeiLinkButton renders one when given no href. -->
    <p v-if="verify" class="mt-6 text-center text-body-regular text-text-secondary">
      {{ copy.switchLead }}
      <MeiLinkButton @click="emit('resend')">{{ copy.switchAction }}</MeiLinkButton>
    </p>
    <p v-else class="mt-6 text-center text-body-regular text-text-secondary">
      {{ copy.switchLead }}
      <MeiLinkButton :href="props.switchHref">{{ copy.switchAction }}</MeiLinkButton>
    </p>
  </DefineBody>

  <div v-if="hasFootnote" class="flex w-full flex-col items-center gap-4">
    <div :class="cardClasses">
      <template v-if="hasMedia">
        <div class="flex flex-col p-6 sm:p-8"><ReuseBody /></div>
        <div class="relative hidden bg-background-secondary-default md:block"><slot name="media" /></div>
      </template>
      <ReuseBody v-else />
    </div>
    <p class="max-w-[520px] text-center text-caption-1-regular text-text-tertiary">
      <slot name="footnote">{{ props.footnote }}</slot>
    </p>
  </div>
  <div v-else :class="cardClasses">
    <template v-if="hasMedia">
      <div class="flex flex-col p-6 sm:p-8"><ReuseBody /></div>
      <div class="relative hidden bg-background-secondary-default md:block"><slot name="media" /></div>
    </template>
    <ReuseBody v-else />
  </div>
</template>

<script lang="ts">
/**
 * Ported from BoardUI `components/base/token-input/token-input.tsx` (`DefaultToken`, MIT).
 * Internal: a token's chip inside its host. The icon and label by default, or
 * whatever the field's `renderToken` returns.
 */
export interface TokenChipProps {
  token: Token;
  custom?: (token: Token) => VNodeChild;
}
</script>

<script setup lang="ts">
import type { VNodeChild } from 'vue';
import type { Token } from './token-input-model';

defineOptions({ name: 'MeiTokenChip' });

const props = defineProps<TokenChipProps>();
</script>

<template>
  <component :is="() => props.custom?.(props.token)" v-if="props.custom" />
  <template v-else>
    <component :is="props.token.data?.icon as never" v-if="props.token.data?.icon" class="size-3.5 shrink-0 opacity-80" aria-hidden="true" />
    <span class="truncate">{{ props.token.label }}</span>
  </template>
</template>

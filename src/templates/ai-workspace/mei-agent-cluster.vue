<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * The avatars of a conversation: one when it is a single chat, and for a
 * group up to three gathered in a cluster — two above, one below — inside a
 * square the size of the single avatar, so a list keeps its rhythm.
 *
 * Internal: MeiMultiAgentChat uses it in its list, its heading and its rename row.
 */
import type { MultiAgent } from './mei-multi-agent-chat.vue';

export interface AgentClusterProps {
  /** Who is in it; an unknown id is skipped. */
  agents: (MultiAgent | null)[];
  /** The single avatar's side, and the square's. Default 36. */
  size?: number;
  /** A group member's side. Default half the square. */
  small?: number;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import MeiAgentAvatar from '@/blocks/agent-avatar/mei-agent-avatar.vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiAgentCluster' });

const props = withDefaults(defineProps<AgentClusterProps>(), {
  size: 36,
  small: undefined,
});
const members = computed(() => props.agents.filter((agent) => agent !== null));
const group = computed(() => members.value.length > 1);
/** Two above, one below: the first at the square's top-left, the second top-right, the third centred under them. */
const PLACE = ['left-0 top-0', 'right-0 top-0', 'bottom-0 left-1/2 -translate-x-1/2'];
const side = computed(() => props.small ?? Math.round(props.size / 2) + 2);
</script>

<template>
  <span class="relative flex shrink-0 items-center justify-center" :style="{ width: `${props.size}px`, height: `${props.size}px` }">
    <!-- The square is the avatars' containing block: the avatar itself keeps its own position -->
    <span v-for="(agent, index) in members.slice(0, 3)" :key="agent!.id" :class="cx(group && 'absolute', group && PLACE[index])">
      <MeiAgentAvatar
        :shape="agent!.profile.shape"
        :face="agent!.profile.face"
        :color="agent!.profile.color"
        :size="group ? side : props.size"
        :animated="false"
        :label="agent!.name"
      />
    </span>
  </span>
</template>

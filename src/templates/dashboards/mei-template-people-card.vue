<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * A page of people with when they arrived and what they do — the "latest
 * hires" card of a home or HR screen, a grid two across. A tile shows an
 * avatar (or the initials), the name, when they joined, and the role as a
 * chip; pressing it is the host's to act on. The count over the grid is
 * everyone who joined, not only those on the page; the buttons under the
 * grid turn the pages.
 *
 *   <MeiTemplatePeopleCard :people="hires" title="最新入职" :count="56" link-label="查看团队" @select="openProfile" @link="openTeam" />
 *
 * Internal: the dashboard templates use it.
 */
import type { TemplatePerson } from './template-data';

export interface TemplatePeopleCardProps {
  people?: TemplatePerson[];
  title?: string;
  /** The figure under the title: everyone who joined, not only those listed. */
  count?: number;
  /** Tiles a page. Default 4. */
  pageSize?: number;
  /** A link by the title: the team's page. */
  linkLabel?: string;
  /** What the second line says. Default `joined`. */
  caption?: 'joined' | 'team';
  ariaLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import { useFormat } from '@/foundations/format';
import { templateInitials } from './template-data';

defineOptions({ name: 'MeiTemplatePeopleCard' });

const props = withDefaults(defineProps<TemplatePeopleCardProps>(), {
  people: () => [],
  title: undefined,
  count: undefined,
  pageSize: 4,
  linkLabel: undefined,
  caption: 'joined', // check-copy:ignore
  ariaLabel: undefined,
});
const emit = defineEmits<{
  select: [person: TemplatePerson];
  link: [];
}>();
const format = useFormat();

/* The page on show; a shorter list starts again from the first */
const page = ref(0);
const pages = computed(() => Math.max(1, Math.ceil(props.people.length / props.pageSize)));
watch(pages, (count) => {
  if (page.value > count - 1) page.value = count - 1;
});
const tiles = computed(() => props.people.slice(page.value * props.pageSize, (page.value + 1) * props.pageSize));
const title = computed(() => props.title ?? '最新入职');
</script>

<template>
  <div class="flex min-w-0 flex-col gap-3 rounded-2xl bg-background-secondary-default p-4" :aria-label="props.ariaLabel ?? title">
    <div class="flex items-start justify-between gap-3 px-1">
      <div class="flex min-w-0 flex-col gap-0.5">
        <h2 class="text-body-medium text-foreground-icon-secondary">{{ title }}</h2>
        <p v-if="props.count !== undefined" class="text-title-1-medium text-text-primary tabular-nums">{{ format.number(props.count) }}</p>
      </div>
      <button
        v-if="props.linkLabel"
        type="button"
        class="shrink-0 cursor-pointer rounded-md px-1.5 py-0.5 text-body-medium text-text-primary outline-none transition-colors duration-150 hover:bg-background-primary-hover hover:underline focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        @click="emit('link')"
      >
        {{ props.linkLabel }}
      </button>
    </div>

    <ul class="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <li v-for="person in tiles" :key="person.id">
        <button
          type="button"
          class="flex w-full cursor-pointer flex-col gap-2 rounded-xl p-2.5 text-left outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          @click="emit('select', person)"
        >
          <span class="flex min-w-0 items-center gap-2.5">
            <MeiAvatar :src="person.avatar" :initials="templateInitials(person.name)" :alt="person.name" class="size-9 text-[18px] leading-6 font-semibold" />
            <span class="flex min-w-0 flex-1 flex-col">
              <span class="truncate text-body-medium text-text-primary">{{ person.name }}</span>
              <span class="truncate text-body-2-regular text-foreground-icon-secondary">
                <template v-if="props.caption === 'joined'">{{ format.relativeTime(person.joined) }}</template>
                <template v-else>{{ person.team }}</template>
              </span>
            </span>
          </span>
          <span class="self-start rounded-md border border-border-button-default px-1.5 py-0.5 text-body-2-medium whitespace-nowrap text-foreground-icon-secondary">{{ person.role }}</span>
        </button>
      </li>
    </ul>

    <div v-if="pages > 1" class="grid grid-cols-2 gap-2">
      <MeiButton variant="secondary" :disabled="page === 0" @click="page -= 1">上一页</MeiButton>
      <MeiButton variant="secondary" :disabled="page >= pages - 1" @click="page += 1">下一页</MeiButton>
    </div>
  </div>
</template>

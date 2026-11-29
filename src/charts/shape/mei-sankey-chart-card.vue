<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's SankeyChartCard.
 *
 * Where a total flows to: sources on the left, where it goes on the right,
 * a tinted ribbon a flow. Every ribbon leaving a node takes that node's
 * colour, so each source reads as one series; nodes without a colour take the
 * palette in turn. Sources are named with their value, sinks with their share
 * of everything that arrives. Hovering a node or a ribbon isolates it and
 * the figure follows.
 *
 *   const nodes = [{ name: "Deep work", color: "chart-7" }, { name: "Browsing", color: "neutral" }];
 *   const links = [{ source: "Deep work", target: "Browsing", value: 16.2 }];
 *   <MeiSankeyChartCard title="Tracked time" :nodes="nodes" :links="links" :format="(n) => `${n}h`" range="This week" :axis-labels="['Tracked time', 'Share']" />
 *   <MeiSankeyChartCard :nodes="nodes" :ranges="ranges" />
 *
 * `nodes` is a flat list and `links` reference a node by name or by index.
 * Node heights, the figure's total, the shares and the hover all follow from
 * the links.
 */
import type { ChartColor, ChartRange } from '@/charts/shared/chart-card-types';
import type { ChartRangeControl, ChartCardShellLabels } from '@/charts/shared/mei-chart-card-shell.vue';

export interface SankeyChartNode {
  name: string;
  /** The ribbons leaving the node take this colour; `neutral` keeps it grey. */
  color?: ChartColor;
}

export interface SankeyChartLink {
  source: string | number;
  target: string | number;
  value: number;
}

export interface SankeyChartRange extends ChartRange {
  links: SankeyChartLink[];
  nodes?: SankeyChartNode[];
  delta?: number;
  headline?: number;
}

export interface SankeyChartCardProps {
  nodes?: SankeyChartNode[];
  links?: SankeyChartLink[];
  /** How values read: the figure and the sources' labels. */
  format?: (value: number) => string;
  /** Two captions under the diagram: the sources' side, the sinks'. */
  axisLabels?: [string, string];
  title?: string;
  headline?: number;
  delta?: number;
  range?: string;
  ranges?: SankeyChartRange[];
  defaultRange?: string;
  /** The control a card with `ranges` shows. Default `dropdown`. */
  control?: ChartRangeControl;
  ariaLabel?: string;
  labels?: ChartCardShellLabels;
}

/** A demo week: where the tracked hours went. */
export const SANKEY_CHART_NODES: SankeyChartNode[] = [
  { name: '深度工作', color: 'chart-7' },
  { name: '会议', color: 'chart-5' },
  { name: '评审', color: 'chart-8' },
  { name: '事务', color: 'chart-6' },
  { name: '学习', color: 'chart-3' },
];

/** Sinks are named in the links; they take the palette in turn. */
export const SANKEY_CHART_LINKS: SankeyChartLink[] = [
  { source: '深度工作', target: '开发', value: 15.4 },
  { source: '深度工作', target: '写作', value: 11.2 },
  { source: '深度工作', target: '消息', value: 3.1 },
  { source: '会议', target: '通话', value: 9.6 },
  { source: '会议', target: '消息', value: 4.4 },
  { source: '会议', target: '规划', value: 3.2 },
  { source: '评审', target: '写作', value: 5.8 },
  { source: '评审', target: '消息', value: 2.6 },
  { source: '事务', target: '规划', value: 6.1 },
  { source: '事务', target: '消息', value: 5.3 },
  { source: '事务', target: '通话', value: 2.2 },
  { source: '学习', target: '写作', value: 4.4 },
  { source: '学习', target: '开发', value: 3.3 },
];

/** Three demo periods. */
export const SANKEY_CHART_RANGES: SankeyChartRange[] = [
  { id: 'week', label: '本周', delta: 0.036, nodes: SANKEY_CHART_NODES, links: SANKEY_CHART_LINKS },
  { id: 'last', label: '上周', delta: -0.021, nodes: SANKEY_CHART_NODES, links: SANKEY_CHART_LINKS.map((link) => ({ ...link, value: Math.round(link.value * 0.88 * 10) / 10 })) },
  { id: 'month', label: '本月', delta: 0.074, nodes: SANKEY_CHART_NODES, links: SANKEY_CHART_LINKS.map((link) => ({ ...link, value: Math.round(link.value * 4.2 * 10) / 10 })) },
];
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useElementSize } from '@vueuse/core';
import { bandPath } from '@/charts/shared/chart-geometry';
import { CHART_CYCLE, chartColor, formatInteger } from '@/charts/shared/chart-card-types';
import MeiChartCardShell from '@/charts/shared/mei-chart-card-shell.vue';
import { useChartRange } from '@/charts/shared/use-chart-range';

defineOptions({ name: 'MeiSankeyChartCard' });

const props = withDefaults(defineProps<SankeyChartCardProps>(), {
  nodes: () => [],
  links: () => [],
  format: undefined,
  axisLabels: undefined,
  title: undefined,
  headline: undefined,
  delta: undefined,
  range: undefined,
  ranges: undefined,
  defaultRange: undefined,
  control: 'dropdown',
  ariaLabel: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  'update:range': [id: string];
  rangeChange: [id: string];
  hover: [at: { node: string } | { link: number } | null];
}>();

const period = useChartRange(props, (id) => {
  emit('update:range', id);
  emit('rangeChange', id);
}, () => (props.links.length ? undefined : SANKEY_CHART_RANGES));
const range = computed(() => period.current.value);
const links = computed<SankeyChartLink[]>(() => range.value?.links ?? props.links);
const formatValue = (value: number) => (props.format ?? formatInteger)(value);

/* The nodes: those named, then any a link names; sources have outflows, sinks inflows */
const nodeIndex = computed(() => {
  const names: string[] = [];
  const index = new Map<string, number>();
  const seat = (name: string) => {
    if (!index.has(name)) {
      index.set(name, names.length);
      names.push(name);
    }
    return index.get(name)!;
  };
  const named = range.value?.nodes ?? props.nodes;
  named.forEach((node) => seat(node.name));
  links.value.forEach((link) => {
    seat(typeof link.source === 'number' ? named[link.source]?.name ?? String(link.source) : link.source);
    seat(typeof link.target === 'number' ? named[link.target]?.name ?? String(link.target) : link.target);
  });
  return { names, index };
});
const resolve = (reference: string | number) => (typeof reference === 'number' ? nodeIndex.value.names[reference] ?? String(reference) : reference);
const flows = computed(() => links.value.map((link, index) => ({ ...link, index, source: resolve(link.source), target: resolve(link.target) })));
const outOf = (name: string) => flows.value.filter((link) => link.source === name).reduce((sum, link) => sum + link.value, 0);
const into = (name: string) => flows.value.filter((link) => link.target === name).reduce((sum, link) => sum + link.value, 0);
const sources = computed(() => nodeIndex.value.names.filter((name) => outOf(name) > 0));
const sinks = computed(() => nodeIndex.value.names.filter((name) => into(name) > 0 && outOf(name) === 0));
/** A node's colour: the one it names, `neutral`, or the palette in the order the nodes come. */
const colorOf = (name: string) => {
  const named = (range.value?.nodes ?? props.nodes).find((node) => node.name === name);
  return chartColor(named?.color ?? CHART_CYCLE[(nodeIndex.value.index.get(name) ?? 0) % CHART_CYCLE.length], nodeIndex.value.index.get(name) ?? 0);
};
const total = computed(() => sources.value.reduce((sum, name) => sum + outOf(name), 0));
const sinkTotal = computed(() => sinks.value.reduce((sum, name) => sum + into(name), 0));

/* Hover: a node (its ribbons all light up) or one ribbon; the rest fade */
const hovered = ref<{ node: string } | { link: number } | null>(null);
const isLit = (link: (typeof flows.value)[number]) =>
  hovered.value === null || (hovered.value && 'link' in hovered.value ? hovered.value.link === link.index : hovered.value.node === link.source || hovered.value.node === link.target);
const hoveredName = computed(() => (hovered.value && 'node' in hovered.value ? hovered.value.node : undefined));
const hoveredLink = computed(() => (hovered.value && 'link' in hovered.value ? flows.value[hovered.value.link] : undefined));
const figure = computed(() => {
  if (hoveredLink.value) return hoveredLink.value.value;
  if (hoveredName.value) return sources.value.includes(hoveredName.value) ? outOf(hoveredName.value) : into(hoveredName.value);
  return range.value?.headline ?? props.headline ?? total.value;
});
const caption = computed(() => hoveredLink.value?.source ?? hoveredName.value);

/* The layout: sources stacked on the left, sinks on the right, a ribbon between the two */
const HEIGHT = 320;
const NODE_WIDTH = 10;
const LABEL_WIDTH = 104;
const PADDING = 8;
const NODE_GAP = 6;
/** A node takes at least this much of the stack, so the names beside them keep apart. */
const MIN_PITCH = 30;
const plotRef = ref<HTMLElement | null>(null);
const { width } = useElementSize(plotRef);

/**
 * The largest share scale at which a stack of nodes still fits in `room`:
 * each node takes its share plus a gap, or the least pitch, whichever is more.
 */
const unitFitting = (names: string[], sizeOf: (name: string) => number, room: number): number => {
  const heightAt = (unit: number) => names.reduce((sum, name) => sum + Math.max(sizeOf(name) * unit + NODE_GAP, MIN_PITCH), -NODE_GAP);
  const sum = names.reduce((total, name) => total + sizeOf(name), 0) || 1;
  const full = room / sum;
  if (heightAt(full) <= room) return full;
  let low = 0;
  let high = full;
  for (let pass = 0; pass < 24; pass += 1) {
    const mid = (low + high) / 2;
    if (heightAt(mid) > room) high = mid;
    else low = mid;
  }
  return low;
};

const layout = computed(() => {
  const list = flows.value;
  const room = HEIGHT - PADDING * 2;
  // One scale for both stacks, so a ribbon is as thick at each end
  const unit = Math.min(unitFitting(sources.value, outOf, room), unitFitting(sinks.value, into, room));
  const x0 = LABEL_WIDTH;
  const x1 = Math.max(x0 + 40, width.value - LABEL_WIDTH - NODE_WIDTH);
  const stack = (names: string[], sizeOf: (name: string) => number) => {
    const tops = new Map<string, number>();
    let cursor = PADDING;
    for (const name of names) {
      tops.set(name, cursor);
      cursor += Math.max(sizeOf(name) * unit + NODE_GAP, MIN_PITCH);
    }
    return tops;
  };
  const sourceTops = stack(sources.value, outOf);
  const sinkTops = stack(sinks.value, into);
  // A ribbon takes the next slice of each of its ends
  const outgoing = new Map<string, number>();
  const incoming = new Map<string, number>();
  const ribbons = list.map((link) => {
    const sourceTop = (sourceTops.get(link.source) ?? PADDING) + (outgoing.get(link.source) ?? 0) * unit;
    const sinkTop = (sinkTops.get(link.target) ?? PADDING) + (incoming.get(link.target) ?? 0) * unit;
    outgoing.set(link.source, (outgoing.get(link.source) ?? 0) + link.value);
    incoming.set(link.target, (incoming.get(link.target) ?? 0) + link.value);
    const thickness = Math.max(2, link.value * unit - 2);
    return { ...link, path: bandPath(x0 + NODE_WIDTH, sourceTop, sourceTop + thickness, x1, sinkTop, sinkTop + thickness, 0.5), color: colorOf(link.source) };
  });
  const sourceNodes = sources.value.map((name) => ({
    name,
    value: outOf(name),
    top: sourceTops.get(name) ?? PADDING,
    height: Math.max(4, outOf(name) * unit - 2),
    color: colorOf(name),
  }));
  const sinkNodes = sinks.value.map((name) => ({
    name,
    share: sinkTotal.value > 0 ? into(name) / sinkTotal.value : 0,
    top: sinkTops.get(name) ?? PADDING,
    height: Math.max(4, into(name) * unit - 2),
  }));
  return { x0, x1, ribbons, sourceNodes, sinkNodes };
});
const title = computed(() => props.title ?? '时间分配');
const hoverNode = (name: string | null) => {
  hovered.value = name === null ? null : { node: name };
  emit('hover', hovered.value);
};
const hoverLink = (index: number | null) => {
  hovered.value = index === null ? null : { link: index };
  emit('hover', hovered.value);
};
</script>

<template>
  <MeiChartCardShell
    :title="title"
    :value="figure"
    :format="formatValue"
    :delta="range?.delta ?? props.delta"
    :caption="caption"
    :range="period.pill.value"
    :ranges="period.options.value"
    :control="props.control"
    :aria-label="props.ariaLabel ?? title"
    :labels="props.labels"
    @update:range="period.select($event)"
    @range-change="(id) => emit('rangeChange', id)"
  >
    <div ref="plotRef" class="w-full" @mouseleave="hoverNode(null)">
      <svg :width="width" :height="HEIGHT" class="block w-full overflow-visible" role="img" :aria-label="props.ariaLabel ?? title">
        <!-- Ribbons: each in its source's colour; the ones not hovered fade -->
        <path
          v-for="ribbon in layout.ribbons"
          :key="ribbon.index"
          :d="ribbon.path"
          :fill="ribbon.color"
          fill-opacity="0.36"
          class="mei-chart-mark cursor-pointer"
          :class="!isLit(ribbon) && 'mei-chart-dimmed'"
          @mouseenter="hoverLink(ribbon.index)"
          @mouseleave="hoverLink(null)"
        />
        <!-- Sources on the left: name and value beside a bar in their colour -->
        <g v-for="node in layout.sourceNodes" :key="node.name" class="mei-chart-mark cursor-pointer" :class="hovered !== null && hoveredName !== node.name && 'mei-chart-dimmed'" @mouseenter="hoverNode(node.name)" @mouseleave="hoverNode(null)">
          <rect :x="layout.x0" :y="node.top" :width="NODE_WIDTH" :height="node.height" rx="4" :fill="node.color" />
          <text :x="layout.x0 - 12" :y="node.top + node.height / 2 - 8" text-anchor="end" dominant-baseline="central" class="mei-chart-node-label">{{ node.name }}</text>
          <text :x="layout.x0 - 12" :y="node.top + node.height / 2 + 10" text-anchor="end" dominant-baseline="central" class="mei-chart-node-value">{{ formatValue(node.value) }}</text>
        </g>
        <!-- Sinks on the right: a neutral bar, the name and its share -->
        <g v-for="node in layout.sinkNodes" :key="node.name" class="mei-chart-mark cursor-pointer" :class="hovered !== null && hoveredName !== node.name && 'mei-chart-dimmed'" @mouseenter="hoverNode(node.name)" @mouseleave="hoverNode(null)">
          <rect :x="layout.x1" :y="node.top" :width="NODE_WIDTH" :height="node.height" rx="4" fill="var(--mei-color-chart-neutral)" />
          <text :x="layout.x1 + NODE_WIDTH + 12" :y="node.top + node.height / 2" dominant-baseline="central" class="mei-chart-node-label">{{ node.name }} · {{ Math.round(node.share * 100) }}%</text>
        </g>
      </svg>
    </div>
    <template v-if="props.axisLabels" #footer>
      <div class="flex items-center justify-between text-body-regular text-foreground-icon-tertiary">
        <span>{{ props.axisLabels[0] }}</span>
        <span>{{ props.axisLabels[1] }}</span>
      </div>
    </template>
  </MeiChartCardShell>
</template>

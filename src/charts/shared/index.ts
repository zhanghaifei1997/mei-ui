/* 图表卡的共用部分：卡片外壳、周期选择、调色与格式化、几何工具（原创实现）。 */
export { default as MeiChartCardShell } from './mei-chart-card-shell.vue';
export type { ChartCardShellLabels, ChartCardShellProps, ChartRangeControl } from './mei-chart-card-shell.vue';
export { default as MeiChartRangeControl } from './mei-chart-range-control.vue';
export type { ChartRangeControlProps } from './mei-chart-range-control.vue';
export { default as MeiChartStepper } from './mei-chart-stepper.vue';
export type { ChartStepperProps } from './mei-chart-stepper.vue';
export { useChartRange } from './use-chart-range';
export type { ChartRangeProps } from './use-chart-range';
export {
  CHART_CYCLE,
  chartColor,
  describeFraction,
  findRange,
  formatCompact,
  formatDuration,
  formatInteger,
  formatPercent,
  hasActiveShade,
  share,
  stepRange,
  trackColor,
} from './chart-card-types';
export type { ChartColor, ChartRange, ChartSeries, ChartTile } from './chart-card-types';
export { ticksCovering, usePlotBox } from './use-cartesian-plot';
export type { CartesianFrame, CartesianInsets } from './use-cartesian-plot';
export {
  arcPath,
  areaBetween,
  areaUnder,
  bandIndex,
  bandPath,
  ceiling,
  clamp,
  easeInOut,
  linePath,
  linearScale,
  niceTicks,
  offsetIn,
  polar,
  polygonPath,
  polylineLength,
  rectPath,
  thinOut,
} from './chart-geometry';
export type { Point } from './chart-geometry';

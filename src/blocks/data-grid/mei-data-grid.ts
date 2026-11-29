/**
 * Ported from BoardUI 'components/application/data-grid/data-grid.tsx' (MIT).
 *
 * The public face of MeiDataGrid: the SFC under a hand-written generic
 * constructor signature.
 *
 * A `<script setup generic>` SFC is typed, for whoever uses it, as a function
 * whose props parameter is `Awaited<typeof setup>['props']`. Inferring `T`
 * from the props means reasoning through that conditional type and index,
 * which TypeScript does unreliably — with the grid's props it gave up and fell
 * back to `object`, so `columns` and `getRowId` stopped type-checking. A plain
 * construct signature has no such detour: `new <T>(props)` infers `T` straight
 * from the object it is given, which is how vue-tsc instantiates components in
 * templates.
 *
 * Two more details keep that inference working in templates:
 *  - the data callback is an event (`@data-change` / `v-model:data`), not a
 *    prop. For an undeclared `@event`, vue-tsc copies a `{} as any` listener
 *    into the props it infers from, and one `any` in a spread is enough for
 *    TypeScript to abandon the inference;
 *  - `ariaLabel` is optional, so the usual `aria-label="…"` attribute — which
 *    TypeScript does not equate with a required `ariaLabel` prop — type-checks.
 */
import type { ComponentPublicInstance } from 'vue';
import MeiDataGridSfc from './mei-data-grid.vue';
import type { DataGridEmits, DataGridProps } from './data-grid-types';

/** What a template ref on the grid, or `InstanceType<typeof MeiDataGrid>`, resolves to. */
export type MeiDataGridInstance<T extends object> = ComponentPublicInstance<
  DataGridProps<T>,
  {},
  {},
  {},
  {},
  { 'update:data': [data: T[]]; dataChange: [data: T[]] }
>;

export const MeiDataGrid = MeiDataGridSfc as unknown as new <T extends object>(props: DataGridProps<T>) => MeiDataGridInstance<T>;

export type { DataGridEmits };

/**
 * Ported from BoardUI 'components/application/data-grid/data-grid.tsx' (cell rendering, MIT).
 * What a cell shows: the column's `format` (free to return a string or a
 * Vue node), else the value as text. Internal to MeiDataGrid.
 */
import { defineComponent, type PropType } from 'vue';

export const MeiGridCellContent = defineComponent({
  name: 'MeiGridCellContent',
  props: {
    // `never` as the parameter: a formatter typed for its column's value is always accepted
    render: { type: Function as PropType<(value: never) => unknown>, default: undefined },
    value: { type: [String, Number, Boolean, Object, Array] as PropType<unknown>, required: true },
  },
  setup(props) {
    return () => (props.render ? props.render(props.value as never) : String(props.value ?? ''));
  },
});

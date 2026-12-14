import { RowDetailActions } from '@chobantonov/jsonforms-vue-extended-renderers';
import { type RowDetailState } from '@chobantonov/jsonforms-vue-renderer-common';
import type { CellClickedEvent, ColDef, GridApi, ICellRendererParams } from 'ag-grid-community';
import {
  defineComponent,
  h,
  markRaw,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type PropType,
  type Ref,
} from 'vue';

import { detailButtons } from '../components/rowDetailButtons';

const detailsColumn = 'jsonforms-row-details';
const selectionColumn = 'ag-Grid-SelectionColumn';

const GridRowDetailAction = defineComponent({
  props: {
    params: {
      type: Object as PropType<ICellRendererParams & { detail: RowDetailState }>,
      required: true,
    },
  },
  setup(props) {
    const index = ref(props.params.node.sourceRowIndex);
    const syncIndex = () => {
      index.value = props.params.node.sourceRowIndex;
    };
    const api = props.params.api;
    watch(() => props.params, syncIndex);
    onMounted(() => api.addEventListener('modelUpdated', syncIndex));
    onBeforeUnmount(() => api.removeEventListener('modelUpdated', syncIndex));
    return () =>
      index.value < 0
        ? undefined
        : h(RowDetailActions, {
            state: props.params.detail,
            index: index.value,
            buttons: detailButtons,
          });
  },
});

export function gridDetailColumn(detail: RowDetailState): ColDef {
  return {
    colId: detailsColumn,
    headerName: detail.text('collection.details', 'Details'),
    width: 145,
    pinned: 'right',
    sortable: false,
    filter: false,
    resizable: false,
    suppressMovable: true,
    suppressKeyboardEvent: ({ event }) =>
      (event.key === 'Enter' || event.key === ' ') &&
      event.target instanceof Element &&
      !!event.target.closest('button'),
    cellRenderer: GridRowDetailAction,
    // The grid reuses cell parameters, and the Vue wrapper can make them reactive.
    cellRendererParams: { detail: markRaw(detail), suppressMouseEventHandling: () => true },
  };
}

export function useGridRowDetails(
  detail: RowDetailState,
  host: Ref<HTMLElement | undefined>,
  grid: Ref<GridApi | null>,
) {
  function applyHighlight() {
    const container = host.value;
    const api = grid.value;
    if (!container || !api || !detail.options.value) return;
    const index = detail.visible.value ? detail.selectedIndex.value : undefined;
    const row =
      index === undefined
        ? undefined
        : api.getRenderedNodes().find((node) => node.sourceRowIndex === index);
    for (const element of container.querySelectorAll('.ag-row[row-id]')) {
      const current = row?.id !== undefined && element.getAttribute('row-id') === row.id;
      element.classList.toggle('jsonforms-detail-current-row', current);
      if (current) element.setAttribute('aria-current', 'true');
      else element.removeAttribute('aria-current');
    }
  }
  const highlight = () => void nextTick(applyHighlight);
  watch([detail.options, detail.visible, detail.selectedIndex], highlight, { flush: 'post' });

  function selectGridRow(event: CellClickedEvent) {
    if (!detail.isPanel.value || event.node.sourceRowIndex < 0) return;
    if ([selectionColumn, detailsColumn].includes(event.column.getColId())) return;
    if (
      event.event?.target instanceof Element &&
      event.event.target.closest('button,a,.ag-selection-checkbox')
    )
      return;
    void detail.select(event.node.sourceRowIndex);
  }

  return { highlight, selectGridRow };
}

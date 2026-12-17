import { useVuetifyArrayControl } from '../util/controlFeedback';
import { useArrayItems } from '@chobantonov/jsonforms-vue-extended-renderers';
import { useArrayItemLabel, useArrayPanelState } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { useJsonFormsArrayControl, type RendererProps } from '@jsonforms/vue';
import { useIcons } from '@jsonforms/vue-vuetify';
import type { Ref } from 'vue';
import type { TableRowAction } from './ArrayTableRenderer';

export function useVuetifyCollection(
  props: RendererProps<ControlElement>,
  catalog: 'arrayLayout' | 'listWithDetail',
  active: Ref<number[]>,
  focusFallback: () => HTMLElement | undefined,
  scrollToItem?: (index: number) => void,
) {
  const input = useVuetifyArrayControl(useJsonFormsArrayControl(props));
  const { control, styles } = input;
  const icons = useIcons();
  const style = catalog === 'listWithDetail' ? styles.listWithDetail : styles.arrayList;
  const panel = useArrayPanelState(control);
  const collection = useArrayItems(
    { ...input, dispatchSchema: () => props.schema },
    catalog,
    active,
    focusFallback,
    panel.expand,
    scrollToItem,
  );

  function itemActions(index: number): TableRowAction[] {
    const current = icons.current.value;
    const actionIcons = {
      up: current.itemMoveUp,
      down: current.itemMoveDown,
      remove: current.itemDelete,
    };
    return collection.itemActions(index, style).map((action) => ({
      ...action,
      icon: actionIcons[action.key],
    }));
  }

  return {
    ...input,
    childLabelForIndex: useArrayItemLabel(control),
    ...collection,
    collection,
    panel,
    detail: collection.foundUISchema,
    length: collection.dataLength,
    icons,
    itemActions,
  };
}

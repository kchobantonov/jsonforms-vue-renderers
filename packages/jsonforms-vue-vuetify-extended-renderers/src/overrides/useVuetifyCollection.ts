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
  const { control, appliedOptions, styles } = input;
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
    const { enabled, readonly, translations } = control.value;
    const current = icons.current.value;
    const deletion: TableRowAction = {
      key: 'remove',
      label: translations.removeAriaLabel,
      tooltip: translations.removeTooltip,
      icon: current.itemDelete,
      className: style.itemDelete,
      disabled: !collection.removal.canRemove([index]),
      run: (event) => collection.removal.requestRemoval([index], event),
    };
    if (!appliedOptions.value.showSortButtons) return [deletion];
    return [
      {
        key: 'up',
        label: translations.upAriaLabel,
        tooltip: translations.up,
        icon: current.itemMoveUp,
        className: style.itemMoveUp,
        disabled: !enabled || readonly || index <= 0,
        run: () => collection.moveUp(index),
      },
      {
        key: 'down',
        label: translations.downAriaLabel,
        tooltip: translations.down,
        icon: current.itemMoveDown,
        className: style.itemMoveDown,
        disabled: !enabled || readonly || index >= collection.dataLength.value - 1,
        run: () => collection.moveDown(index),
      },
      deletion,
    ];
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

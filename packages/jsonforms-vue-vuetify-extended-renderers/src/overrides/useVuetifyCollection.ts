import {
  arrayItemEditorSchema,
  findArrayItemDetail,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { isControlEditable } from '@chobantonov/jsonforms-vue-renderer-common';
import { createDefaultValue, type ControlElement } from '@jsonforms/core';
import { useJsonFormsArrayControl, type RendererProps } from '@jsonforms/vue';
import { useIcons, useVuetifyArrayControl } from '@jsonforms/vue-vuetify';
import { computed } from 'vue';
import type { TableRowAction } from './ArrayTableRenderer';

export function useVuetifyCollection(props: RendererProps<ControlElement>, detailList = false) {
  const input = useVuetifyArrayControl(useJsonFormsArrayControl(props));
  const { control, appliedOptions, styles } = input;
  const icons = useIcons();
  const style = detailList ? styles.listWithDetail : styles.arrayList;
  const items = computed(() => (Array.isArray(control.value.data) ? control.value.data : []));
  const length = computed(() => items.value.length);
  const editable = computed(() => isControlEditable(control.value));
  const restricted = computed(() => appliedOptions.value.restrict === true);
  const addDisabled = computed(
    () =>
      !editable.value ||
      (restricted.value && length.value >= (control.value.arraySchema?.maxItems ?? Infinity)),
  );
  const removeDisabled = computed(
    () =>
      !editable.value ||
      (restricted.value && length.value <= (control.value.arraySchema?.minItems ?? 0)),
  );
  const detail = computed(() => findArrayItemDetail(control.value));
  const itemEditorSchema = computed(() => arrayItemEditorSchema(control.value.schema));

  function add() {
    if (addDisabled.value) return;
    const { path, schema, rootSchema } = control.value;
    input.addItem(path, createDefaultValue(schema, rootSchema))();
  }

  function remove(index: number) {
    if (!removeDisabled.value && index >= 0 && index < length.value) {
      input.removeItems?.(control.value.path, [index])();
    }
  }

  function itemActions(index: number, requestRemoval = remove): TableRowAction[] {
    const { path, translations } = control.value;
    const current = icons.current.value;
    const deletion: TableRowAction = {
      key: 'remove',
      label: translations.removeAriaLabel,
      tooltip: translations.removeTooltip,
      icon: current.itemDelete,
      className: style.itemDelete,
      disabled: removeDisabled.value,
      run: () => requestRemoval(index),
    };
    if (!appliedOptions.value.showSortButtons) return [deletion];
    return [
      {
        key: 'up',
        label: translations.upAriaLabel,
        tooltip: translations.up,
        icon: current.itemMoveUp,
        className: style.itemMoveUp,
        disabled: !editable.value || index <= 0,
        run: () => input.moveUp?.(path, index)(),
      },
      {
        key: 'down',
        label: translations.downAriaLabel,
        tooltip: translations.down,
        icon: current.itemMoveDown,
        className: style.itemMoveDown,
        disabled: !editable.value || index >= length.value - 1,
        run: () => input.moveDown?.(path, index)(),
      },
      deletion,
    ];
  }

  return {
    ...input,
    icons,
    items,
    length,
    addDisabled,
    removeDisabled,
    detail,
    itemEditorSchema,
    add,
    remove,
    itemActions,
  };
}

import {
  createArrayItemValue,
  isControlEditable,
  useArrayCollectionPages,
  useArrayItemIdentity,
  useArrayRowRemoval,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ArrayTranslations, JsonSchema7 } from '@jsonforms/core';
import type { useJsonFormsArrayControl } from '@jsonforms/vue';
import { computed, nextTick, type Ref } from 'vue';
import { arrayItemEditorSchema, findArrayItemDetail } from './arrayItemDetail';

type ArrayBinding = ReturnType<typeof useJsonFormsArrayControl>;
type ArrayItemsInput = Omit<ArrayBinding, 'control'> & {
  dispatchSchema?: () => ArrayBinding['control']['value']['rootSchema'];
  control: Readonly<Ref<ArrayBinding['control']['value'] & { translations: ArrayTranslations }>>;
  appliedOptions: Readonly<Ref<Record<string, any>>>;
};
type CollectionItemAction = {
  key: 'up' | 'down' | 'remove';
  label?: string;
  tooltip?: string;
  className?: string;
  disabled: boolean;
  run: (event: MouseEvent) => void | Promise<void>;
};
type CollectionItemClasses = { itemMoveUp?: string; itemMoveDown?: string; itemDelete?: string };

export function useArrayItems(
  input: ArrayItemsInput,
  catalog: 'arrayLayout' | 'listWithDetail',
  active: Ref<number[]>,
  focusFallback: () => HTMLElement | undefined,
  expand?: () => void,
  scrollToItem?: (index: number) => void,
) {
  const { control, appliedOptions } = input;
  const items = computed(() => (Array.isArray(control.value.data) ? control.value.data : []));
  const dataLength = computed(() => items.value.length);
  const activeIndex = computed(() => active.value[0]);
  const path = computed(() => control.value.path);
  const identity = useArrayItemIdentity(path, active);
  async function select(index?: number) {
    if (index === activeIndex.value) return;
    const scope = path.value;
    const target = index === undefined ? undefined : identity.target(index);
    if (!(await identity.settle()) || scope !== path.value) return;
    if (!target) {
      active.value = [];
      return;
    }
    const current = identity.locate(target);
    if (current !== undefined) active.value = [current];
  }
  const activeKey = computed({
    get: () => activeIndex.value?.toString() ?? '',
    set: (value: string | number | undefined) => {
      void select(value === '' || value === undefined ? undefined : Number(value));
    },
  });
  const pages = useArrayCollectionPages(control, false, revealItem, expand, (index) => {
    const target = identity.target(index);
    return () => identity.locate(target);
  });

  async function revealItem(name: string) {
    const index = Number(name);
    const scope = control.value.path;
    active.value = [index];
    scrollToItem?.(pages.visibleIndices.value.indexOf(index));
    await nextTick();
    if (control.value.path !== scope) return;
    focusFallback()
      ?.querySelector(`[data-array-item="${index}"]`)
      ?.closest<HTMLElement>('button, [role="button"], [role="option"]')
      ?.focus();
  }

  const editable = computed(
    () =>
      control.value.visible &&
      isControlEditable(control.value) &&
      (control.value.schema as JsonSchema7).readOnly !== true,
  );
  const itemEditorSchema = computed(() => arrayItemEditorSchema(control.value.schema));
  const foundUISchema = computed(() => findArrayItemDetail(control.value));
  const detailProps = computed(() => ({
    control: control.value,
    layout: foundUISchema.value,
    schema: itemEditorSchema.value,
    index: activeIndex.value,
  }));
  const removal = useArrayRowRemoval(
    control,
    appliedOptions,
    identity,
    (path, indices) => {
      if (!input.removeItems) return;
      const [removed] = indices;
      const selection = active.value
        .filter((index) => index !== removed)
        .map((index) => (index > removed ? index - 1 : index));
      identity.change(input.removeItems(path, indices), selection);
    },
    catalog,
    focusFallback,
    input.dispatchSchema,
  );
  const addDisabled = computed(
    () =>
      !editable.value ||
      appliedOptions.value.disableAdd === true ||
      dataLength.value >= removal.bounds.value.maxItems,
  );
  const removeDisabled = computed(() => !removal.canRemoveAny.value);
  const showSortButtons = computed(() => !!appliedOptions.value.showSortButtons);

  function addItem() {
    if (addDisabled.value) return;
    const index = dataLength.value;
    const { path, schema, rootSchema } = control.value;
    const selection =
      catalog === 'listWithDetail' || !appliedOptions.value.collapseNewItems
        ? [index]
        : active.value;
    identity.change(input.addItem(path, createArrayItemValue(schema, rootSchema)), selection);
  }

  async function move(index: number, direction: -1 | 1) {
    const moveItem = direction < 0 ? input.moveUp : input.moveDown;
    if (!editable.value || !moveItem) return;
    const target = identity.target(index);
    if (!(await identity.settle()) || !editable.value) return;
    const current = identity.locate(target);
    if (current === undefined) return;
    const next = current + direction;
    if (next < 0 || next >= dataLength.value) return;
    const selection = active.value.map((item) => {
      if (item === current) return next;
      return item === next ? current : item;
    });
    identity.change(moveItem(path.value, current), selection);
  }

  function itemActions(index: number, classes: CollectionItemClasses): CollectionItemAction[] {
    const { translations } = control.value;
    const remove: CollectionItemAction = {
      key: 'remove',
      label: translations.removeAriaLabel,
      tooltip: translations.removeTooltip,
      className: classes.itemDelete,
      disabled: !removal.canRemove([index]),
      run: (event) => removal.requestRemoval([index], event),
    };
    if (!showSortButtons.value) return [remove];
    return [
      {
        key: 'up',
        label: translations.upAriaLabel,
        tooltip: translations.up,
        className: classes.itemMoveUp,
        disabled: !editable.value || index === 0,
        run: () => move(index, -1),
      },
      {
        key: 'down',
        label: translations.downAriaLabel,
        tooltip: translations.down,
        className: classes.itemMoveDown,
        disabled: !editable.value || index === dataLength.value - 1,
        run: () => move(index, 1),
      },
      remove,
    ];
  }

  return {
    ...pages,
    items,
    dataLength,
    editable,
    translations: computed(() => control.value.translations),
    showSortButtons,
    activeIndex,
    activeKey,
    select,
    itemEditorSchema,
    foundUISchema,
    detailProps,
    addDisabled,
    removeDisabled,
    removal,
    itemActions,
    add: () => pages.addAndReveal(addItem),
    moveUp: (index: number) => move(index, -1),
    moveDown: (index: number) => move(index, 1),
  };
}

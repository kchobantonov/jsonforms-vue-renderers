import {
  isControlEditable,
  useArrayCollectionPages,
  useArrayRowRemoval,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { createDefaultValue, type ArrayTranslations, type JsonSchema7 } from '@jsonforms/core';
import type { useJsonFormsArrayControl } from '@jsonforms/vue';
import { computed, nextTick, watch, type Ref } from 'vue';
import { arrayItemEditorSchema, findArrayItemDetail } from './arrayItemDetail';

type ArrayBinding = ReturnType<typeof useJsonFormsArrayControl>;
type ArrayItemsInput = Omit<ArrayBinding, 'control'> & {
  control: Readonly<Ref<ArrayBinding['control']['value'] & { translations: ArrayTranslations }>>;
  appliedOptions: Readonly<Ref<Record<string, any>>>;
};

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
  const select = (index?: number) => {
    active.value = index === undefined ? [] : [index];
  };
  const activeKey = computed({
    get: () => activeIndex.value?.toString() ?? '',
    set: (value: string | number | undefined) => {
      select(value === '' || value === undefined ? undefined : Number(value));
    },
  });
  const pages = useArrayCollectionPages(control, false, revealItem, expand);

  async function revealItem(name: string) {
    const index = Number(name);
    const scope = control.value.path;
    select(index);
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
  const addDisabled = computed(
    () =>
      !editable.value ||
      appliedOptions.value.disableAdd === true ||
      (appliedOptions.value.restrict === true &&
        dataLength.value >= (control.value.arraySchema?.maxItems ?? Infinity)),
  );
  watch(dataLength, (length) => {
    if (active.value.some((index) => index >= length)) {
      active.value = active.value.filter((index) => index < length);
    }
  });
  watch(
    () => control.value.path,
    () => {
      active.value = [];
    },
  );

  const removal = useArrayRowRemoval(
    control,
    appliedOptions,
    undefined,
    (path, indices) => {
      if (!input.removeItems) return;
      const [removed] = indices;
      active.value = active.value
        .filter((index) => index !== removed)
        .map((index) => (index > removed ? index - 1 : index));
      input.removeItems(path, indices)();
    },
    catalog,
    focusFallback,
  );
  const removeDisabled = computed(() => !removal.canRemoveAny.value);

  function addItem() {
    if (addDisabled.value) return;
    const index = dataLength.value;
    const { path, schema, rootSchema } = control.value;
    input.addItem(path, createDefaultValue(schema, rootSchema))();
    if (catalog === 'listWithDetail' || !appliedOptions.value.collapseNewItems) {
      active.value = [index];
    }
  }

  function move(index: number, direction: -1 | 1) {
    const next = index + direction;
    const moveItem = direction < 0 ? input.moveUp : input.moveDown;
    if (
      !editable.value ||
      !moveItem ||
      ![index, next].every((item) => item >= 0 && item < dataLength.value)
    )
      return;
    active.value = active.value.map((item) => {
      if (item === index) return next;
      return item === next ? index : item;
    });
    moveItem(control.value.path, index)();
  }

  return {
    ...pages,
    items,
    dataLength,
    editable,
    translations: computed(() => control.value.translations),
    showSortButtons: computed(() => !!appliedOptions.value.showSortButtons),
    activeIndex,
    activeKey,
    select,
    itemEditorSchema,
    foundUISchema,
    addDisabled,
    removeDisabled,
    removal,
    add: () => pages.addAndReveal(addItem),
    moveUp: (index: number) => move(index, -1),
    moveDown: (index: number) => move(index, 1),
  };
}

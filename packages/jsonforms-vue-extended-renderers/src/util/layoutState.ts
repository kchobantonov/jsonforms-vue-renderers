import {
  Resolve,
  getAjv,
  getConfig,
  isVisible,
  type UISchemaElement,
  type Layout,
  type JsonFormsSubStates,
} from '@jsonforms/core';
import { computed, inject, ref, watch, useId, type Ref } from 'vue';
import {
  conditionalChildIndex,
  conditionalFieldActive,
  ownsProperty,
  sectionBindingPath,
  useCollapsedOption,
  resolveLayoutItem,
  resolveLayoutSizing,
  watchUIDiagnostics,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { useObjectGroup } from './objectValidation';
import { useCurrentConditionalProjection } from './useConditionalFields';

export const hasGroupValue = (value: unknown): boolean => {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.some(hasGroupValue);
  if (typeof value === 'object') return Object.values(value).some(hasGroupValue);
  return true;
};
export const groupHasData = (
  element: UISchemaElement,
  data: unknown,
  path = '',
  active: (element: UISchemaElement) => boolean = () => true,
): boolean => {
  const context = path ? Resolve.data(data, path) : data;
  const visited = new Set<UISchemaElement>();
  function containsData(node: UISchemaElement): boolean {
    if (visited.has(node) || !active(node)) return false;
    visited.add(node);
    const segments = sectionBindingPath(node);
    if (segments && hasGroupValue(boundValue(context, segments))) return true;
    return (node as Partial<Layout>).elements?.some(containsData) ?? false;
  }
  return containsData(element);
};

function boundValue(value: unknown, segments: string[]) {
  for (const key of segments) {
    if (!value || typeof value !== 'object' || !ownsProperty(value, key)) return undefined;
    value = (value as Record<string, unknown>)[key];
  }
  return value;
}
export const useGroupState = (
  layout: Ref<{ uischema: UISchemaElement; path: string; config?: unknown }>,
  options: Ref<Record<string, any>>,
) => {
  const jsonforms = inject<JsonFormsSubStates>('jsonforms');
  const projection = useCurrentConditionalProjection(() => layout.value.path);
  const collapsed = ref(false);
  const initial = useCollapsedOption(
    () => layout.value.uischema.options?.collapsed,
    () => layout.value.config,
    'group',
  );
  watch(
    () => initial.value === true,
    (value) => {
      collapsed.value = value;
    },
    { immediate: true },
  );
  const object = useObjectGroup(() => layout.value);
  return {
    contentId: useId(),
    ownsObject: object.ownsObject,
    collapsible: computed(() => options.value.collapsible === true),
    collapsed: computed(() => options.value.collapsible === true && collapsed.value),
    hasData: computed(
      () =>
        options.value.showDataIndicator === true &&
        groupHasData(layout.value.uischema, jsonforms?.core?.data, layout.value.path, (element) =>
          conditionalFieldActive(element, projection.value),
        ),
    ),
    toggle: () => {
      collapsed.value = !collapsed.value;
    },
  };
};
export const HORIZONTAL_COLUMNS = 16;
export const isValidColumns = (value: unknown): boolean =>
  value === undefined ||
  value === null ||
  value === 'auto' ||
  (typeof value === 'number' && Number.isInteger(value) && value >= 2 && value <= 16);
export const horizontalLayoutWidths = (values: readonly unknown[], gap = '1rem') => {
  const fixed = values.map((value) =>
    typeof value === 'number' && isValidColumns(value) ? value : undefined,
  );
  const rows: number[][] = [[]];
  const allAuto = fixed.every((value) => value === undefined);
  let used = 0;
  fixed.forEach((value, index) => {
    const minimum = value ?? 2;
    if (!allAuto && used + minimum > 16) {
      rows.push([]);
      used = 0;
    }
    rows[rows.length - 1].push(index);
    used += minimum;
  });
  return rows.flatMap((indices, row) => {
    const reserved = indices.reduce((sum, index) => sum + (fixed[index] ?? 0), 0);
    const autos = indices.filter((index) => fixed[index] === undefined).length;
    return indices.map((index) => {
      const columns = fixed[index] ?? (16 - reserved) / autos;
      const fraction = columns / 16;
      return {
        row,
        columns,
        style: {
          flex: `0 0 calc(${fraction * 100}% - ${gap} * ${(indices.length - 1) * fraction})`,
          minWidth: '0',
        },
        diagnostic: isValidColumns(values[index])
          ? undefined
          : 'Columns must be Auto or an integer from 2 through 16.',
      };
    });
  });
};
export function normalizeLayoutPart(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const names = new Set(
    value.split(/\s+/).filter((token) => /^[A-Za-z][A-Za-z0-9_-]*$/.test(token)),
  );
  return names.size ? [...names].join(' ') : undefined;
}

export function hasLayoutParts(layout: UISchemaElement): boolean {
  const elements = (layout as Partial<Layout>).elements;
  return (
    Array.isArray(elements) &&
    elements.some((element) => normalizeLayoutPart(element.options?.part) !== undefined)
  );
}

export const useLayoutSlots = (layout: Ref<{ uischema: Layout; path: string }>) => {
  const jsonforms = inject<JsonFormsSubStates>('jsonforms');
  return computed(() => {
    const state = { jsonforms: jsonforms ?? {} };
    const elements = layout.value.uischema.elements ?? [];
    return elements
      .map((element, index) => ({
        element,
        index: conditionalChildIndex(elements, index),
        part: normalizeLayoutPart(element.options?.part),
      }))
      .filter(
        ({ element }) =>
          !jsonforms ||
          isVisible(
            element,
            jsonforms.core?.data,
            layout.value.path,
            getAjv(state),
            getConfig(state),
          ),
      );
  });
};
export function useGroupItemSizing(
  layout: Ref<{ uischema: Layout; config?: unknown; visible?: boolean }>,
  slots?: ReturnType<typeof useLayoutSlots>,
) {
  const sizing = computed(() =>
    resolveLayoutSizing(layout.value.uischema.options, layout.value.config, 'column'),
  );
  if (slots) {
    watchUIDiagnostics(
      () =>
        layout.value.visible === false
          ? []
          : [
              ...sizing.value.diagnostics,
              ...slots.value.flatMap(
                ({ element, index }) => resolveLayoutItem(element, index, sizing.value).diagnostics,
              ),
            ],
      (diagnostic) => diagnostic.message,
    );
  }
  return (element: UISchemaElement, index: number) =>
    resolveLayoutItem(element, index, sizing.value).style;
}

export function useGroupItems<T extends { uischema: Layout; path: string; config?: unknown }>(
  layout: Ref<T>,
) {
  const slots = useLayoutSlots(layout);
  const itemStyle = useGroupItemSizing(layout, slots);
  return computed(() => ({ layout: layout.value, items: slots.value, itemStyle }));
}

export const useHorizontalLayout = (layout: Ref<{ uischema: Layout; path: string }>) => {
  const slots = useLayoutSlots(layout);
  return computed(() => {
    const elements = slots.value;
    const widths = horizontalLayoutWidths(elements.map(({ element }) => element.options?.columns));
    return elements.map((item, index) => ({ ...item, ...widths[index] }));
  });
};
export const splitCssSize = (value: unknown): string | undefined =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? `${value}px`
    : typeof value === 'string' && value.trim()
      ? value.trim()
      : undefined;

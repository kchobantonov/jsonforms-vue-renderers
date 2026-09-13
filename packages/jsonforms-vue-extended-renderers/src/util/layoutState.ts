import {
  Resolve,
  toDataPathSegments,
  getAjv,
  getConfig,
  isVisible,
  type UISchemaElement,
  type Layout,
  type JsonFormsSubStates,
} from '@jsonforms/core';
import { computed, inject, ref, watch, useId, type Ref } from 'vue';

export const hasGroupValue = (value: unknown): boolean => {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.some(hasGroupValue);
  if (typeof value === 'object') return Object.values(value).some(hasGroupValue);
  return true;
};
export const groupHasData = (element: UISchemaElement, data: unknown, path = ''): boolean => {
  const node = element as UISchemaElement & { scope?: string; elements?: UISchemaElement[] };
  if (node.type === 'Control' && typeof node.scope === 'string') {
    const value = toDataPathSegments(node.scope).reduce<unknown>(
      (current, key) =>
        current !== null && typeof current === 'object'
          ? (current as Record<string, unknown>)[key]
          : undefined,
      path ? Resolve.data(data, path) : data,
    );
    if (hasGroupValue(value)) return true;
  }
  return node.elements?.some((child) => groupHasData(child, data, path)) ?? false;
};
export const useGroupState = (
  layout: Ref<{ uischema: UISchemaElement; path: string }>,
  options: Ref<Record<string, any>>,
) => {
  const jsonforms = inject<JsonFormsSubStates>('jsonforms');
  const collapsed = ref(false);
  watch(
    () => options.value.collapsed === true,
    (value) => {
      collapsed.value = value;
    },
    { immediate: true },
  );
  return {
    contentId: useId(),
    collapsible: computed(() => options.value.collapsible === true),
    collapsed: computed(() => options.value.collapsible === true && collapsed.value),
    hasData: computed(
      () =>
        options.value.showDataIndicator === true &&
        groupHasData(layout.value.uischema, jsonforms?.core?.data, layout.value.path),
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
export const useHorizontalLayout = (layout: Ref<{ uischema: Layout; path: string }>) => {
  const jsonforms = inject<JsonFormsSubStates>('jsonforms');
  return computed(() => {
    const state = { jsonforms: jsonforms! };
    const elements = (layout.value.uischema.elements ?? [])
      .map((element, index) => ({ element, index }))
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
    const widths = horizontalLayoutWidths(elements.map(({ element }) => element.options?.columns));
    return elements.map((item, index) => ({ ...item, ...widths[index] }));
  });
};
export const splitCssSize = (value: unknown): string | undefined =>
  typeof value === 'number' && Number.isFinite(value) && value > 0
    ? `${value}px`
    : typeof value === 'string' && value.trim()
      ? value.trim()
      : undefined;

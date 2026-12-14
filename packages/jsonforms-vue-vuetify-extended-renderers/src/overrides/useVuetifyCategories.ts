import type { Layout, UISchemaElement } from '@jsonforms/core';
import type { RendererProps } from '@jsonforms/vue';
import { useCategorySelection } from '@chobantonov/jsonforms-vue-renderer-common';
import { useVuetifyLayout } from '@jsonforms/vue-vuetify';
import { computed } from 'vue';

export function useVuetifyCategories(props: RendererProps<Layout>) {
  const selection = useCategorySelection(props);
  const input = useVuetifyLayout(selection);
  const { layout } = input;
  const { entries: categories, activeKey, select, navigationLabels, position } = selection;
  const active = computed({ get: () => activeKey.value ?? '', set: select });
  const disabledAction = computed(() => {
    if (categories.value.length < 2) return true;
    if (position.value === 0) return 'prev';
    if (position.value === categories.value.length - 1) return 'next';
    return false;
  });
  const vertical = computed(() => input.appliedOptions.value.vertical === true);
  const direction = computed(() =>
    vertical.value ? ('vertical' as const) : ('horizontal' as const),
  );
  function categoryProps(uischema: UISchemaElement) {
    const { schema, path, enabled, readonly, renderers, cells } = layout.value;
    return { schema, uischema, path, enabled, readonly, renderers, cells };
  }
  return {
    ...input,
    active,
    categories,
    vertical,
    direction,
    categoryProps,
    navigationLabels,
    position,
    disabledAction,
  };
}

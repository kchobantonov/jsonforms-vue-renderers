import type { UISchemaElement } from '@jsonforms/core';
import { useTranslator } from '@jsonforms/vue';
import { computed, ref, useId, watch, type Ref } from 'vue';
import { useCollapsedOption } from '../layout/collapseOptions';

type ArrayPanelControl = {
  path: string;
  config?: unknown;
  uischema: UISchemaElement;
};

type CollapseConfig = {
  jsonformsExtended?: {
    collapsible?: unknown;
  };
};

export function useArrayPanelState(control: Ref<ArrayPanelControl>) {
  const extended = () => (control.value.config as CollapseConfig | undefined)?.jsonformsExtended;
  const options = () => control.value.uischema.options;
  const initial = useCollapsedOption(
    () => options()?.collapsed,
    () => control.value.config,
    'array',
  );
  const collapsible = computed(
    () =>
      [options()?.collapsible, extended()?.collapsible].find(
        (value) => typeof value === 'boolean',
      ) === true,
  );
  const closed = ref(false);
  const collapsed = computed(() => collapsible.value && closed.value);
  const contentId = useId();

  watch(
    [() => control.value.path, () => initial.value === true],
    ([, value]) => {
      closed.value = value;
    },
    { immediate: true },
  );

  return {
    initial,
    collapsible,
    collapsed,
    contentId,
    toggle: () => {
      closed.value = !closed.value;
    },
    expand: () => {
      closed.value = false;
    },
  };
}

export type ArrayPanelState = ReturnType<typeof useArrayPanelState>;

export function useArrayPanelToggle(panel: () => ArrayPanelState, label: () => string | undefined) {
  const t = useTranslator();
  return computed(() => {
    const name = label() || t.value('collection.array', 'array');
    const state = panel();
    const expanded = !state.collapsed.value;
    const title = t
      .value(
        expanded ? 'tree.collapse' : 'tree.expand',
        `${expanded ? 'Collapse' : 'Expand'} {label}`,
        { label: name },
      )
      ?.replace('{label}', () => name);
    return {
      visible: state.collapsible.value,
      expanded,
      label: title,
      controls: state.contentId,
      attributes: {
        'data-array-panel-toggle': '',
        'aria-expanded': expanded,
        'aria-controls': state.contentId,
        'aria-label': title,
        title,
      },
    };
  });
}

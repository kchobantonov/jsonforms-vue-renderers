import {
  authoredLayoutChildren,
  presentationWarning,
  resolveLayoutItem,
  resolveLayoutSizing,
  watchUIDiagnostics,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { Layout } from '@jsonforms/core';
import { computed, type CSSProperties, type Ref } from 'vue';
import { splitCssSize, useLayoutSlots } from './layoutState';

export function useSplitLayout(
  layout: Readonly<Ref<{ uischema: Layout; path: string; config?: unknown; visible: boolean }>>,
) {
  const options = computed(() => layout.value.uischema.options);
  const config = computed(() => layout.value.config as Record<string, unknown> | undefined);
  const horizontal = computed(() => layout.value.uischema.type === 'HorizontalLayout');
  const direction = computed(() => (horizontal.value ? 'row' : 'column'));
  const slots = useLayoutSlots(layout);
  const resizable = computed(() => {
    const authored = options.value?.resizable;
    return typeof authored === 'boolean' ? authored : config.value?.resizable !== false;
  });
  const sizing = computed(() =>
    resolveLayoutSizing(options.value, config.value, direction.value, true),
  );
  const panes = computed(() =>
    slots.value.map((slot) => ({
      ...slot,
      ...resolveLayoutItem(slot.element, slot.index, sizing.value),
    })),
  );
  const splitterStyle = computed<CSSProperties>(() => ({
    ...sizing.value.style,
    gap: `calc(${sizing.value.style.gap} / 2)`,
    height:
      splitCssSize(options.value?.height) ??
      splitCssSize(config.value?.height) ??
      (horizontal.value ? undefined : '20rem'),
    minHeight: splitCssSize(options.value?.minHeight) ?? splitCssSize(config.value?.minHeight),
  }));
  const diagnostics = computed(() => {
    if (!layout.value.visible) return [];
    const authored = options.value?.resizable ?? config.value?.resizable;
    const warnings = [
      ...sizing.value.diagnostics,
      ...panes.value.flatMap((pane) => pane.diagnostics),
    ];
    if (authored !== undefined && typeof authored !== 'boolean') {
      warnings.push(
        presentationWarning('splitLayout.invalidResizable', 'resizable must be a boolean.'),
      );
    }
    return warnings;
  });

  const authoredWeights = computed(() =>
    authoredLayoutChildren(layout.value.uischema.elements).map(
      (element, index) => resolveLayoutItem(element, index, sizing.value).splitWeight,
    ),
  );
  const nativeWeights = computed(() => {
    // Keep the splitter implementation stable when a fixed or constrained pane is hidden.
    if (authoredWeights.value.some((weight) => weight === undefined)) return;
    const visible = panes.value;
    const weights = visible.map((pane) => pane.splitWeight);
    if (!weights.every((weight) => weight !== undefined)) return;
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    if (!Number.isFinite(total)) return;
    return new Map(visible.map(({ element }, index) => [element, (weights[index] / total) * 100]));
  });
  const nativeLayoutKey = computed(() =>
    JSON.stringify([layout.value.path, direction.value, authoredWeights.value, sizing.value.style]),
  );
  const watchDiagnostics = (active = () => true) =>
    watchUIDiagnostics(
      () => (active() ? diagnostics.value : []),
      (diagnostic) => diagnostic.message,
    );

  return {
    direction,
    horizontal,
    panes,
    resizable,
    sizing,
    splitterStyle,
    nativeWeights,
    nativeLayoutKey,
    watchDiagnostics,
  };
}

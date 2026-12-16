import {
  getAjv,
  getConfig,
  isVisible,
  type LabelElement,
  type Layout,
  type UISchemaElement,
} from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import { computed, inject, toValue, type Ref } from 'vue';
import {
  authoredLayoutChildren,
  conditionalChildIndex,
  isConditionalLayout,
} from './conditionalFields';
import { useLabelEvaluator } from '../label/labelContent';
import { nearestArrayItem } from '../collections/arrayItemPath';
import { LabelInterpolationContextKey } from '../label/labelInterpolation';
import { labelSummaryText } from '../collections/tableSummaries';

const regions = ['cover', 'header', 'footer'] as const;
type Region = (typeof regions)[number];
type Child = UISchemaElement & { slot?: string };

function regionAssignments(elements: UISchemaElement[]) {
  const authored = authoredLayoutChildren(elements);
  return new Map(
    regions.flatMap((region) => {
      const position = authored.findIndex((child: Child) => child.slot === region);
      return position < 0 ? [] : [[conditionalChildIndex(authored, position), region] as const];
    }),
  );
}

export function hasGroupRegions(layout: Layout) {
  return regionAssignments(layout.elements ?? []).size > 0;
}

function elementChildren(element: UISchemaElement) {
  return (element as Partial<Layout>).elements ?? [];
}

function hasVisibleContent(
  element: UISchemaElement,
  visible: (node: UISchemaElement) => boolean,
): boolean {
  if (!visible(element)) return false;
  if (element.type === 'HorizontalLayout' || element.type === 'VerticalLayout')
    return elementChildren(element).some((child) => hasVisibleContent(child, visible));
  return true;
}

function firstHeaderLabel(
  element: UISchemaElement,
  visible: (node: UISchemaElement) => boolean,
): LabelElement | undefined {
  if (!visible(element)) return;
  if (element.type === 'Label') return element as LabelElement;
  if (!isConditionalLayout(element)) return;
  for (const child of elementChildren(element)) {
    const label = firstHeaderLabel(child, visible);
    if (label) return label;
  }
}

export function useGroupRegions(layout: Ref<{ uischema: Layout; path: string; label?: string }>) {
  const form = useJsonForms();
  const context = inject(LabelInterpolationContextKey, undefined);

  function visible(element: UISchemaElement) {
    const state = { jsonforms: form };
    return isVisible(element, form.core?.data, layout.value.path, getAjv(state), getConfig(state));
  }

  const placement = computed(() => {
    const elements = layout.value.uischema.elements ?? [];
    const assignments = regionAssignments(elements);
    const area: Partial<Record<Region, UISchemaElement>> = {};
    const body: { element: UISchemaElement; index: number }[] = [];
    elements.forEach((element, position) => {
      const index = conditionalChildIndex(elements, position);
      const region = assignments.get(index);
      if (!region && visible(element)) body.push({ element, index });
      if (region && hasVisibleContent(element, visible)) area[region] = element;
    });
    return { ...area, body };
  });

  const label = computed(() => {
    const { header } = placement.value;
    return header ? firstHeaderLabel(header, visible) : undefined;
  });
  const { evaluator } = useLabelEvaluator(() => label.value?.options?.interpolate === true);
  const name = computed(() => {
    const { path, label: groupLabel } = layout.value;
    const title = label.value;
    if (!title) return groupLabel || 'Group';
    return (
      labelSummaryText(
        form,
        title,
        path,
        nearestArrayItem(form.core?.data, path),
        toValue(context),
        evaluator.value,
      ) ||
      groupLabel ||
      'Group'
    );
  });

  return { placement, name };
}

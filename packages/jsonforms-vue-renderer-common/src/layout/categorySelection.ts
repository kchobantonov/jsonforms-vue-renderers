import {
  and,
  isCategorization,
  mapStateToLayoutProps,
  optionIs,
  rankWith,
  type Categorization,
  type Layout,
  type UISchemaElement,
} from '@jsonforms/core';
import {
  useJsonForms,
  useJsonFormsLayout,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import { computed, ref, watch } from 'vue';
import { authoredLayoutChildren, conditionalChildIndex } from './conditionalFields';
import { useCollapsedOption } from './collapseOptions';
import { presentationWarning, watchUIDiagnostics } from '../validation/uiDiagnostics';

export const categorizationAccordionTester = rankWith(
  5,
  and(
    (ui) =>
      isCategorization(ui) &&
      !!ui.elements.length &&
      ui.elements.every(({ type }) => type === 'Category'),
    optionIs('variant', 'accordion'),
  ),
);

type CategoryAuthor = UISchemaElement & { name?: string; label?: string; i18n?: string };

function categorySignature(category: CategoryAuthor & Partial<Layout>) {
  return category.name
    ? JSON.stringify(['name', category.name])
    : JSON.stringify([
        category.type,
        category.i18n ?? category.label,
        category.elements?.map((child) => [child.type, (child as { scope?: string }).scope]),
      ]);
}

export function useCategorySelection(props: RendererProps<Layout>, accordion = false) {
  const binding = useJsonFormsLayout(props);
  const { layout } = binding;
  const form = useJsonForms();
  const translate = useTranslator();
  const entries = computed(() => {
    const { elements } = layout.value.uischema as Categorization;
    const authors = authoredLayoutChildren(elements);
    const occurrences = new Map<string, number>();
    return elements
      .map((element, position) => {
        const originalIndex = conditionalChildIndex(elements, position);
        const author = (authors[originalIndex] ?? element) as CategoryAuthor;
        const signature = categorySignature(author);
        const occurrence = occurrences.get(signature) ?? 0;
        occurrences.set(signature, occurrence + 1);
        const category = mapStateToLayoutProps(
          { jsonforms: form },
          { ...props, uischema: element },
        );
        return {
          originalIndex,
          key: `${encodeURIComponent(signature)}:${occurrence}`,
          name: author.name,
          category,
        };
      })
      .filter(({ category }) => category.visible);
  });

  const initial = computed(() => layout.value.uischema.options?.initial);
  const initialEntry = computed(() => {
    const name = initial.value;
    return typeof name === 'string' && name
      ? entries.value.find((entry) => entry.name === name)
      : undefined;
  });
  const collapseOption = accordion
    ? useCollapsedOption(
        () => layout.value.uischema.options?.collapsed,
        () => layout.value.config,
        'accordion',
      )
    : undefined;
  const collapsed = computed(() => collapseOption?.value === true);
  const selected = ref<string | null | undefined>(
    collapsed.value && !initial.value ? null : (initialEntry.value ?? entries.value[0])?.key,
  );
  const activeEntry = computed(() => entries.value.find(({ key }) => key === selected.value));
  watch(entries, (visible) => {
    if (selected.value !== null && !activeEntry.value) selected.value = visible[0]?.key;
  });
  if (accordion)
    watch(collapsed, (value) => {
      selected.value = value ? null : entries.value[0]?.key;
    });

  watchUIDiagnostics(() => {
    if (typeof initial.value === 'string' && initial.value && !initialEntry.value) {
      return [
        presentationWarning(
          'categorization.initialNotFound',
          'The initial category does not match a visible category.',
        ),
      ];
    }
    return [];
  });

  function select(key: string | null | undefined) {
    if (accordion && !key) selected.value = null;
    else if (entries.value.some((entry) => entry.key === key)) selected.value = key;
  }
  const activeKey = computed(() => activeEntry.value?.key);
  const position = computed({
    get: () => entries.value.findIndex(({ key }) => key === activeKey.value),
    set: (index: number) => {
      select(entries.value[index]?.key);
    },
  });

  const navigationLabels = computed(() => ({
    previous: translate.value('categorization.previous', 'Previous'),
    next: translate.value('categorization.next', 'Next'),
  }));
  return { ...binding, entries, activeEntry, activeKey, position, select, navigationLabels };
}

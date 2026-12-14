import type { LayoutProps } from '@jsonforms/core';
import { computed } from 'vue';
import { toNamedElements } from '../core/template';
import type { NamedUISchemaElement, TemplateLayout } from '../core/types';
import {
  projectConditionalLayout,
  presentationWarning,
  watchUIDiagnostics,
  type UIDiagnostic,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { useConditionalFields } from './useConditionalFields';

export function useTemplateElements(layout: () => LayoutProps) {
  const { active, schemaFor, boundary } = useConditionalFields(layout);
  const addressed = computed(() => {
    const diagnostics: UIDiagnostic[] = [];
    const elements = toNamedElements(
      (layout().uischema as TemplateLayout).elements,
      (code, name, index) =>
        diagnostics.push(
          presentationWarning(
            code,
            `Template child ${index} cannot use the name ${JSON.stringify(name)}.`,
          ),
        ),
    );
    return { elements, diagnostics };
  });
  const elements = computed(() =>
    addressed.value.elements.map(
      (element) =>
        projectConditionalLayout(element, boundary.value.projection) as NamedUISchemaElement,
    ),
  );
  const activeElements = computed(() => elements.value.filter(active));
  const inactiveNames = computed(
    () => new Set(elements.value.filter((element) => !active(element)).map(({ name }) => name)),
  );
  watchUIDiagnostics(() => (layout().visible ? addressed.value.diagnostics : []));
  return { elements, activeElements, inactiveNames, schemaFor };
}

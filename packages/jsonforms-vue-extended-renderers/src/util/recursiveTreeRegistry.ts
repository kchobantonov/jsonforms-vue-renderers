import {
  encode,
  schemaTypeIs,
  type ControlElement,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { requiresLiteralEditor, tupleTester } from '@chobantonov/jsonforms-vue-renderer-common';
import { defineComponent, h, type Component } from 'vue';
import RecursiveChildLink from '../components/RecursiveChildLink.vue';
import RecursiveLiteralField from '../components/RecursiveLiteralField.vue';

export function recursiveTreeRegistry(
  arrayRenderer: Component,
  childrenProperty: string,
  renderers: JsonFormsRendererRegistryEntry[] = [],
  labelProperty = 'name',
): JsonFormsRendererRegistryEntry[] {
  const scope = '#/properties/' + encode(childrenProperty);
  const labelScope = '#/properties/' + encode(labelProperty);
  const children = defineComponent({
    props: rendererProps<ControlElement>(),
    setup(props) {
      return () =>
        h(arrayRenderer, {
          ...props,
          uischema: {
            ...props.uischema,
            options: {
              ...props.uischema.options,
              restrict: true,
              collapsed: false,
              detail: { type: 'RecursiveChildLink' },
            },
          },
        });
    },
  });
  const isArray = schemaTypeIs('array');
  const childrenEntry = (scope: string): JsonFormsRendererRegistryEntry => ({
    tester: (ui, schema, context) =>
      ui.type === 'Control' &&
      (ui as ControlElement).scope === scope &&
      isArray(ui, schema, context) &&
      tupleTester(ui, schema, context) < 0
        ? 100
        : -1,
    renderer: children,
  });
  const registry = [
    { tester: (ui) => (ui.type === 'RecursiveChildLink' ? 100 : -1), renderer: RecursiveChildLink },
    childrenEntry(scope),
    ...renderers,
  ] satisfies JsonFormsRendererRegistryEntry[];
  const literalChildren = requiresLiteralEditor(childrenProperty);
  const literalLabel = requiresLiteralEditor(labelProperty);
  if (!literalChildren && !literalLabel) return registry;

  const localCollection = [childrenEntry('#'), ...registry];
  const literal = defineComponent({
    props: rendererProps<ControlElement>(),
    setup(props) {
      return () =>
        h(RecursiveLiteralField, {
          ...props,
          renderers: props.uischema.scope === scope ? localCollection : registry,
        });
    },
  });
  return [
    {
      tester: (ui) =>
        ui.type === 'Control' &&
        ((literalChildren && (ui as ControlElement).scope === scope) ||
          (literalLabel && (ui as ControlElement).scope === labelScope))
          ? 101
          : -1,
      renderer: literal,
    },
    ...registry,
  ];
}

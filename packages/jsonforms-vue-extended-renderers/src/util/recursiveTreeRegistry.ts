import {
  schemaTypeIs,
  type ControlElement,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { tupleTester } from '@chobantonov/jsonforms-vue-renderer-common';
import { defineComponent, h, type Component } from 'vue';
import RecursiveChildLink from '../components/RecursiveChildLink.vue';

export function recursiveTreeRegistry(
  arrayRenderer: Component,
  childrenProperty: string,
  renderers: JsonFormsRendererRegistryEntry[] = [],
): JsonFormsRendererRegistryEntry[] {
  const scope = '#/properties/' + childrenProperty.replace(/~/g, '~0').replace(/\//g, '~1');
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
  return [
    { tester: (ui) => (ui.type === 'RecursiveChildLink' ? 100 : -1), renderer: RecursiveChildLink },
    {
      tester: (ui, schema, context) =>
        ui.type === 'Control' &&
        (ui as ControlElement).scope === scope &&
        isArray(ui, schema, context) &&
        tupleTester(ui, schema, context) < 0
          ? 100
          : -1,
      renderer: children,
    },
    ...renderers,
  ];
}

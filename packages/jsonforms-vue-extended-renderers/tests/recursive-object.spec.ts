// @vitest-environment jsdom

import { mount } from '@vue/test-utils';
import { JsonForms, DispatchRenderer, rendererProps } from '@jsonforms/vue';
import { isObjectControl, rankWith, type ControlElement, type JsonSchema } from '@jsonforms/core';
import { expect, it } from 'vitest';
import { defineComponent, h, markRaw } from 'vue';
import { createAjv } from '../src/core/validate';
import { withRecursiveObject } from '../src/util/recursiveObject';

const schema: JsonSchema = { type: 'object', properties: { name: { type: 'string' } } };

it.each([true, false])(
  'distinguishes equivalent and specialized same-path detail layouts (%s)',
  (specialized) => {
    const rootControl: ControlElement = { type: 'Control', scope: '#' };
    const Viewer = defineComponent({
      props: rendererProps<ControlElement>(),
      setup(props) {
        return () =>
          props.uischema.options?.readout
            ? h('output', 'Resolved detail')
            : h(DispatchRenderer, {
                ...props,
                uischema: {
                  ...rootControl,
                  ...(specialized && { options: { readout: true } }),
                },
              });
      },
    });
    const form = mount(JsonForms, {
      props: {
        schema,
        data: { name: 'Root' },
        uischema: rootControl,
        ajv: createAjv(),
        renderers: markRaw([
          { tester: rankWith(2, isObjectControl), renderer: withRecursiveObject(Viewer) },
        ]),
      },
    });
    try {
      expect(form.find('output').exists()).toBe(specialized);
      expect(form.find('[data-recursive-object-placeholder]').exists()).toBe(!specialized);
      expect(form.find('button').exists()).toBe(false);
    } finally {
      form.unmount();
    }
  },
);

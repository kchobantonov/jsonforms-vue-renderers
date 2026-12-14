// @vitest-environment jsdom
import {
  createControlElement,
  isBooleanControl,
  rankWith,
  type ControlElement,
  type JsonSchema,
} from '@jsonforms/core';
import { JsonForms, rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { mount } from '@vue/test-utils';
import Ajv2020 from 'ajv/dist/2020';
import { defineComponent, h, markRaw } from 'vue';
import { expect, it } from 'vitest';
import { tupleRendererEntry } from '../src/renderers/SharedTupleRenderer.entry';

it('mounts a prefixItems tuple with a draft 2020-12 validator and maintains array-level errors', async () => {
  const schema = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    type: 'array',
    prefixItems: [
      { type: 'boolean', title: 'First' },
      { type: 'boolean', title: 'Second' },
    ],
    items: false,
    minItems: 2,
  } as unknown as JsonSchema;
  const checkbox = defineComponent({
    props: rendererProps<ControlElement>(),
    setup(props) {
      const { control, handleChange } = useJsonFormsControl(props as RendererProps<ControlElement>);
      return () =>
        h('input', {
          type: 'checkbox',
          'aria-label': control.value.label,
          checked: control.value.data === true,
          onChange: (event: Event) =>
            handleChange(control.value.path, (event.target as HTMLInputElement).checked),
        });
    },
  });
  const wrapper = mount(JsonForms, {
    props: {
      ajv: markRaw(new Ajv2020({ allErrors: true, strict: false })),
      schema,
      uischema: createControlElement('#'),
      data: [],
      renderers: [
        tupleRendererEntry,
        { tester: rankWith(1, isBooleanControl), renderer: checkbox },
      ],
    },
  });
  try {
    expect(wrapper.text()).toMatch(/fewer than 2 items/);
    await wrapper.get('input[aria-label="Second"]').setValue(true);
    const changes = wrapper.emitted('change');
    expect(changes?.at(-1)?.[0]).toMatchObject({ data: [false, true], errors: [] });
    expect(wrapper.text()).not.toMatch(/fewer than 2 items/);
  } finally {
    wrapper.unmount();
  }
});

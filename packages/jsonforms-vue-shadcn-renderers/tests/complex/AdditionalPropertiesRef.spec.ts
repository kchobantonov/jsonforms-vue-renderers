import { clearAllIds } from '@jsonforms/core';
import { JsonForms } from '@jsonforms/vue';
import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it } from 'vitest';
import { markRaw, nextTick } from 'vue';
import { shadcnCells, shadcnRenderers } from '../../src/renderers';

describe('AdditionalProperties nested $ref propertyNames', () => {
  const schema = {
    type: 'object' as const,
    $defs: {
      attrName: {
        type: 'string' as const,
        pattern: '^[A-Za-z_][A-Za-z0-9_]*$',
      },
    },
    additionalProperties: { type: 'string' as const },
    propertyNames: { $ref: '#/$defs/attrName' },
  };
  const uischema = { type: 'Control' as const, scope: '#' };

  beforeEach(() => clearAllIds());

  it('resolves the key schema against the root schema', async () => {
    const wrapper = mount(JsonForms, {
      props: {
        data: {},
        schema,
        uischema,
        renderers: markRaw(shadcnRenderers),
        cells: markRaw(shadcnCells),
      },
      attachTo: document.body,
    });

    const input = wrapper.get('.jsonforms-shadcn-additional-properties-input input');
    await input.setValue('invalid-name');
    await nextTick();

    expect(wrapper.text()).toContain('must match pattern');
    wrapper.unmount();
  });
});

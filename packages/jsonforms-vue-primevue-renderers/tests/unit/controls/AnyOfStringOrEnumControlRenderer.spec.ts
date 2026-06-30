import { describe, it, expect, beforeEach } from 'vitest';
import { clearAllIds } from '@jsonforms/core';
import AnyOfStringOrEnumControlRenderer from '../../../src/controls/AnyOfStringOrEnumControlRenderer.vue';
import { entry as anyOfStringOrEnumControlRendererEntry } from '../../../src/controls/AnyOfStringOrEnumControlRenderer.entry';
import { mountJsonForms } from '../util';

describe('AnyOfStringOrEnumControlRenderer.vue', () => {
  const renderers = [anyOfStringOrEnumControlRendererEntry];
  const enumValues = ['Engineer', 'Teacher', 'Artist'];
  const data = '';
  const schema = {
    title: 'Occupation',
    anyOf: [
      {
        type: 'string',
        enum: enumValues,
      },
      {
        type: 'string',
      },
    ],
  };
  const uischema = {
    type: 'Control',
    scope: '#',
  };

  let wrapper: ReturnType<typeof mountJsonForms>;

  beforeEach(() => {
    clearAllIds();
    wrapper = mountJsonForms(data, schema, renderers, uischema);
  });

  it('check if child AnyOfStringOrEnumControlRenderer exists', () => {
    expect(wrapper.getComponent(AnyOfStringOrEnumControlRenderer));
  });

  it('filters string enum suggestions on complete', async () => {
    const control = wrapper.getComponent(AnyOfStringOrEnumControlRenderer);
    const vm = control.vm as unknown as {
      onComplete: (event: { query: string }) => void;
      filteredItems: string[];
    };

    vm.onComplete({ query: '' });
    await wrapper.vm.$nextTick();
    expect(vm.filteredItems).toEqual(enumValues);

    vm.onComplete({ query: 'teach' });
    await wrapper.vm.$nextTick();
    expect(vm.filteredItems).toEqual(['Teacher']);
  });
});

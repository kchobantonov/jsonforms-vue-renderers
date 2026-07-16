import { clearAllIds } from '@jsonforms/core';
import { beforeEach, describe, expect, it } from 'vitest';
import AdditionalProperties from '../../../src/complex/components/AdditionalProperties.vue';
import ObjectRenderer from '../../../src/complex/ObjectRenderer.vue';
import { entry as objectRendererEntry } from '../../../src/complex/ObjectRenderer.entry';
import { entry as stringRendererEntry } from '../../../src/controls/StringControlRenderer.entry';
import { mountJsonForms } from '../util';

describe('AdditionalProperties.vue', () => {
  const renderers = [objectRendererEntry, stringRendererEntry];
  const schema = {
    type: 'object',
    additionalProperties: {
      type: 'string',
    },
  };
  const uischema = {
    type: 'Control',
    scope: '#',
  };

  beforeEach(() => clearAllIds());

  it('renames a dynamic property while preserving its value', async () => {
    const wrapper = mountJsonForms(
      { originalName: 'original value' },
      schema,
      renderers,
      uischema,
    );

    expect(wrapper.getComponent(ObjectRenderer).exists()).toBe(true);
    expect(wrapper.getComponent(AdditionalProperties).exists()).toBe(true);

    await wrapper
      .get('button[aria-label="Rename property"]')
      .trigger('click');

    const dialog = wrapper.get('.jsonforms-primevue-rename-dialog');
    const input = dialog.get('input');
    expect(input.element.value).toBe('originalName');

    await input.setValue('renamedProperty');
    const renameButton = dialog
      .findAll('button')
      .find((button) => button.text() === 'Rename');
    expect(renameButton).toBeDefined();
    await renameButton!.trigger('click');

    expect((wrapper.vm as any).event.data).toEqual({
      renamedProperty: 'original value',
    });
  });
});

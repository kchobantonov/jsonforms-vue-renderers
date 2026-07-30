import { clearAllIds, createAjv } from '@jsonforms/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { markRaw } from 'vue';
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

  it('reuses the parent form AJV for the nested key form', () => {
    const schemaWithNonUnicodePattern = {
      type: 'object' as const,
      properties: {
        secretFiles: {
          type: 'object' as const,
          additionalProperties: { type: 'string' as const },
          propertyNames: {
            pattern: '^"([^"$\\\\]|\\$(?!{)|\\\\.)*"$',
          },
        },
      },
    };
    const ajv = markRaw(createAjv({ unicodeRegExp: false }));

    expect(() =>
      mountJsonForms(
        { secretFiles: {} },
        schemaWithNonUnicodePattern,
        renderers,
        uischema,
        undefined,
        undefined,
        undefined,
        ajv,
      ),
    ).not.toThrow();
  });

  it('mounts a map whose key schema is a $ref into the root $defs', () => {
    const schemaWithReferencedPropertyNames = {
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

    expect(() =>
      mountJsonForms(
        {},
        schemaWithReferencedPropertyNames,
        renderers,
        uischema,
      ),
    ).not.toThrow();
  });

  it('renames a dynamic property while preserving its value', async () => {
    const wrapper = mountJsonForms(
      { originalName: 'original value' },
      schema,
      renderers,
      uischema,
    );

    expect(wrapper.getComponent(ObjectRenderer).exists()).toBe(true);
    expect(wrapper.getComponent(AdditionalProperties).exists()).toBe(true);

    await wrapper.get('button[aria-label="Rename property"]').trigger('click');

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

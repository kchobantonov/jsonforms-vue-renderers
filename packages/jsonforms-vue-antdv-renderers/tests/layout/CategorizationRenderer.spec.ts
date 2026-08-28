import { JsonForms } from '@jsonforms/vue';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { markRaw, nextTick } from 'vue';
import { antdvCells, antdvRenderers } from '../../src/renderers';

describe('CategorizationRenderer', () => {
  it('renders controls nested in a category layout', async () => {
    const wrapper = mount(JsonForms, {
      props: {
        data: {
          string: 'This is a string',
          boolean: true,
        },
        schema: {
          type: 'object',
          properties: {
            string: { type: 'string' },
            boolean: { type: 'boolean' },
          },
        },
        uischema: {
          type: 'Categorization',
          elements: [
            {
              type: 'Category',
              label: 'Normal controls',
              elements: [
                {
                  type: 'VerticalLayout',
                  elements: [
                    {
                      type: 'Control',
                      scope: '#/properties/string',
                    },
                    {
                      type: 'Control',
                      scope: '#/properties/boolean',
                    },
                  ],
                },
              ],
            },
          ],
        },
        renderers: markRaw(antdvRenderers),
        cells: markRaw(antdvCells),
      },
      attachTo: document.body,
    });

    await nextTick();

    expect(wrapper.text()).toContain('Normal controls');
    expect(wrapper.find('input[type="text"]').exists()).toBe(true);
    expect(wrapper.find('input[type="checkbox"]').exists()).toBe(true);
    expect(wrapper.find('.ant-tabs').find('input').exists()).toBe(false);
  });

  it('hides categories whose rules are not fulfilled and selects a visible category', async () => {
    const wrapper = mount(JsonForms, {
      props: {
        data: {
          showFirst: false,
          first: 'hidden value',
          second: 'visible value',
        },
        schema: {
          type: 'object',
          properties: {
            showFirst: { type: 'boolean' },
            first: { type: 'string' },
            second: { type: 'string' },
          },
        },
        uischema: {
          type: 'Categorization',
          elements: [
            {
              type: 'Category',
              label: 'Conditional category',
              rule: {
                effect: 'SHOW',
                condition: {
                  scope: '#/properties/showFirst',
                  schema: { const: true },
                },
              },
              elements: [
                {
                  type: 'Control',
                  scope: '#/properties/first',
                },
              ],
            },
            {
              type: 'Category',
              label: 'Visible category',
              elements: [
                {
                  type: 'Control',
                  scope: '#/properties/second',
                },
              ],
            },
          ],
        },
        renderers: markRaw(antdvRenderers),
        cells: markRaw(antdvCells),
      },
      attachTo: document.body,
    });

    await nextTick();

    expect(wrapper.text()).not.toContain('Conditional category');
    expect(wrapper.text()).toContain('Visible category');
    expect(wrapper.find('input[value="visible value"]').exists()).toBe(true);
    expect(wrapper.find('input[value="hidden value"]').exists()).toBe(false);
  });

  it('applies category visibility to the stepper variant', async () => {
    const wrapper = mount(JsonForms, {
      props: {
        data: {
          showFirst: false,
          first: 'hidden step value',
          second: 'visible step value',
        },
        schema: {
          type: 'object',
          properties: {
            showFirst: { type: 'boolean' },
            first: { type: 'string' },
            second: { type: 'string' },
          },
        },
        uischema: {
          type: 'Categorization',
          options: {
            variant: 'stepper',
            showNavButtons: true,
          },
          elements: [
            {
              type: 'Category',
              label: 'Conditional step',
              rule: {
                effect: 'SHOW',
                condition: {
                  scope: '#/properties/showFirst',
                  schema: { const: true },
                },
              },
              elements: [
                {
                  type: 'Control',
                  scope: '#/properties/first',
                },
              ],
            },
            {
              type: 'Category',
              label: 'Visible step',
              elements: [
                {
                  type: 'Control',
                  scope: '#/properties/second',
                },
              ],
            },
          ],
        },
        renderers: markRaw(antdvRenderers),
        cells: markRaw(antdvCells),
      },
      attachTo: document.body,
    });

    await nextTick();

    expect(wrapper.text()).not.toContain('Conditional step');
    expect(wrapper.text()).toContain('Visible step');
    expect(wrapper.find('input[value="visible step value"]').exists()).toBe(true);
    expect(wrapper.find('input[value="hidden step value"]').exists()).toBe(false);
  });
});

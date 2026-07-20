import { describe, it, expect, beforeEach } from 'vitest';
import { clearAllIds, type Translator } from '@jsonforms/core';
import ArrayControlRenderer from '../../../src/complex/ArrayControlRenderer.vue';
import { entry as arrayControlRendererEntry } from '../../../src/complex/ArrayControlRenderer.entry';
import { mountJsonForms } from '../util';
import { primeVueCells } from '../../../src/renderers';

describe('ArrayControlRenderer.vue', () => {
  const renderers = [arrayControlRendererEntry];

  const data: unknown[] = [];
  const schema = {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        done: { type: 'boolean' },
      },
    },
  };
  const uischema = {
    type: 'Control',
    scope: '#',
  };

  let wrapper: ReturnType<typeof mountJsonForms>;

  beforeEach(() => {
    // clear all ids to guarantee that the snapshots will always be generated with the same ids
    clearAllIds();
    wrapper = mountJsonForms(data, schema, renderers, uischema, undefined, {
      translate: ((id, defaultMessage) => {
        if (id.endsWith('addAriaLabel')) {
          return 'MyAdd';
        }
        return defaultMessage;
      }) as Translator,
    });
  });

  it('check if child ArrayControl exists', () => {
    expect(wrapper.getComponent(ArrayControlRenderer));
  });

  it('renders an add button', () => {
    expect(wrapper.find('.array-list-add').exists()).toBeTruthy();
  });

  it('respects translations', () => {
    expect(wrapper.find('[aria-label="MyAdd"]').exists()).toBeTruthy();
  });

  it('can be forced to table rank through UI schema options', () => {
    const context = { rootSchema: schema, config: {} };
    expect(
      arrayControlRendererEntry.tester(
        { ...uischema, options: { table: true } },
        schema,
        context,
      ),
    ).toBe(5);
    expect(
      arrayControlRendererEntry.tester(
        { ...uischema, options: { format: 'table' } },
        schema,
        context,
      ),
    ).toBe(5);
  });

  it('uses compact cells and exposes validation through an icon', async () => {
    wrapper.unmount();
    wrapper = mountJsonForms(
      [{ name: '', done: true }],
      {
        ...schema,
        items: {
          ...schema.items,
          properties: {
            ...schema.items.properties,
            name: { type: 'string', minLength: 2, maxLength: 5 },
          },
        },
      },
      renderers,
      { ...uischema, options: { restrict: true } },
      undefined,
      undefined,
      primeVueCells,
    );
    await wrapper.vm.$nextTick();

    expect(wrapper.findAll('.jsonforms-primevue-cell')).toHaveLength(2);
    expect(wrapper.find('tbody input').attributes('maxlength')).toBe('5');
    expect(wrapper.find('tbody label').exists()).toBe(false);
    expect(wrapper.find('tbody small[role="alert"]').exists()).toBe(false);
    expect(
      wrapper.find('button[aria-label^="Validation error:"]').exists(),
    ).toBe(true);
  });

  it('should render component and match snapshot', () => {
    expect(wrapper.html()).toMatchSnapshot();
  });
});

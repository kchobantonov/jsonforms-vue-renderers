import { describe, it, expect, beforeEach, beforeAll } from 'vitest';
import { clearAllIds, type Translator } from '@jsonforms/core';
import ListWithDetailRenderer from '../../../src/additional/ListWithDetailRenderer.vue';
import { entry as listWithDetailRendererEntry } from '../../../src/additional/ListWithDetailRenderer.entry';
import { extendedPrimeVueRenderers } from '../../../src/renderers';
import { mountJsonForms } from '../util';

describe('ListWithDetailRenderer.vue', () => {
  const renderers = [listWithDetailRendererEntry];

  const data: unknown[] = [];
  const schema = {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        done: { type: 'boolean' },
        person: { type: 'object', properties: { name: { type: 'string' } } },
      },
    },
  };
  const uischema = {
    type: 'ListWithDetail',
    scope: '#',
  };

  let wrapper: ReturnType<typeof mountJsonForms>;

  beforeAll(() => {
    globalThis.ResizeObserver ??= class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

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

  it('check if child ListWithDetail exists', () => {
    expect(wrapper.getComponent(ListWithDetailRenderer));
  });

  it('renders an add button', () => {
    expect(
      wrapper.find('.jsonforms-primevue-list-with-detail-add').exists(),
    ).toBeTruthy();
  });

  it('respects translations', () => {
    expect(wrapper.find('[aria-label="MyAdd"]').exists()).toBeTruthy();
  });

  it('should render component and match snapshot', () => {
    expect(wrapper.html()).toMatchSnapshot();
  });

  it('can select an item with allOf details without recursive updates', async () => {
    const hugeWrapper = mountJsonForms(
      [{ name: 'Ada', active: true }],
      {
        type: 'array',
        items: {
          allOf: [
            {
              type: 'object',
              properties: {
                name: { type: 'string' },
              },
            },
            {
              type: 'object',
              properties: {
                active: { type: 'boolean' },
              },
            },
          ],
        },
      },
      extendedPrimeVueRenderers,
      {
        type: 'ListWithDetail',
        scope: '#',
      },
    );

    const listWithDetail = hugeWrapper.getComponent(ListWithDetailRenderer);
    (listWithDetail.vm as unknown as { selectItem: (index: number) => void })
      .selectItem(0);
    await hugeWrapper.vm.$nextTick();

    expect(
      (listWithDetail.vm as unknown as { selectedIndex: number }).selectedIndex,
    ).toBe(0);
  });
});

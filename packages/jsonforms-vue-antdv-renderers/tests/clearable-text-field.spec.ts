import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { defineComponent, h, ref } from 'vue';
import ClearableTextField from '../src/controls/ClearableTextField.vue';

describe('ClearableTextField focus', () => {
  it.each([
    { name: 'the replacement radio', replace: true, disable: false, target: 'input' },
    {
      name: 'the next enabled radio',
      replace: false,
      disable: true,
      target: 'input:not(:disabled)',
    },
    {
      name: 'the group when no radio is enabled',
      replace: true,
      disable: true,
      target: '.jsonforms-antdv-clearable-text',
    },
  ])('focuses $name after clearing', async ({ replace, disable, target }) => {
    const view = mount(
      defineComponent(() => {
        const cleared = ref(false);
        return () =>
          h(
            ClearableTextField,
            {
              show: !cleared.value,
              restoreFocus: true,
              onClear: () => (cleared.value = true),
            },
            () => [
              h('input', {
                key: replace && cleared.value ? 'replacement' : 'initial',
                type: 'radio',
                checked: !cleared.value,
                disabled: disable && cleared.value,
              }),
              ...(replace ? [] : [h('input', { type: 'radio' })]),
            ],
          );
      }),
      {
        attachTo: document.body,
        global: {
          provide: { jsonforms: { i18n: { translate: (_: string, text: string) => text } } },
        },
      },
    );
    try {
      const clear = view.get('button[aria-label="Clear value"]');
      clear.element.focus();
      await clear.trigger('click');
      await flushPromises();
      expect(document.activeElement).toBe(view.get(target).element);
    } finally {
      view.unmount();
    }
  });
});

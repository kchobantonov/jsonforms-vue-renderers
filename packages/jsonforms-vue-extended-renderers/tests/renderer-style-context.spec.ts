// @vitest-environment jsdom

import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import { defineComponent, h } from 'vue';
import { createEmptyStyles, createRendererStyleContext } from '../src/renderers/styles';

it('merges scoped and per-control styles without sharing them between renderer families', () => {
  const defaults = { ...createEmptyStyles(), control: { input: 'default-input', root: 'root' } };
  const first = createRendererStyleContext('first', defaults);
  const second = createRendererStyleContext('second', defaults);
  const ReadStyles = defineComponent(() => {
    const element = { type: 'Control', options: { styles: { control: { label: 'local-label' } } } };
    const styled = first.useStyles(element);
    const separate = second.useStyles();
    return () => [
      h('span', { class: Object.values(styled.control) }),
      h('span', { class: Object.values(separate.control) }),
    ];
  });
  const Provider = defineComponent(() => {
    first.provideStyles({ control: { input: 'host-input' } });
    return () => h(ReadStyles);
  });
  const form = mount(Provider);
  try {
    const [styled, separate] = form.findAll('span');
    expect(styled.classes()).toEqual(['host-input', 'root', 'local-label']);
    expect(separate.classes()).toEqual(['default-input', 'root']);
  } finally {
    form.unmount();
  }
});

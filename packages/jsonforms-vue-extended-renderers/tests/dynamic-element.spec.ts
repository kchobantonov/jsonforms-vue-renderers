// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { expect, it, vi } from 'vitest';
import DynamicElement from '../src/components/DynamicElement.vue';

it('keeps allowed markup and filters attributes on reactive updates', async () => {
  const open = vi.fn();
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const view = mount(DynamicElement, {
    props: { tag: 'a' },
    attrs: { href: 'data:text/plain,preview', style: 'color: red', onClick: open },
    slots: { default: 'Preview' },
  });
  try {
    expect(view.get('a').text()).toBe('Preview');
    expect(view.get('a').attributes('href')).toBeUndefined();
    expect(view.get('a').attributes('style')).toBeUndefined();
    await view.get('a').trigger('click');
    expect(open).not.toHaveBeenCalled();

    await view.setProps({ href: '/preview' });
    expect(view.get('a').attributes('href')).toBe('/preview');
    expect(warn).toHaveBeenCalledWith('[DynamicElement] Event handler "onClick" was blocked.');
  } finally {
    view.unmount();
    warn.mockRestore();
  }
});

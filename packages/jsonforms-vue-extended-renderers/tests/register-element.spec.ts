// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { defineCustomElement, h } from 'vue';
import { expect, it, vi } from 'vitest';
import SlotElement from '../src/components/SlotElement.vue';
import { registerVueFormElement } from '../src/webcomponent/registerElement';
import { installSlotSecurity } from '../src/webcomponent/slots';

const Element = defineCustomElement({
  props: { data: Object, schemaUrl: String },
  render: () => h('div'),
});

it('rejects unknown defaults before registering a tag', () => {
  expect(() =>
    registerVueFormElement(Element, 'registration-invalid', { defaults: { invalid: true } }),
  ).toThrow('Unknown form property in defaults: invalid');
  expect(customElements.get('registration-invalid')).toBeUndefined();
});

it('renders the native slot with its fallback and updates allowed attributes', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const onClick = vi.fn();
  const wrapper = mount(SlotElement, {
    attrs: { name: 'original', title: 'Form region', tabindex: '0', onClick },
    slots: { default: () => h('span', 'Fallback') },
  });
  try {
    const slot = wrapper.get('slot');
    expect(slot.attributes()).toEqual({ name: 'original', title: 'Form region' });
    expect(slot.get('span').text()).toBe('Fallback');
    await slot.trigger('click');
    expect(onClick).not.toHaveBeenCalled();
    await wrapper.setProps({ name: 'updated' });
    expect(slot.attributes('name')).toBe('updated');
  } finally {
    wrapper.unmount();
    warn.mockRestore();
  }
});

it('filters assigned elements when a named slot changes and stops after disposal', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const host = document.createElement('div');
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<slot name="styles"></slot><slot name="form-footer"></slot>';
  host.innerHTML = `
    <style slot="styles"></style><span slot="styles"></span>
    <p slot="form-footer"></p><style slot="form-footer"></style><canvas slot="form-footer"></canvas>`;
  const dispose = installSlotSecurity(root);
  const [styles, footer] = root.querySelectorAll('slot');
  try {
    for (const slot of [styles, footer])
      slot.dispatchEvent(new Event('slotchange', { bubbles: true }));
    expect(styles.assignedElements().map(({ tagName }) => tagName)).toEqual(['STYLE']);
    expect(footer.assignedElements().map(({ tagName }) => tagName)).toEqual(['P']);
    expect(error).toHaveBeenCalledTimes(3);
    dispose();
    host.insertAdjacentHTML('beforeend', '<span slot="styles"></span>');
    styles.dispatchEvent(new Event('slotchange', { bubbles: true }));
    expect(styles.assignedElements().map(({ tagName }) => tagName)).toEqual(['STYLE', 'SPAN']);
  } finally {
    dispose();
    error.mockRestore();
  }
});

it('keeps first registration and restores defaults for properties set before connection', () => {
  const tag = 'registration-detached';
  const first = registerVueFormElement(Element, tag, { defaults: { schemaUrl: '/first' } });
  expect(registerVueFormElement(Element, tag, { defaults: { invalid: true } })).toBe(first);
  const element = document.createElement(tag) as HTMLElement & { schemaUrl?: string };
  expect(element.schemaUrl).toBe('/first');
  element.schemaUrl = '/before-connection';
  expect(element.getAttribute('schema-url')).toBe('/before-connection');
  element.schemaUrl = undefined;
  expect(element.hasAttribute('schema-url')).toBe(false);
  expect(element.schemaUrl).toBe('/first');
});

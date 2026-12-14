// @vitest-environment jsdom
import { defineCustomElement, h } from 'vue';
import { expect, it } from 'vitest';
import { registerVueFormElement } from '../src/webcomponent/registerElement';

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

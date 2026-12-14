// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { type UrlPolicy, UIDiagnosticKey } from '@chobantonov/jsonforms-vue-renderer-common';
import { useTemplateUrlPolicy } from '../src/util/templateUrls';

it('filters template URL attributes without changing delegated renderer DOM', async () => {
  const policy = ref<UrlPolicy>({ allowImageDataUrls: true });
  const report = vi.fn();
  const wrapper = mount(
    defineComponent({
      setup() {
        const root = ref<HTMLElement>();
        useTemplateUrlPolicy(root, () => policy.value);
        return () =>
          h('div', {
            ref: root,
            innerHTML: `
          <a id="link" href="/details" target="_blank" rel="opener external">Details</a>
          <img id="image" srcset="data:image/png;base64,dGVzdA== 1x, /other.png 2x">
          <img id="blocked" srcset="/valid.png 1x, ftp://example.invalid/other.png 2x">
          <source id="media" src="data:image/png;base64,dGVzdA==">
          <svg><image id="svg" href="data:image/png;base64,dGVzdA==" /></svg>
          <object data="ftp://example.invalid/embed"></object>
          <a id="ping" href="/track" ping="https://example.invalid/one ftp://example.invalid/two"></a>
          <div data-jsonforms-template-slot><a id="delegate" href="/separate">Separate</a></div>
        `,
          });
      },
    }),
    { global: { provide: { [UIDiagnosticKey as symbol]: report } } },
  );
  try {
    await nextTick();
    expect(wrapper.get('#link').attributes('rel')).toBe('external noopener noreferrer');
    expect(wrapper.get('#image').attributes('srcset')).toContain('data:image/png');
    expect(wrapper.get('#svg').attributes('href')).toContain('data:image/png');
    expect(wrapper.get('#blocked').attributes('srcset')).toBeUndefined();
    expect(wrapper.get('#media').attributes('src')).toBeUndefined();
    expect(wrapper.get('object').attributes('data')).toBeUndefined();
    expect(wrapper.get('#ping').attributes('ping')).toBeUndefined();
    expect(report).toHaveBeenCalledTimes(4);
    expect(JSON.stringify(report.mock.calls)).not.toContain('example.invalid');

    policy.value = { allowRelative: false, allowImageDataUrls: true };
    await nextTick();
    expect(wrapper.get('#link').attributes('href')).toBeUndefined();
    expect(wrapper.get('#link').text()).toBe('Details');
    expect(wrapper.get('#image').attributes('srcset')).toBeUndefined();
    expect(wrapper.get('#delegate').attributes('href')).toBe('/separate');

    const dynamic = document.createElement('a');
    dynamic.href = 'https://example.invalid/new';
    wrapper.element.append(dynamic);
    await Promise.resolve();
    expect(dynamic.getAttribute('href')).toBe('https://example.invalid/new');
    dynamic.href = 'ftp://example.invalid/blocked';
    await Promise.resolve();
    expect(dynamic.hasAttribute('href')).toBe(false);
  } finally {
    wrapper.unmount();
  }
});

it('restores allowed attributes, keeping the newest value and SVG namespace', async () => {
  const policy = ref<UrlPolicy>({ allowRelative: false });
  const report = vi.fn();
  const xlink = 'http://www.w3.org/1999/xlink';
  const wrapper = mount(
    defineComponent({
      setup() {
        const root = ref<HTMLElement>();
        useTemplateUrlPolicy(root, () => policy.value);
        return () =>
          h('div', {
            ref: root,
            innerHTML: `
          <a href="/initial">Current</a>
          <svg><image xlink:href="/initial.svg" /></svg>
          <a id="discarded" href="/discarded">Detached</a>
        `,
          });
      },
    }),
    { global: { provide: { [UIDiagnosticKey as symbol]: report } } },
  );
  try {
    await nextTick();
    const link = wrapper.get('a').element;
    const image = wrapper.get('image').element;
    const detached = wrapper.get('#discarded').element;
    expect(link.getAttribute('href')).toBeNull();
    expect(image.getAttributeNS(xlink, 'href')).toBeNull();

    link.setAttribute('href', '/updated');
    image.setAttributeNS(xlink, 'xlink:href', '/updated.svg');
    detached.remove();
    await Promise.resolve();
    expect(link.getAttribute('href')).toBeNull();
    expect(image.getAttributeNS(xlink, 'href')).toBeNull();

    policy.value = { allowRelative: true };
    await nextTick();
    expect(link.getAttribute('href')).toBe('/updated');
    expect(image.getAttributeNS(xlink, 'href')).toBe('/updated.svg');
    expect(detached.getAttribute('href')).toBeNull();
    expect(report).toHaveBeenCalledTimes(5);
  } finally {
    wrapper.unmount();
  }
});

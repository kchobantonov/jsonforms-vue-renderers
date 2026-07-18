import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { Theme } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';
import PrimeVue from 'primevue/config';
import { createApp, h } from 'vue';
import { registerJsonFormsPrimeVue } from '../src/register';

const tagName = 'jsonforms-vue-primevue-shadow-theme-test';

beforeAll(() => {
  Object.defineProperty(globalThis, 'CSS', {
    configurable: true,
    value: {
      ...(globalThis.CSS ?? {}),
      escape: (value: string) => value.replace(/["\\]/g, '\\$&'),
    },
  });

  Object.defineProperty(globalThis, 'ResizeObserver', {
    configurable: true,
    value: class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  });

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  registerJsonFormsPrimeVue(tagName);
});

afterEach(() => {
  document.body.replaceChildren();
});

const flushRender = async () => {
  await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await Promise.resolve();
};

describe('PrimeVue shadow theme', () => {
  it('applies dark semantic and component tokens inside the shadow root', async () => {
    const element = document.createElement(tagName) as HTMLElement & {
      data: unknown;
      mode: string;
      schema: unknown;
      uischema: unknown;
    };

    element.setAttribute('mode', 'dark');
    element.schema = {
      type: 'object',
      properties: {
        name: { type: 'string' },
      },
    };
    element.uischema = {
      type: 'Categorization',
      elements: [
        {
          type: 'Category',
          label: 'Normal controls',
          elements: [
            {
              type: 'Control',
              scope: '#/properties/name',
            },
          ],
        },
      ],
    };
    element.data = { name: 'Ada' };
    document.body.append(element);

    await flushRender();

    const shadowRoot = element.shadowRoot;
    const root = shadowRoot?.querySelector<HTMLElement>(
      '.jsonforms-primevue-webcomponent',
    );
    const tabList = shadowRoot?.querySelector<HTMLElement>('.p-tablist-tab-list');
    const mirroredVariables = Array.from(
      shadowRoot?.querySelectorAll<HTMLStyleElement>(
        'style[data-primevue-style-id$="-variables"]',
      ) ?? [],
    )
      .map((style) => style.textContent ?? '')
      .join('');

    expect(element.getAttribute('mode')).toBe('dark');
    expect(element.mode).toBe('dark');
    expect(root?.className).toContain('dark');
    expect(root?.className).toContain('app-dark');
    expect(tabList).not.toBeNull();
    expect(mirroredVariables).toContain('.jsonforms-primevue-webcomponent');
    expect(mirroredVariables).not.toContain(':root');
    expect(getComputedStyle(tabList!).backgroundColor).not.toBe(
      'rgb(255, 255, 255)',
    );
  });

  it('preserves the host dark selector across the custom-element lifecycle', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const app = createApp({
      render: () => h('div'),
    });
    app.use(PrimeVue, {
      theme: {
        preset: Aura,
        options: {
          darkModeSelector: '.app-dark',
        },
      },
    });
    app.mount(host);

    expect(Theme.getOptions().darkModeSelector).toBe('.app-dark');

    const element = document.createElement(tagName) as HTMLElement & {
      data: unknown;
      mode: string;
      schema: unknown;
    };
    element.mode = 'dark';
    element.schema = {
      type: 'object',
      properties: {
        name: { type: 'string' },
      },
    };
    element.data = { name: 'Ada' };
    document.body.append(element);

    await flushRender();
    expect(Theme.getOptions().darkModeSelector).toBe('.app-dark');

    element.remove();
    await flushRender();
    expect(Theme.getOptions().darkModeSelector).toBe('.app-dark');

    app.unmount();
  });
});

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { registerJsonFormsAntdv } from '../src/register';

const tagName = 'jsonforms-vue-antdv-shadow-style-test';

beforeAll(() => {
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

  registerJsonFormsAntdv(tagName);
});

afterEach(() => {
  document.body.replaceChildren();
});

const flushRender = async () => {
  await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await Promise.resolve();
};

describe('Ant Design Vue shadow styles', () => {
  it('injects generated component styles into the custom element shadow root', async () => {
    const element = document.createElement(tagName) as HTMLElement & {
      data: unknown;
      schema: unknown;
      uischema: unknown;
    };

    element.schema = {
      type: 'object',
      properties: {
        name: { type: 'string' },
      },
    };
    element.uischema = {
      type: 'Control',
      scope: '#/properties/name',
    };
    element.data = { name: 'Ada' };
    document.body.append(element);

    await flushRender();

    expect(element.shadowRoot?.querySelector('.ant-input')).not.toBeNull();
    expect(element.shadowRoot?.querySelector('style[data-css-hash]')).not.toBeNull();
    expect(document.head.querySelector('style[data-css-hash]')).toBeNull();
  });

  it('keeps popup content inside the styled shadow tree', async () => {
    const element = document.createElement(tagName) as HTMLElement & {
      data: unknown;
      schema: unknown;
      uischema: unknown;
    };

    element.schema = {
      type: 'object',
      properties: {
        choice: {
          type: 'string',
          enum: ['one', 'two'],
        },
      },
    };
    element.uischema = {
      type: 'Control',
      scope: '#/properties/choice',
    };
    element.data = {};
    document.body.append(element);

    await flushRender();

    const trigger = element.shadowRoot?.querySelector<HTMLElement>('.ant-select-selector');
    trigger?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, composed: true }));
    await flushRender();

    expect(element.shadowRoot?.querySelector('.ant-select-dropdown')).not.toBeNull();
    expect(document.body.querySelector('.ant-select-dropdown')).toBeNull();
  });

  it('uses dark AntDV controls and text for additional properties', async () => {
    const element = document.createElement(tagName) as HTMLElement & {
      data: unknown;
      mode: string;
      schema: unknown;
      uischema: unknown;
    };

    element.mode = 'dark';
    element.schema = {
      type: 'object',
      properties: {
        data: {
          type: 'string',
          title: 'Properties String',
        },
      },
      additionalProperties: {
        title: 'Additional Properties',
      },
    };
    element.uischema = {
      type: 'Control',
      scope: '#',
    };
    element.data = {
      data: 'data',
      string: 'string value',
    };
    document.body.append(element);

    await flushRender();

    const shadowRoot = element.shadowRoot;
    const title = shadowRoot?.querySelector<HTMLElement>(
      '.jsonforms-antdv-additional-properties-title',
    );

    expect(title?.style.color).toBeTruthy();
    expect(title?.style.color).not.toBe('rgb(17, 24, 39)');
    expect(
      shadowRoot?.querySelector('.jsonforms-antdv-additional-properties .ant-input'),
    ).not.toBeNull();
    expect(
      shadowRoot?.querySelector('.jsonforms-antdv-additional-properties .ant-btn-primary'),
    ).not.toBeNull();
    expect(
      shadowRoot?.querySelector('.jsonforms-antdv-additional-properties .jsonforms-antdv-input'),
    ).toBeNull();
  });
});

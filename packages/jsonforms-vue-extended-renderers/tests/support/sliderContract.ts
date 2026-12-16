import type { ControlElement, JsonFormsRendererRegistryEntry, JsonSchema7 } from '@jsonforms/core';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import { JsonForms } from '@jsonforms/vue';
import { flushPromises, mount } from '@vue/test-utils';
import { markRaw, type Plugin } from 'vue';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const vector = behavior.find(({ id }) => id === 'slider-fallback-grid-and-single-value')!;
const cases = vector.input as unknown as Record<string, JsonSchema7>;
const expected = vector.expected as { decimalNavigationFromPointTwo: number[] };

export function sliderContractTests(
  renderers: JsonFormsRendererRegistryEntry[],
  plugins: Plugin[] = [],
  scientificSteps: 'supported' | 'unsupported' = 'supported',
  clearButton = true,
) {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  const mountSlider = (schema: JsonSchema7, data: number | string | undefined, readonly = false) =>
    mount(JsonForms, {
      props: {
        schema,
        data,
        uischema: { type: 'Control', scope: '#', options: { slider: true } } as ControlElement,
        readonly,
        renderers: markRaw(renderers),
      },
      global: { plugins },
    });
  const values = (form: ReturnType<typeof mountSlider>) =>
    (form.emitted('change') ?? []).map(([event]) => (event as { data: unknown }).data);

  const activatePointer = async (thumb: ReturnType<ReturnType<typeof mountSlider>['get']>) => {
    let captured = false;
    Object.assign(thumb.element, {
      setPointerCapture: () => {
        captured = true;
      },
      hasPointerCapture: () => captured,
      releasePointerCapture: () => {
        captured = false;
      },
    });
    const pointer = { pointerId: 1, button: 0, clientX: 5, clientY: 5 };
    await thumb.trigger('pointerdown', pointer);
    await thumb.trigger('mousedown', pointer);
    await thumb.trigger('pointerup', pointer);
    document.dispatchEvent(
      new MouseEvent('mouseup', { button: 0, bubbles: true, clientX: 5, clientY: 5 }),
    );
  };

  it.each<JsonSchema7>([
    { type: 'string', minimum: 1, maximum: 9, default: '2' },
    { type: 'number', minimum: 1, maximum: 9 },
  ])('uses a regular input when the range tester rejects %j', async (schema) => {
    const form = mountSlider(schema, schema.type === 'string' ? '2' : 2);
    try {
      await flushPromises();
      expect(form.find('[role="slider"]').exists()).toBe(false);
      expect(form.get('input').element.value).toBe('2');
    } finally {
      form.unmount();
    }
  });

  it('commits only schema multiples from the native slider keyboard', async () => {
    const form = mountSlider(
      { type: 'number', minimum: 1, maximum: 9, multipleOf: 2, default: 2 },
      2,
    );
    try {
      await flushPromises();
      const thumb = form.get('[role="slider"]');
      expect(thumb.attributes('aria-valuemin')).toBe('2');
      expect(thumb.attributes('aria-valuemax')).toBe('8');
      await thumb.trigger('keydown', { key: 'ArrowRight', keyCode: 39 });
      await flushPromises();
      await thumb.trigger('keydown', { key: 'End', keyCode: 35 });
      await flushPromises();
      expect(values(form)).toEqual([2, 4, 8]);
    } finally {
      form.unmount();
    }
  });

  it('moves through exact decimal multiples with native arrow keys', async () => {
    const form = mountSlider(cases.decimalNavigation, 0.2);
    try {
      await flushPromises();
      const thumb = form.get('[role="slider"]');
      for (let index = 0; index < 2; index++) {
        await thumb.trigger('keydown', { key: 'ArrowRight', keyCode: 39 });
        await thumb.trigger('keyup', { key: 'ArrowRight', keyCode: 39 });
        await flushPromises();
      }
      expect(values(form)).toEqual([0.2, ...expected.decimalNavigationFromPointTwo]);
    } finally {
      form.unmount();
    }
  });

  it.each([
    { data: undefined, action: 'keyboard' },
    { data: 0.15, action: 'pointer' },
  ])(
    'confirms the displayed position from $data through $action without moving the thumb',
    async ({ data, action }) => {
      const form = mountSlider(cases.decimalNavigation, data);
      try {
        await flushPromises();
        expect(values(form)).toEqual([data]);
        const thumb = form.get('[role="slider"]');
        if (action === 'keyboard') {
          await thumb.trigger('keydown', { key: 'Home', keyCode: 36 });
          await thumb.trigger('keyup', { key: 'Home', keyCode: 36 });
        } else {
          await activatePointer(thumb);
        }
        await flushPromises();
        expect(values(form)).toEqual([data, 0.2]);
      } finally {
        form.unmount();
      }
    },
  );

  it('handles a scientific-notation grid without rounding its positions to zero', async () => {
    const form = mountSlider(cases.scientificNotation, 2e-7);
    try {
      await flushPromises();
      const thumb = form.get('[role="slider"]');
      await thumb.trigger('keydown', { key: 'ArrowRight', keyCode: 39 });
      await thumb.trigger('keyup', { key: 'ArrowRight', keyCode: 39 });
      await flushPromises();
      if (scientificSteps === 'supported') {
        expect(values(form)).toEqual([2e-7, 4e-7]);
      } else {
        expect(form.text()).toContain('This range cannot be represented accurately by the slider');
        expect(values(form)).toEqual([2e-7]);
      }
    } finally {
      form.unmount();
    }
  });

  it('keeps a fractional interval narrower than the default step editable', async () => {
    const form = mountSlider(cases.minimumRelative, 0.1);
    try {
      await flushPromises();
      const thumb = form.get('[role="slider"]');
      await thumb.trigger('keydown', { key: 'End', keyCode: 35 });
      await flushPromises();
      await thumb.trigger('keydown', { key: 'Home', keyCode: 36 });
      await flushPromises();
      expect(values(form)).toEqual([0.1, 0.9, 0.1]);
    } finally {
      form.unmount();
    }
  });

  it('moves along unit steps from a fractional minimum and preserves an off-step number until an edit', async () => {
    const schema = { ...cases.minimumRelative, maximum: 4.3 };
    const form = mountSlider(schema, 0.5);
    try {
      await flushPromises();
      const thumb = form.get('[role="slider"]');
      expect(thumb.attributes('aria-valuemin')).toBe('0.1');
      expect(thumb.attributes('aria-valuemax')).toBe('4.1');
      expect(thumb.attributes('aria-valuetext')).toBe('0.5');
      expect(values(form)).toEqual([0.5]);
      await thumb.trigger('keydown', { key: 'ArrowRight', keyCode: 39 });
      await flushPromises();
      expect(values(form)).toEqual([0.5, 1.1]);
      await thumb.trigger('keydown', { key: 'End', keyCode: 35 });
      await flushPromises();
      expect(values(form)).toEqual([0.5, 1.1, 4.1]);
    } finally {
      form.unmount();
    }
  });

  it('names the slider and announces the provisional state after clearing or host reset', async () => {
    const form = mountSlider({ ...cases.decimalNavigation, title: 'Quantity' }, '0.2');
    try {
      await flushPromises();
      const thumb = form.get('[role="slider"]');
      expect(thumb.attributes('aria-label')).toBe('Quantity');
      expect(thumb.attributes('aria-valuetext')).toContain('"0.2"');
      expect(values(form)).toEqual(['0.2']);
      const clear = form.find('button');
      expect(clear.exists()).toBe(clearButton);
      if (clearButton) await clear.trigger('click');
      else await form.setProps({ data: undefined });
      await flushPromises();
      expect(thumb.attributes('aria-valuetext')).toBe('Not set');
      expect(form.text()).toContain('Not set');
      expect(values(form)).toEqual(['0.2', undefined]);
    } finally {
      form.unmount();
    }
  });

  it('reports an unsupported subnormal grid without rounding incoming data', async () => {
    const form = mountSlider(cases.subnormalPrecision, 4.4e-323);
    try {
      await flushPromises();
      const thumb = form.get('[role="slider"]');
      expect(form.text()).toContain('This range cannot be represented accurately by the slider');
      expect(thumb.attributes('aria-disabled')).toBe('true');
      await thumb.trigger('keydown', { key: 'Home', keyCode: 36 });
      await activatePointer(thumb);
      await flushPromises();
      expect(values(form)).toEqual([4.4e-323]);
    } finally {
      form.unmount();
    }
  });

  it('keeps a short open interval editable without committing excluded endpoints', async () => {
    const form = mountSlider(cases.openInterval, 0.5);
    try {
      await flushPromises();
      const thumb = form.get('[role="slider"]');
      await thumb.trigger('keydown', { key: 'ArrowRight', keyCode: 39 });
      await flushPromises();
      expect(values(form).at(-1)).toBeGreaterThan(0.5);
      expect(values(form).at(-1)).toBeLessThan(0.9);
    } finally {
      form.unmount();
    }
  });

  it.each([undefined, 1])(
    'commits the sole valid value from %s with one keypress',
    async (data) => {
      const form = mountSlider(cases.singlePosition, data);
      try {
        await flushPromises();
        expect(values(form)).toEqual([data]);
        const thumb = form.get('[role="slider"]');
        expect(thumb.attributes('aria-valuenow')).toBe('2');
        await thumb.trigger('keydown', { key: 'End', keyCode: 35 });
        await flushPromises();
        expect(values(form)).toEqual([data, 2]);
      } finally {
        form.unmount();
      }
    },
  );

  it('commits the singleton through native pointer completion', async () => {
    const form = mountSlider(cases.singlePosition, 1);
    try {
      await flushPromises();
      const thumb = form.get('[role="slider"]');
      await activatePointer(thumb);
      await flushPromises();
      expect(values(form)).toEqual([1, 2]);
    } finally {
      form.unmount();
    }
  });

  it('keeps a readonly singleton from writing through the keyboard handler', async () => {
    const form = mountSlider(cases.singlePosition, 1, true);
    try {
      await flushPromises();
      await form.get('[role="slider"]').trigger('keydown', { key: 'End', keyCode: 35 });
      await flushPromises();
      expect(values(form)).toEqual([1]);
    } finally {
      form.unmount();
    }
  });

  it('keeps the slider mounted with a precision diagnostic and preserves incoming data', async () => {
    const value = 567355943585.8864;
    const form = mountSlider(cases.precision, value);
    try {
      await flushPromises();
      expect(form.text()).toContain('This range cannot be represented accurately by the slider');
      const thumb = form.get('[role="slider"]');
      await thumb.trigger('keydown', { key: 'End', keyCode: 35 });
      await flushPromises();
      expect(values(form)).toEqual([value]);
    } finally {
      form.unmount();
    }
  });
}

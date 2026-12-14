import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json';
import type {
  ControlElement,
  JsonFormsCellRendererRegistryEntry,
  JsonFormsRendererRegistryEntry,
  JsonSchema7,
} from '@jsonforms/core';
import { JsonForms } from '@jsonforms/vue';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { markRaw, type InjectionKey, type Plugin } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const nativeText = behavior.find(({ id }) => id === 'native-input-original-text')!;
const integerCases = nativeText.input
  .cases!.filter(
    (entry): entry is string => typeof entry === 'string' && entry.startsWith('integer '),
  )
  .map((entry) => entry.slice('integer '.length));

export function numericDispatcherTests(
  renderers: JsonFormsRendererRegistryEntry[],
  dynamicPropertyKey: InjectionKey<boolean>,
  plugins: Plugin[] = [],
) {
  describe('numeric controls through JSON Forms dispatch', () => {
    const scope = '#/properties/quantity';
    const uischema: ControlElement = { type: 'Control', scope };
    const disposals: (() => void)[] = [];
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
    afterEach(() => {
      disposals.splice(0).forEach((dispose) => dispose());
      vi.unstubAllGlobals();
    });

    async function setup(
      field: JsonSchema7,
      quantity: number,
      options?: Record<string, unknown>,
      { required = false, dynamic = false } = {},
    ) {
      const view = mount(JsonForms, {
        props: {
          schema: {
            type: 'object',
            properties: { quantity: field },
            required: required ? ['quantity'] : undefined,
          },
          data: { quantity },
          config: { restrict: true },
          uischema: { ...uischema, options },
          renderers: markRaw(renderers),
        },
        global: { plugins, provide: { [dynamicPropertyKey]: dynamic } },
        attachTo: document.body,
      });
      disposals.push(() => view.unmount());
      await flushPromises();
      const input = view.get('input');
      const latest = () =>
        (view.emitted('change')?.at(-1)?.[0] as { data: unknown } | undefined)?.data;
      const edit = async (value: string) => {
        await input.setValue(value);
        await flushPromises();
      };
      const clearButton = () =>
        view.get('button[aria-label^="Clear"],[role="button"][aria-label^="Clear"]');
      return { view, latest, edit, input, clearButton };
    }

    it('holds a fractional or incomplete integer draft and accepts an exact correction', async () => {
      const { view, latest, edit, input } = await setup({ type: 'integer' }, 0);
      const [fraction, , exponent] = integerCases;
      await edit(fraction!);
      await input.trigger('blur');
      expect(input.element.value === fraction).toBe(nativeText.expected.fractionNeverTruncated);
      expect(view.text()).toContain('Enter a whole number.');
      expect(latest()).toEqual({ quantity: 0 });
      await edit('-');
      expect(view.text()).toContain('Enter a complete number.');
      expect(latest()).toEqual({ quantity: 0 });
      await edit(exponent!);
      expect(view.text()).not.toContain('Enter a complete number.');
      expect((latest() as { quantity: number }).quantity === Number(exponent)).toBe(
        nativeText.expected.exponentNeverParsedAsPrefix,
      );
    });

    it('rejects unsafe integers and lets external replacement reset local feedback', async () => {
      const { view, latest, edit, input } = await setup({ type: 'integer' }, 10);
      const [, unsafe] = integerCases;
      await edit(unsafe!);
      expect(input.element.value === unsafe).toBe(
        nativeText.expected.unsafeDigitsNeverRoundedIntoCommit,
      );
      expect(view.text()).toContain('without losing precision');
      expect(latest()).toEqual({ quantity: 10 });
      await view.setProps({ data: { quantity: 12 } });
      await flushPromises();
      expect(input.element.value).toBe('12');
      expect(view.text()).not.toContain('without losing precision');
    });

    it('discards the local draft when a numeric renderer is reused for another scope', async () => {
      const field = { type: 'integer' } as const;
      const { view, latest } = await setup(field, 7);
      await view.setProps({
        schema: { type: 'object', properties: { quantity: field, nextQuantity: field } },
        data: { quantity: 7, nextQuantity: 7 },
      });
      await flushPromises();
      await view.get('input').setValue('1.9');
      expect(view.text()).toContain('Enter a whole number.');
      await view.setProps({ uischema: { type: 'Control', scope: '#/properties/nextQuantity' } });
      await flushPromises();
      expect(view.get('input').element.value).toBe('7');
      expect(view.text()).not.toContain('Enter a whole number.');
      await view.get('input').setValue('8');
      await flushPromises();
      expect(latest()).toEqual({ quantity: 7, nextQuantity: 8 });
    });

    it('uses spec validation translation keys for local draft feedback', async () => {
      const { view, latest, edit } = await setup({ type: 'integer', maximum: 3 }, 0);
      await view.setProps({
        i18n: {
          locale: 'bg',
          translate: (key, fallback, context) =>
            key === 'error.maximum' ? `Въведете стойност до ${context?.limit}.` : (fallback ?? ''),
        },
      });
      await edit('4');
      expect(view.text()).toContain('Въведете стойност до 3.');
      expect(latest()).toEqual({ quantity: 0 });
    });

    it('preserves the data until a typed entry moves toward the bound or becomes valid', async () => {
      const { view, latest, edit, input } = await setup(
        { type: 'number', exclusiveMinimum: 1 },
        -3,
      );
      expect(input.element.value).toBe('-3');
      await edit('-4');
      expect(latest()).toEqual({ quantity: -3 });
      expect(view.text()).toContain('greater than 1');
      await edit('0');
      expect(latest()).toEqual({ quantity: 0 });
      await edit('1.25');
      expect(latest()).toEqual({ quantity: 1.25 });
      await edit('1');
      expect(view.text()).toContain('greater than 1');
      expect(latest()).toEqual({ quantity: 1.25 });
    });

    it('continues to validate out-of-bounds data with restrict disabled', async () => {
      const { view, latest, edit } = await setup({ type: 'number', maximum: 2 }, 1, {
        restrict: false,
      });
      await edit('2.1');
      expect(latest()).toEqual({ quantity: 2.1 });
      expect(view.text()).toContain('must be <= 2');
    });

    it('steps by the schema increment without decimal artifacts', async () => {
      const { latest, input } = await setup({ type: 'number', multipleOf: 0.2 }, 0.2);
      const arrowUp = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true });
      Object.defineProperty(arrowUp, 'which', { value: 38 });
      input.element.dispatchEvent(arrowUp);
      await flushPromises();
      expect(latest()).toEqual({ quantity: 0.4 });
    });

    it('clears zero and leaves focus on the editor', async () => {
      const { view, latest, input, clearButton } = await setup({ type: 'integer' }, 0);
      const clear = clearButton();
      (clear.element as HTMLElement).focus();
      await clear.trigger('click');
      await flushPromises();
      expect(latest()).toEqual({});
      expect(input.element.value).toBe('');
      expect(document.activeElement).toBe(input.element);
      expect(view.find('[aria-label^="Clear"]').exists()).toBe(false);
    });

    it('reports required validation after an explicit clear', async () => {
      const { view, latest, clearButton } = await setup(
        { type: 'integer' },
        4,
        {},
        { required: true },
      );
      await clearButton().trigger('click');
      await flushPromises();
      expect(latest()).toEqual({});
      expect(view.text()).toMatch(/required/i);
    });

    it('keeps the key and a numeric empty value in a dynamic property editor', async () => {
      const { latest, input, clearButton } = await setup(
        { type: 'number' },
        4,
        {},
        { dynamic: true },
      );
      await clearButton().trigger('click');
      await flushPromises();
      expect(latest()).toEqual({ quantity: 0 });
      expect(input.element.value).toBe('0');
    });

    it('hides clear for read-only controls and when clearable is off', async () => {
      const { view, latest, edit } = await setup({ type: 'number' }, 3, { clearable: false });
      expect(view.find('[aria-label^="Clear"]').exists()).toBe(false);
      await view.setProps({ readonly: true, uischema });
      await flushPromises();
      expect(view.find('[aria-label^="Clear"]').exists()).toBe(false);
      await edit('2');
      expect(latest()).toEqual({ quantity: 3 });
    });
  });
}

export function numericTableTests(
  renderers: JsonFormsRendererRegistryEntry[],
  cells: JsonFormsCellRendererRegistryEntry[],
  plugins: Plugin[] = [],
) {
  it('edits numeric cells in the correct row and keeps invalid integer input out of form data', async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    const view = mount(JsonForms, {
      props: {
        schema: {
          type: 'array',
          items: {
            type: 'object',
            properties: { units: { type: 'integer' }, price: { type: 'number', multipleOf: 0.1 } },
          },
        },
        data: [
          { units: 3, price: 0.2 },
          { units: 7, price: 0.5 },
        ],
        config: { restrict: true },
        uischema: { type: 'Control', scope: '#', options: { table: true } },
        renderers: markRaw(renderers),
        cells: markRaw(cells),
      },
      global: { plugins },
      attachTo: document.body,
    });
    try {
      await flushPromises();
      const rows = view.findAll('tbody tr').filter((row) => row.find('input').exists());
      expect(rows).toHaveLength(2);
      const firstInteger = rows[0].findAll('input').find((input) => input.element.value === '3')!;
      const secondPrice = rows[1].findAll('input').find((input) => input.element.value === '0.5')!;
      const latest = () =>
        (view.emitted('change')?.at(-1)?.[0] as { data: unknown } | undefined)?.data;
      await firstInteger.setValue('1.9');
      await firstInteger.trigger('blur');
      await flushPromises();
      expect(firstInteger.element.value).toBe('1.9');
      expect(
        rows[0].text().includes('Enter a whole number.') ||
          rows[0].find('[aria-label*="Enter a whole number."]').exists(),
      ).toBe(true);
      expect(latest()).toEqual([
        { units: 3, price: 0.2 },
        { units: 7, price: 0.5 },
      ]);
      await secondPrice.setValue('0.6');
      await flushPromises();
      expect(latest()).toEqual([
        { units: 3, price: 0.2 },
        { units: 7, price: 0.6 },
      ]);
      expect(firstInteger.element.value).toBe('1.9');
      await firstInteger.setValue('4');
      await flushPromises();
      expect(latest()).toEqual([
        { units: 4, price: 0.2 },
        { units: 7, price: 0.6 },
      ]);
    } finally {
      view.unmount();
      vi.unstubAllGlobals();
    }
  });
}

export function mixedNumericIntentTests(
  renderers: JsonFormsRendererRegistryEntry[],
  plugins: Plugin[] = [],
  selectType = async (view: VueWrapper, type: string) => {
    const selector = view.get('select');
    const option = selector.findAll('option').find((option) => option.text() === type);
    expect(option).toBeDefined();
    await selector.setValue(option!.element.value);
  },
) {
  const vector = behavior.find(({ id }) => id === 'port-numeric-intent') as {
    input: { schema: JsonSchema7; data: number };
    expected: {
      data: number;
      selectedEditor: string;
      localWholeNumberError: boolean;
      documentValid: boolean;
    };
  };

  it.each([false, true])('runs port-numeric-intent (nested: %s)', async (nested) => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    const { input, expected } = vector;
    const wrap = (value: number) => (nested ? { quantity: value } : value);
    const view = mount(JsonForms, {
      props: {
        schema: nested ? { type: 'object', properties: { quantity: input.schema } } : input.schema,
        data: wrap(input.data),
        uischema: { type: 'Control', scope: nested ? '#/properties/quantity' : '#' },
        renderers: markRaw(renderers),
      },
      global: { plugins },
      attachTo: document.body,
    });
    try {
      const form = () =>
        view.emitted('change')?.at(-1)?.[0] as { data: unknown; errors: unknown[] };
      await flushPromises();
      await selectType(view, 'number');
      await flushPromises();
      expect(form().data).toEqual(wrap(input.data));
      const editor = view.get('input[aria-invalid]');
      await editor.setValue(String(expected.data));
      await flushPromises();
      expect(form().data).toEqual(wrap(expected.data));
      await selectType(view, expected.selectedEditor);
      await flushPromises();
      expect(view.get<HTMLInputElement>('input[aria-invalid]').element.value).toBe(
        String(expected.data),
      );
      expect(view.text().includes('Enter a whole number.')).toBe(expected.localWholeNumberError);
      expect(form().data).toEqual(wrap(expected.data));
      expect(form().errors.length === 0).toBe(expected.documentValid);
    } finally {
      view.unmount();
      vi.unstubAllGlobals();
    }
  });
}

export function pendingTableDeletionTest(
  renderers: JsonFormsRendererRegistryEntry[],
  cells: JsonFormsCellRendererRegistryEntry[],
  plugins: Plugin[] = [],
) {
  it('runs pending-delete without applying the removed row draft to the next row', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    const vector = behavior.find(({ id }) => id === 'pending-delete')!;
    const data = vector.input.data as string[];
    const expected = vector.expected.data as string[];
    const view = mount(JsonForms, {
      props: {
        data,
        schema: { type: 'array', items: { type: 'string' } },
        uischema: { type: 'Control', scope: '#', options: { table: true } },
        renderers: markRaw(renderers),
        cells: markRaw(cells),
      },
      global: { plugins },
      attachTo: document.body,
    });
    try {
      await flushPromises();
      const first = view.findAll<HTMLInputElement>('tbody input')[0];
      expect(first.element.value).toBe(data[0]);
      await first.setValue('Jane');
      expect(view.emitted('change')?.at(-1)?.[0]).toMatchObject({ data });
      // A host can remove the row without moving focus or triggering blur.
      await view.setProps({ data: expected });
      vi.advanceTimersByTime(300);
      await flushPromises();
      expect(view.emitted('change')?.at(-1)?.[0]).toMatchObject({ data: expected });
      expect(view.get<HTMLInputElement>('tbody input').element.value).toBe(expected[0]);
    } finally {
      view.unmount();
      vi.unstubAllGlobals();
      vi.useRealTimers();
    }
  });
}

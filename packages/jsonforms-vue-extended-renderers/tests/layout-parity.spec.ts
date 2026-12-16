// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { JsonForms } from '@jsonforms/vue';
import { markRaw } from 'vue';
import { RuleEffect, rankWith, uiTypeIs } from '@jsonforms/core';
import { resolveLayoutItem, resolveLayoutSizing } from '@chobantonov/jsonforms-vue-renderer-common';
import { horizontalLayoutWidths, groupHasData, hasGroupValue } from '../src/util/layoutState';
import { presentationRenderers } from '../src/renderers/presentation';
import Horizontal from '../src/renderers/HorizontalColumnsRenderer.vue';
import Split from '../src/renderers/SharedSplitLayoutRenderer.vue';
const renderers = markRaw([
  ...presentationRenderers,
  { tester: rankWith(2, uiTypeIs('HorizontalLayout')), renderer: Horizontal },
]);
const render = (uischema: any, data = {}, config = {}) =>
  mount(JsonForms, { props: { schema: {}, data, config, uischema, renderers } });
describe('Svelte layout parity', () => {
  it.each([
    [[4], [4], [0]],
    [
      [4, 'auto'],
      [4, 12],
      [0, 0],
    ],
    [
      [4, null, undefined],
      [4, 6, 6],
      [0, 0, 0],
    ],
    [
      [4, 4],
      [4, 4],
      [0, 0],
    ],
    [
      [12, 8, 'auto'],
      [12, 8, 8],
      [0, 1, 1],
    ],
    [Array(10).fill(null), Array(10).fill(1.6), Array(10).fill(0)],
  ])('allocates %j', (values, columns, rows) => {
    const result = horizontalLayoutWidths(values);
    expect(result.map((item) => item.columns)).toEqual(columns);
    expect(result.map((item) => item.row)).toEqual(rows);
  });
  it.each([1, 17, 2.5, '4', false, {}, NaN, Infinity])(
    'diagnoses %s without changing it',
    (value) => {
      const values = Object.freeze([4, value]);
      expect(horizontalLayoutWidths(values)[1]).toMatchObject({
        columns: 12,
        diagnostic: 'Columns must be Auto or an integer from 2 through 16.',
      });
      expect(values[1]).toBe(value);
    },
  );
  it('counts only meaningful bound data at nested escaped paths', () => {
    for (const value of [false, 0, 'text', [false], { count: 0 }])
      expect(hasGroupValue(value)).toBe(true);
    for (const value of [undefined, null, '', '  ', [], {}, { empty: [] }])
      expect(hasGroupValue(value)).toBe(false);
    const group: any = {
      type: 'Group',
      elements: [{ type: 'Control', scope: '#/properties/a~1b' }],
    };
    expect(groupHasData(group, { unrelated: 'yes' })).toBe(false);
    expect(groupHasData(group, { rows: [{ 'a/b': false }] }, 'rows.0')).toBe(true);
  });
  it('reads ListWithDetail scopes and ignores inherited values in a section', () => {
    const section = (type: string, scope: string) => ({
      type: 'Group',
      elements: [{ type, scope }],
    });
    const list = section('ListWithDetail', '#/properties/contacts');
    expect(groupHasData(list, { rows: [{ contacts: [{ active: false }] }] }, 'rows.0')).toBe(true);
    expect(groupHasData(list, { rows: [{ contacts: [{ name: ' ' }] }] }, 'rows.0')).toBe(false);
    expect(
      groupHasData(
        list,
        { contacts: [{ active: false }] },
        '',
        (element) => element.type !== 'ListWithDetail',
      ),
    ).toBe(false);

    const reserved = section('Control', '#/properties/constructor');
    expect(groupHasData(reserved, {})).toBe(false);
    expect(groupHasData(reserved, { constructor: 0 })).toBe(true);
  });
  it.each([
    [undefined, '32px'],
    [64, '64px'],
    [-2, '0px'],
    ['64', '32px'],
    [Infinity, '32px'],
  ])('renders spacer height %s', (height, expected) => {
    const view = render({ type: 'Spacer', options: { height } });
    expect(
      (view.get('[aria-hidden=true]').element as HTMLElement).style.getPropertyValue(
        '--jsonforms-spacer-size',
      ),
    ).toBe(expected);
    view.unmount();
  });
  it('inherits image defaults, overrides alt, and omits missing sources', () => {
    const view = render(
      { type: 'ImageView', options: { alt: 'Override' } },
      {},
      { src: '/image.png', alt: 'Default' },
    );
    expect(view.get('img').attributes()).toMatchObject({ src: '/image.png', alt: 'Override' });
    view.unmount();
    const empty = render({ type: 'ImageView', options: { src: 4 } });
    expect(empty.find('img').exists()).toBe(false);
    empty.unmount();
  });
  it('keeps a vertical separator intrinsic while honoring an authored width', () => {
    const layout = resolveLayoutSizing(undefined, undefined, 'row');
    const separator = { type: 'Separator', options: { vertical: true } };
    expect(resolveLayoutItem(separator, 0, layout).style.flex).toBe('0 1 1px');
    expect(resolveLayoutItem({ type: 'Separator' }, 1, layout).style.flex).toBe('1 1 0px');
    const wide = { ...separator, options: { vertical: true, layout: { width: 8 } } };
    expect(resolveLayoutItem(wide, 2, layout).style.flex).toBe('0 1 8px');

    const view = render(separator);
    expect(view.get('hr').attributes('aria-orientation')).toBe('vertical');
    view.unmount();
  });
  it('ignores negative CSS lengths before applying gap and Spacer fallbacks', () => {
    const layout = resolveLayoutSizing(
      { gap: '-2rem' },
      { jsonformsExtended: { layoutDefaults: { gap: 8 } } },
      'row',
    );
    expect(layout.style.gap).toBe('8px');
    expect(layout.diagnostics).toHaveLength(1);
    const spacer = { type: 'Spacer', size: '-12px' };
    expect(resolveLayoutItem(spacer, 0, layout).style.flex).toBe('0 1 32px');
    expect(resolveLayoutItem({ ...spacer, size: 0 }, 1, layout).style.flex).toBe('0 1 0px');
  });
  it('reallocates hidden children before forming rows', async () => {
    const view = render(
      {
        type: 'HorizontalLayout',
        elements: [
          {
            type: 'Spacer',
            options: { columns: 12 },
            rule: {
              effect: RuleEffect.SHOW,
              condition: { scope: '#/properties/show', schema: { const: true } },
            },
          },
          { type: 'Separator', options: { columns: 8 } },
          { type: 'Spacer' },
        ],
      },
      { show: true },
    );
    expect(view.findAll('[data-columns-row]')).toHaveLength(2);
    await view.setProps({ data: { show: false } });
    await flushPromises();
    expect(view.findAll('[data-columns]').map((el) => el.attributes('data-columns'))).toEqual([
      '8',
      '8',
    ]);
    view.unmount();
  });
  it.each(['HorizontalLayout', 'VerticalLayout'])(
    'resizes %s by keyboard with fixed total allocation',
    async (type) => {
      const notifyResize = vi.fn<() => void>();
      vi.stubGlobal('CSS', { supports: () => false });
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(measure: () => void) {
            notifyResize.mockImplementation(measure);
          }
          observe() {}
          disconnect() {}
        },
      );
      const ui = {
        type,
        options: { height: '26rem' },
        elements: Array.from({ length: 2 }, () => ({
          type: 'Spacer',
          options: { layout: { weight: 1 } },
        })),
      };
      const original = JSON.stringify(ui);
      const view = mount(JsonForms, {
        props: {
          schema: {},
          data: {},
          uischema: ui,
          renderers: markRaw([
            ...presentationRenderers,
            { tester: rankWith(10, uiTypeIs(type)), renderer: Split },
          ]),
        },
      });
      try {
        const horizontal = type === 'HorizontalLayout';
        for (const { element } of view.findAll<HTMLElement>('[data-split-pane]')) {
          vi.spyOn(element, 'getBoundingClientRect').mockImplementation(() => {
            const size =
              element.style.flexGrow === '0' ? Number.parseFloat(element.style.flexBasis) : 50;
            return new DOMRect(0, 0, horizontal ? size : 100, horizontal ? 100 : size);
          });
        }
        const handle = view.get('[role=separator]');
        await handle.trigger('keydown', { key: horizontal ? 'ArrowRight' : 'ArrowDown' });
        notifyResize();
        await flushPromises();
        expect(handle.attributes('aria-valuenow')).toBe('52');
        expect(JSON.stringify(ui)).toBe(original);
        if (!horizontal) expect((view.element as HTMLElement).style.height).toBe('26rem');
      } finally {
        view.unmount();
        vi.unstubAllGlobals();
      }
    },
  );
});

describe('portable sizing hints', () => {
  it('reports competing modes and preserves fixed, span, weight precedence', () => {
    const layout = resolveLayoutSizing({ gridColumns: 4, gap: 0 }, undefined, 'row');
    const child = (hints: Record<string, unknown>) =>
      resolveLayoutItem({ type: 'Control', options: { layout: hints } }, 0, layout);
    const fixed = child({ width: 100, span: 2, weight: 3 });
    const span = child({ span: 2, weight: 3 });
    const invalid = child({ width: -1, weight: 3 });

    expect(fixed.style.flex).toBe('0 1 100px');
    expect(fixed.diagnostics.map(({ message }) => message)).toContain(
      'Layout child 1: Multiple sizing modes (fixed, span, weight); using fixed.',
    );
    expect(span.style.flex).toBe('0 1 calc(50% - 0.5 * 0px)');
    expect(span.diagnostics.map(({ message }) => message)).toContain(
      'Layout child 1: Multiple sizing modes (span, weight); using span.',
    );
    expect(invalid.style.flex).toBe('3 1 0px');
    expect(invalid.diagnostics).toHaveLength(1);
    expect(invalid.diagnostics[0].message).toMatch(/width must be a non-negative dimension/);
  });

  it('treats resizable as a splitter-only boolean hint', () => {
    const options = { resizable: false };
    expect(
      resolveLayoutSizing(options, undefined, 'row').diagnostics.map(({ message }) => message),
    ).toEqual(['options.resizable has no effect outside a split layout.']);
    expect(resolveLayoutSizing(options, undefined, 'row', true).diagnostics).toEqual([]);
    expect(
      resolveLayoutSizing({ resizable: 'false' }, undefined, 'row', true).diagnostics.map(
        ({ message }) => message,
      ),
    ).toEqual(['options.resizable must be a boolean and was ignored.']);
  });

  it('uses Auto for a splitter Spacer with span and keeps explicit fixed sizing', () => {
    const layout = resolveLayoutSizing(undefined, undefined, 'row', true);
    const spacer = (hints: Record<string, unknown>) =>
      resolveLayoutItem({ type: 'Spacer', options: { layout: hints } }, 0, layout);
    const auto = spacer({ span: 2, weight: 3 });
    expect(auto.style.flex).toBe('1 1 0px');
    expect(auto.diagnostics.map(({ code }) => code)).toEqual(['splitLayout.spanUnsupported']);
    expect(spacer({ span: 2, width: 100 }).style.flex).toBe('0 1 100px');
    expect(spacer({}).style.flex).toBe('0 1 32px');
  });

  it('allows native percentage panes when a child explicitly clears the horizontal minimum', () => {
    const row = resolveLayoutSizing({ minItemWidth: 100 }, undefined, 'row', true);
    const column = resolveLayoutSizing(undefined, undefined, 'column', true);
    const control = (layout: Record<string, unknown>) => ({ type: 'Control', options: { layout } });
    const flexible = control({ minWidth: 0, weight: 2 });
    expect(resolveLayoutItem(flexible, 0, row).splitWeight).toBe(2);
    expect(resolveLayoutItem(control({ weight: 2 }), 0, row).splitWeight).toBeUndefined();
    expect(
      resolveLayoutItem(control({ minWidth: 0, maxWidth: 0 }), 0, row).splitWeight,
    ).toBeUndefined();
    expect(resolveLayoutItem(flexible, 0, column).splitWeight).toBeUndefined();
  });
});

// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vite-plus/test';
import { h } from 'vue';
import PrimitivePresence from '../src/components/PrimitivePresence.vue';

function fixture(props: InstanceType<typeof PrimitivePresence>['$props'], root: unknown) {
  return mount(PrimitivePresence, {
    props,
    global: {
      provide: {
        jsonforms: {
          core: { data: root },
          i18n: { translate: (_key: string, fallback?: string) => fallback },
        },
      },
    },
    slots: {
      default: ({ checked, indeterminate, change, describe }) =>
        h('button', {
          class: 'field',
          role: 'checkbox',
          'aria-checked': indeterminate ? 'mixed' : String(checked),
          'aria-describedby': describe(),
          onClick: () => change(!checked),
        }),
    },
  });
}

describe('primitive presence', () => {
  it('uses the actual field ID for descriptions across independent app instances', () => {
    const left = fixture({ path: 'enabled', inputId: 'left-control' }, {});
    const right = fixture({ path: 'enabled', inputId: 'right-control' }, {});
    expect(left.get('.field').attributes('aria-describedby')).toBe('left-control-presence');
    expect(right.get('.field').attributes('aria-describedby')).toBe('right-control-presence');
    expect(left.get('#left-control-presence').text()).toBe('Not set');
    expect(right.get('#right-control-presence').text()).toBe('Not set');
  });

  it('keeps an explicit false present until the user clears it', async () => {
    const control = fixture({ path: 'enabled', value: false }, { enabled: false });
    expect(control.get('.field').attributes('aria-checked')).toBe('false');
    expect(control.emitted('change')).toBeUndefined();
    await control.get('.jsonforms-primitive-clear').trigger('click');
    expect(control.emitted('change')).toEqual([[undefined]]);
  });

  it('retains a dynamic property or a boolean array position when clearing', async () => {
    const dynamic = fixture({ path: 'enabled', value: true, clearValue: false }, { enabled: true });
    const item = fixture({ path: 'flags.0', value: true }, { flags: [true] });
    for (const control of [dynamic, item]) {
      await control.get('.jsonforms-primitive-clear').trigger('click');
      expect(control.emitted('change')).toEqual([[false]]);
    }
  });

  it('guards a null-only array position against clearing and repairs invalid data', async () => {
    const control = fixture({ path: 'flags.0', value: null, kind: 'null' }, { flags: [null] });
    expect(control.find('.jsonforms-primitive-clear').exists()).toBe(false);
    await control.get('.field').trigger('click');
    expect(control.emitted('change')).toBeUndefined();
    await control.setProps({ value: 'legacy' });
    expect(control.get('.field').attributes('aria-checked')).toBe('mixed');
    await control.get('.field').trigger('click');
    expect(control.emitted('change')).toEqual([[null]]);
  });

  it('blocks writes and hides clear for locked values', async () => {
    const control = fixture(
      { path: 'enabled', value: 'false', disabled: true },
      { enabled: 'false' },
    );
    expect(control.get('.field').attributes('aria-checked')).toBe('mixed');
    expect(control.find('.jsonforms-primitive-clear').exists()).toBe(false);
    await control.get('.field').trigger('click');
    expect(control.emitted('change')).toBeUndefined();
  });
});

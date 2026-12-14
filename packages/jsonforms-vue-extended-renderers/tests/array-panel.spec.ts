// @vitest-environment jsdom
import type { ControlElement } from '@jsonforms/core';
import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import { h, nextTick, ref } from 'vue';
import { useArrayPanelState, UIDiagnosticKey } from '@chobantonov/jsonforms-vue-renderer-common';

it('keeps user collapse state through equal effective settings, and resyncs to a changed effective value', async () => {
  const control = ref({
    path: 'items',
    config: {
      jsonformsExtended: { collapsible: true, array: { collapsed: true }, collapsed: false },
    },
    uischema: { type: 'Control', scope: '#/properties/items' } as ControlElement,
  });
  const warnings: string[] = [];
  let panel!: ReturnType<typeof useArrayPanelState>;
  const component = mount(
    {
      setup() {
        panel = useArrayPanelState(control);
        return () => h('div');
      },
    },
    {
      global: {
        provide: { [UIDiagnosticKey]: ({ code }: { code: string }) => warnings.push(code) },
      },
    },
  );
  expect(panel.collapsed.value).toBe(true);
  panel.toggle();
  expect(panel.collapsed.value).toBe(false);
  control.value.uischema = { ...control.value.uischema, options: { collapsed: 'false' } };
  await nextTick();
  expect(warnings).toEqual(['section.invalidCollapsed']);
  expect(panel.collapsed.value).toBe(false);
  control.value.uischema = { ...control.value.uischema, options: { collapsed: false } };
  await nextTick();
  panel.toggle();
  expect(panel.collapsed.value).toBe(true);
  control.value.uischema = { ...control.value.uischema, options: { collapsible: false } };
  await nextTick();
  expect(panel.collapsed.value).toBe(false);
  expect(panel.initial.value).toBe(true);
  control.value.uischema = { ...control.value.uischema, options: { collapsible: true } };
  await nextTick();
  expect(panel.collapsed.value).toBe(true);
  panel.expand();
  expect(panel.collapsed.value).toBe(false);
  component.unmount();
});

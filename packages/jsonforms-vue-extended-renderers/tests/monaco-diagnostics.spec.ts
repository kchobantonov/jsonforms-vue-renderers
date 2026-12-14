// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { defineComponent } from 'vue';
import { expect, it, vi } from 'vitest';
import {
  resolveMonacoDiagnosticsTarget,
  useMonacoFormDiagnostics,
} from '../src/util/monacoFormDiagnostics';
import { UIDiagnosticKey } from '@chobantonov/jsonforms-vue-renderer-common';

it('opts in through namespaced config unless the control overrides it', () => {
  const control = {
    path: 'source',
    visible: true,
    uischema: {},
    config: { jsonformsExtended: { propagateErrors: true } },
  };
  expect(resolveMonacoDiagnosticsTarget(control, true, false)).toEqual({
    path: 'source',
    skipJsonParseErrors: true,
    formValidatesJson: false,
  });
  expect(resolveMonacoDiagnosticsTarget({ ...control, config: {} }, false, false)).toBeUndefined();
  expect(
    resolveMonacoDiagnosticsTarget({ ...control, visible: false }, false, false),
  ).toBeUndefined();
  expect(
    resolveMonacoDiagnosticsTarget(
      { ...control, uischema: { options: { propagateErrors: false } } },
      false,
      false,
    ),
  ).toBeUndefined();
});

it('reports that the form-owned error store is unavailable', () => {
  const report = vi.fn();
  const component = defineComponent({
    setup() {
      useMonacoFormDiagnostics(
        () => ({ path: 'source', skipJsonParseErrors: false, formValidatesJson: false }),
        () => undefined,
        () => undefined,
      );
      return () => null;
    },
  });
  const wrapper = mount(component, { global: { provide: { [UIDiagnosticKey]: report } } });
  expect(report).toHaveBeenCalledWith(
    expect.objectContaining({ code: 'monaco.errorStoreUnavailable' }),
  );
  wrapper.unmount();
});

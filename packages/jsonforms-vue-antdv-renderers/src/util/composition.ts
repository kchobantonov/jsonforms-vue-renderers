import {
  createRendererComposition,
  determineClearValue as resolveClearValue,
  useFrameworkProps,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { UISchemaElement } from '@jsonforms/core';
import { inject, type ComputedRef } from 'vue';

import { useStyles } from '../styles';
import { IsDynamicPropertyContext } from './inject';

export {
  applyControlValueOptions,
  isControlEditable,
  useControlAppliedOptions,
  useLayoutAppliedOptions,
} from '@chobantonov/jsonforms-vue-extended-renderers';

export const determineClearValue = (defaultValue: any) => {
  const useDefaultValue = inject<boolean>(IsDynamicPropertyContext, false);
  return resolveClearValue(useDefaultValue, defaultValue);
};

export const useAntdvProps = (appliedOptions: ComputedRef<any>) =>
  useFrameworkProps(appliedOptions, ['antdv', 'antd']);

const usePresentation = (appliedOptions: ComputedRef<any>, uischema: UISchemaElement) => ({
  antdvProps: useAntdvProps(appliedOptions),
  styles: useStyles(uischema),
});

const composition = createRendererComposition(usePresentation);
type Composition = ReturnType<typeof createRendererComposition<ReturnType<typeof usePresentation>>>;

export const useAntdvArrayControl: Composition['useArrayControl'] = composition.useArrayControl;
export const {
  useControl: useAntdvControl,
  useTextControl: useAntdvTextControl,
  useLayout: useAntdvLayout,
  useLabel: useAntdvLabel,
} = composition;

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

export const useShadcnProps = (appliedOptions: ComputedRef<any>) =>
  useFrameworkProps(appliedOptions, ['shadcn', 'shadcnVue']);

const usePresentation = (appliedOptions: ComputedRef<any>, uischema: UISchemaElement) => ({
  shadcnProps: useShadcnProps(appliedOptions),
  styles: useStyles(uischema),
});

const composition = createRendererComposition(usePresentation);
type Composition = ReturnType<typeof createRendererComposition<ReturnType<typeof usePresentation>>>;

export const useShadcnArrayControl: Composition['useArrayControl'] = composition.useArrayControl;
export const {
  useControl: useShadcnControl,
  useTextControl: useShadcnTextControl,
  useLayout: useShadcnLayout,
  useLabel: useShadcnLabel,
} = composition;

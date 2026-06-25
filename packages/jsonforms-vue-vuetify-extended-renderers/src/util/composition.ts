import {
  useElementArrayControl,
  useExtendedFormContext,
  useJsonFormsButton,
  type ButtonElement,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { useStyles } from '@jsonforms/vue-vuetify';
import cloneDeep from 'lodash/cloneDeep';
import get from 'lodash/get';
import isPlainObject from 'lodash/isPlainObject';
import merge from 'lodash/merge';
import { computed, type Ref } from 'vue';
import type { FormContext } from '../core';

export { useElementArrayControl, useJsonFormsButton, type ButtonElement };

export const useVuetifyButton = <I extends { button: any }>(input: I) => {
  const styles = useStyles(input.button.value.uischema);
  const appliedOptions = computed(() =>
    merge(
      {},
      cloneDeep(input.button.value.config),
      cloneDeep(input.button.value.uischema.options),
    ),
  );
  const vuetifyProps = (path: string) => {
    const props = get(appliedOptions.value?.vuetify, path);

    return props && isPlainObject(props) ? props : {};
  };
  return {
    ...input,
    appliedOptions,
    vuetifyProps,
    styles,
  };
};

export const useFormContext = () => {
  const formContext = useExtendedFormContext(
    false,
    "'formContext' couldn't be injected. Are you within JsonForms?",
  ) as Ref<FormContext> | undefined;

  if (!formContext) {
    throw new Error(
      "'formContext' couldn't be injected. Are you within JsonForms?",
    );
  }

  return formContext;
};

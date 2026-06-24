import {
  composePaths,
  findUISchema,
} from '@jsonforms/core';
import {
  useJsonFormsButton,
  type ButtonElement,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { useStyles } from '@jsonforms/vue-vuetify';
import cloneDeep from 'lodash/cloneDeep';
import get from 'lodash/get';
import isPlainObject from 'lodash/isPlainObject';
import merge from 'lodash/merge';
import { computed, inject, type Ref } from 'vue';
import { FormContextKey, type FormContext } from '../core';

export { useJsonFormsButton, type ButtonElement };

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

export const useElementArrayControl = <I extends { control: any }>(
  input: I,
) => {
  const childUiSchema = computed(() =>
    findUISchema(
      input.control.value.uischemas,
      input.control.value.schema,
      input.control.value.uischema.scope,
      input.control.value.path,
      undefined,
      input.control.value.uischema,
      input.control.value.rootSchema,
    ),
  );

  return {
    ...input,
    childUiSchema,
    composePaths,
  };
};

export const useFormContext = () => {
  const formContext = inject<Ref<FormContext>>(FormContextKey);

  if (!formContext) {
    throw new Error(
      "'formContext' couldn't be injected. Are you within JsonForms?",
    );
  }

  return formContext;
};

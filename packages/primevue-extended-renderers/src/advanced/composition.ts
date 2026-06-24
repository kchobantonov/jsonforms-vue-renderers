import {
  useExtendedFormContext,
  useJsonFormsButton,
  type FormContext,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { Ref } from 'vue';

export { useJsonFormsButton };

export const useFormContext = (optional = false): Ref<FormContext> | undefined => {
  return useExtendedFormContext(
    optional,
    "'formContext' could not be injected. Use PrimeVueJsonForms.",
  );
};

import {
  FormContextKey,
  useJsonFormsButton,
  type FormContext,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { inject, type Ref } from 'vue';

export { useJsonFormsButton };

export const useFormContext = (optional = false): Ref<FormContext> | undefined => {
  const context = inject(FormContextKey, undefined);
  if (!context && !optional) {
    throw new Error("'formContext' could not be injected. Use PrimeVueJsonForms.");
  }
  return context;
};

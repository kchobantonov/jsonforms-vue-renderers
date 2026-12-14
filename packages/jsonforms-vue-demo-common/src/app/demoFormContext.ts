import {
  FormContextKey,
  type ActionEvent,
  type FormContext,
  type JsonFormsProps,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ValidationMode } from '@jsonforms/core';
import type { JsonFormsChangeEvent } from '@jsonforms/vue';
import { provide, reactive, ref, type Ref } from 'vue';
import type { DemoMode } from './demoFormHost';

export function provideDemoFormContext(options: {
  form: Readonly<Ref<JsonFormsProps>>;
  errors: Readonly<Ref<JsonFormsChangeEvent['errors']>>;
  locale: Ref<string>;
  readonly: Ref<boolean>;
  validationMode: Ref<ValidationMode>;
  mode: Ref<DemoMode>;
  setData: (value: unknown) => void;
  onAction: (event: ActionEvent) => void | Promise<void>;
}) {
  const { form, locale, readonly, validationMode, mode } = options;
  const appStore = reactive({
    jsonforms: {
      locale,
      readonly,
      validationMode,
      get config() {
        return form.value.config;
      },
    },
    mode,
  });
  const context = ref<FormContext>({
    get data() {
      return form.value.data;
    },
    set data(value: unknown) {
      options.setData(value);
    },
    get locale() {
      return locale.value;
    },
    get translate() {
      return form.value.i18n?.translate;
    },
    get errors() {
      return options.errors.value;
    },
    appStore,
    async fireActionEvent(action, params, el, element) {
      const event: ActionEvent = {
        action,
        context: context.value,
        params: { ...params },
        $el: el,
        element,
      };
      await options.onAction(event);
      await event.callback?.(event);
    },
  });
  provide(FormContextKey, context);
  return async (event: ActionEvent) => {
    event.context.appStore = appStore;
    await options.onAction(event);
  };
}

import type {
  ActionEvent,
  JsonFormsProps,
  JsonFormsValidityEvent,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { JsonFormsChangeEvent } from '@jsonforms/vue';
import { computed, defineComponent, h, type Component, type Ref } from 'vue';
import { demoFormElementInputs } from './formElementInputs';

export type DemoMode = 'system' | 'light' | 'dark';

interface DemoFormHostOptions {
  form: Readonly<Ref<JsonFormsProps>>;
  directForm: Component;
  webComponent: {
    tag: string;
    enabled: Readonly<Ref<boolean>>;
    header: Component;
    customStyle: string;
  };
  dark: Readonly<Ref<boolean>>;
  mode: Readonly<Ref<DemoMode>>;
  rtl: Readonly<Ref<boolean>>;
  onChange: (event: JsonFormsChangeEvent) => void;
  onValidityChange: (event: JsonFormsValidityEvent) => void;
  onElementAction: (event: ActionEvent) => void | Promise<void>;
}

function unwrapDetail<T>(event: CustomEvent<T | [T]>): T {
  return Array.isArray(event.detail) ? event.detail[0] : event.detail;
}

export function createDemoFormHost(options: DemoFormHostOptions) {
  const { form, webComponent } = options;
  return defineComponent({
    name: 'DemoFormHost',
    setup() {
      const i18n = computed(() => form.value.i18n);

      function renderElement() {
        const {
          data,
          schema,
          uischema,
          uischemas,
          config,
          readonly,
          validationMode,
          additionalErrors,
        } = form.value;
        return h(
          webComponent.tag,
          {
            ...demoFormElementInputs(data, schema),
            uischema,
            uischemas,
            config,
            readonly,
            validationMode,
            locale: i18n.value?.locale,
            translations: i18n.value?.translations,
            additionalErrors,
            customStyle: webComponent.customStyle,
            dark: options.dark.value,
            mode: options.mode.value,
            rtl: options.rtl.value,
            onChange: (event: CustomEvent<JsonFormsChangeEvent | [JsonFormsChangeEvent]>) =>
              options.onChange(unwrapDetail(event)),
            onValidityChange: (
              event: CustomEvent<JsonFormsValidityEvent | [JsonFormsValidityEvent]>,
            ) => options.onValidityChange(unwrapDetail(event)),
            onHandleAction: (event: CustomEvent<ActionEvent | [ActionEvent]>) =>
              options.onElementAction(unwrapDetail(event)),
          },
          [
            h('div', { slot: 'form-header', class: 'webcomponent-form-header' }, [
              h(webComponent.header),
            ]),
          ],
        );
      }

      return () =>
        webComponent.enabled.value
          ? renderElement()
          : h(options.directForm, {
              state: form.value,
              onChange: options.onChange,
              onValidityChange: options.onValidityChange,
            });
    },
  });
}

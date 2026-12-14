import {
  createAjv,
  provideAdditionalErrors,
  schemaDialect,
  schemaPresentationRenderers,
  schemaResourceView,
  useInferredJsonSchema,
  withValidatorPolicy,
  type ActionEvent,
  type JsonFormsProps,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { JsonFormsI18nState } from '@jsonforms/core';
import { JsonForms, type JsonFormsChangeEvent } from '@jsonforms/vue';
import { computed, defineComponent, h, toRaw, type Component, type Ref } from 'vue';
import { demoFormElementInputs } from './formElementInputs';

export type DemoMode = 'system' | 'light' | 'dark';

interface DemoFormHostOptions {
  form: Readonly<Ref<JsonFormsProps>>;
  validatorI18n: () => JsonFormsI18nState | undefined;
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
      const dialect = computed(() => schemaDialect(form.value.schema));
      const validatorI18n = computed(options.validatorI18n);
      const ajv = computed(() => createAjv(validatorI18n, undefined, dialect.value));
      const { additionalErrors, wrapMiddleware, withAdditionalErrors } = provideAdditionalErrors(
        () => form.value.additionalErrors ?? [],
      );
      const middleware = wrapMiddleware(withValidatorPolicy(() => form.value.config));
      const { inferred, formData, recordFormData } = useInferredJsonSchema(
        () => form.value.schema,
        () => form.value.data,
      );
      const effectiveSchema = computed(() => form.value.schema ?? inferred.value);
      const schemaView = computed(() => {
        const source = effectiveSchema.value;
        return source === undefined ? undefined : schemaResourceView(toRaw(source), ajv.value);
      });
      const resourceRenderers = computed(() => {
        const source = effectiveSchema.value;
        const view = schemaView.value;
        const { renderers } = form.value;
        return source === undefined || !view
          ? renderers
          : schemaPresentationRenderers(renderers, source, view);
      });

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

      function renderVueForm() {
        const unresolved = schemaView.value?.unresolved;
        if (unresolved?.length) {
          return h(
            'div',
            { role: 'alert' },
            `Schema references must be supplied by the host: ${unresolved.join(', ')}`,
          );
        }
        return h(JsonForms, {
          ...form.value,
          renderers: resourceRenderers.value,
          data: formData.value,
          schema: effectiveSchema.value,
          ajv: ajv.value,
          additionalErrors: additionalErrors.value,
          middleware,
          onChange: (event: JsonFormsChangeEvent) => {
            recordFormData(event.data);
            options.onChange(withAdditionalErrors(event));
          },
        });
      }
      return () => (webComponent.enabled.value ? renderElement() : renderVueForm());
    },
  });
}

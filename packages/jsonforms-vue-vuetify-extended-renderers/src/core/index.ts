import type { JsonFormsI18nState } from '@jsonforms/core';
import { createAjv as createDefaultAjv } from '@jsonforms/vue-vuetify';
import {
  createAjv as createSharedAjv,
  enhanceAjv,
  isColor,
  isCron,
  type SchemaDialect,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { Options } from 'ajv';
import type { InjectionKey, MaybeRefOrGetter, Reactive, Ref, ComputedRef } from 'vue';
import type { DefaultsOptions } from 'vuetify/lib/composables/defaults.mjs';
import {
  FormContextKey as SharedFormContextKey,
  type FormContext as VueExtendedFormContext,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { JsonSchema, Translator, UISchemaElement } from '@jsonforms/core';
import type { ErrorObject } from 'ajv';

export * from '@chobantonov/jsonforms-vue-extended-renderers';

export type VuetifyConfig = {
  components?: Record<string, any>;
  directives?: Record<string, any>;
  defaults: DefaultsOptions;
  theme: string;
  rtl: boolean;
};

export interface FormContext extends VueExtendedFormContext {
  schemaUrl?: string;
  uidata?: Reactive<Record<string, any>>;
  vuetify?: VuetifyConfig & { dark: boolean };
  config?: MaybeRefOrGetter<any>;
  readonly?: MaybeRefOrGetter<boolean>;

  locale?: MaybeRefOrGetter<string | undefined>;
  translate?: MaybeRefOrGetter<Translator | undefined>;
  data?: MaybeRefOrGetter<any>;
  schema?: MaybeRefOrGetter<JsonSchema | undefined>;
  uischema?: MaybeRefOrGetter<UISchemaElement | undefined>;
  errors?: MaybeRefOrGetter<ErrorObject[] | undefined>;
  additionalErrors?: MaybeRefOrGetter<ErrorObject[] | undefined>;

  fireActionEvent?: <TypeEl extends Element = any>(
    action: string,
    params: any,
    el: TypeEl,
    element?: UISchemaElement,
  ) => Promise<void>;
}

export const FormContextKey = SharedFormContextKey as InjectionKey<Ref<FormContext>>;

export interface DataProvider {
  loading: boolean;
  data: any;
  error: any;
}

export const DataProviderKey: InjectionKey<DataProvider> = Symbol.for(
  'jsonforms-vue-vuetify-extended-renderers:dataProvider',
);

export const createAjv = (
  i18n?: Ref<JsonFormsI18nState | undefined> | ComputedRef<JsonFormsI18nState | undefined>,
  dialect: SchemaDialect = 'draft-07',
) => {
  if (dialect === 'draft-2020-12') {
    return createSharedAjv(i18n, undefined, dialect).addFormat('password', () => true);
  }

  const options: Options = {
    useDefaults: true,
    $data: true,
    discriminator: true,
  };

  return enhanceAjv(
    createDefaultAjv(options).addFormat('color', isColor).addFormat('cron', isCron),
    i18n,
  );
};

import {
  createAjv as createCoreAjv,
  type JsonFormsI18nState,
} from '@jsonforms/core';
import type { Ajv, Options } from 'ajv';
import ajvErrors from 'ajv-errors';
import { markRaw, type ComputedRef, type Ref } from 'vue';
import { ajvTranslations } from '../i18n/ajv-i18n';
import { ajvKeywords } from './keywords';

export const enhanceAjv = (
  ajv: Ajv,
  i18n?:
    | Ref<JsonFormsI18nState | undefined>
    | ComputedRef<JsonFormsI18nState | undefined>,
): Ajv => {
  ajvKeywords(ajv);
  ajvErrors(ajv);
  ajvTranslations(ajv, { i18n });

  return markRaw(ajv);
};

/**
 * Framework-agnostic default Ajv factory shared by renderer sets that do not
 * provide their own (e.g. PrimeVue). Vuetify keeps its own factory based on
 * `@jsonforms/vue-vuetify`'s Ajv so it picks up Vuetify-specific formats.
 */
export const createAjv = (
  i18n?:
    | Ref<JsonFormsI18nState | undefined>
    | ComputedRef<JsonFormsI18nState | undefined>,
  options?: Options,
): Ajv => {
  const ajvOptions: Options = {
    useDefaults: true,
    $data: true,
    discriminator: true,
    ...(options ?? {}),
  };

  return enhanceAjv(createCoreAjv(ajvOptions), i18n);
};


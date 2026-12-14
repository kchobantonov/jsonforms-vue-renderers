import {
  createAjv as createCoreAjv,
  type JsonFormsI18nState,
  type JsonSchema,
} from '@jsonforms/core';
import type { Ajv, Options } from 'ajv';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import ajvErrors from 'ajv-errors';
import { markRaw, type ComputedRef, type Ref } from 'vue';
import { ajvTranslations } from '../i18n/ajv-i18n';
import { isColor } from './color';
import { isCron } from './cron';
import { ajvKeywords } from './keywords';
import { supportAnonymousRecursiveRoots } from './recursiveAjv';

export type SchemaDialect = 'draft-07' | 'draft-2020-12';

const draft2020MetaSchema = 'https://json-schema.org/draft/2020-12/schema';

export function schemaDialect(schema?: JsonSchema): SchemaDialect {
  const declaration = schema?.$schema;
  return declaration === draft2020MetaSchema || declaration === `${draft2020MetaSchema}#`
    ? 'draft-2020-12'
    : 'draft-07';
}

export const enhanceAjv = (
  ajv: Ajv,
  i18n?: Ref<JsonFormsI18nState | undefined> | ComputedRef<JsonFormsI18nState | undefined>,
): Ajv => {
  ajvKeywords(ajv);
  ajvErrors(ajv);
  supportAnonymousRecursiveRoots(ajv);
  ajvTranslations(ajv, { i18n });

  return markRaw(ajv);
};

/**
 * Framework-agnostic default Ajv factory shared by renderer sets that do not
 * provide their own. Vuetify keeps its own factory based on
 * `@jsonforms/vue-vuetify`'s Ajv so it picks up Vuetify-specific formats.
 */
export const createAjv = (
  i18n?: Ref<JsonFormsI18nState | undefined> | ComputedRef<JsonFormsI18nState | undefined>,
  options?: Options,
  dialect: SchemaDialect = 'draft-07',
): Ajv => {
  const ajvOptions: Options = {
    useDefaults: true,
    $data: true,
    discriminator: true,
    ...(options ?? {}),
  };

  if (dialect === 'draft-07')
    return enhanceAjv(
      createCoreAjv(ajvOptions).addFormat('color', isColor).addFormat('cron', isCron),
      i18n,
    );

  const ajv = new Ajv2020({
    allErrors: true,
    verbose: true,
    strict: false,
    addUsedSchema: false,
    ...ajvOptions,
  });
  addFormats(ajv);
  return enhanceAjv(ajv.addFormat('color', isColor).addFormat('cron', isCron), i18n);
};
